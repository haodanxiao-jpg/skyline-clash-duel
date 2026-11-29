// One fighter: its body, its state machine and its physics. A fighter is
// pure logic — it never touches the canvas — and it is driven each frame
// by an intent object ({left, right, jump, block, light, special, ...})
// produced by the keyboard, the CPU controller or a test script.
//
// States: 'idle' (free to act), 'attack', 'hitstun', 'blockstun', 'ko'
// and 'win'. While an attack runs, action = {move, frame, hasHit} counts
// through the move's startup, active and recovery frames from config.js.

import {
  AIR_DRIFT, FLOOR_Y, GRAVITY, JUMP_VELOCITY, MAX_HEALTH, MOVES,
  STAGE_MAX_X, STAGE_MIN_X, WALK_SPEED,
} from './config.js';

export const EMPTY_INTENT = Object.freeze({
  left: false, right: false, jump: false, block: false,
  light: false, special: false, up: false, down: false,
  confirm: false, cancel: false, pause: false,
});

const BUFFER_FRAMES = 7;

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.reset(x, facing);
  }

  reset(x, facing) {
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing >= 0 ? 1 : -1;
    this.health = MAX_HEALTH;
    this.ghostHealth = MAX_HEALTH;
    this.state = 'idle';
    this.action = null;
    this.stun = 0;
    this.blocking = false;
    this.chainTaken = 0;
    this.bufferedMove = null;
    this.bufferAge = BUFFER_FRAMES + 1;
    this.walkPhase = 0;
    this.stateFrame = 0;
  }

  get grounded() {
    return this.y >= FLOOR_Y - 0.001;
  }

  get actionable() {
    return this.state === 'idle';
  }

  bodyBox() {
    const half = this.def.bodyW / 2;
    return {
      left: this.x - half, right: this.x + half,
      top: this.y - this.def.bodyH, bottom: this.y,
    };
  }

  moveData() {
    return this.action ? MOVES[this.def.id][this.action.move] : null;
  }

  actionPhase() {
    if (!this.action) return null;
    const data = this.moveData();
    if (this.action.frame <= data.startup) return 'startup';
    if (this.action.frame <= data.startup + data.active) return 'active';
    return 'recovery';
  }

  // The strike's box while the move is in its active frames, else null.
  attackBox() {
    if (!this.action || this.actionPhase() !== 'active') return null;
    const data = this.moveData();
    const front = this.x + this.facing * (this.def.bodyW / 2);
    return {
      left: this.facing > 0 ? front : front - data.reach,
      right: this.facing > 0 ? front + data.reach : front,
      top: this.y - data.span[0],
      bottom: this.y - data.span[1],
      move: this.action.move,
      data,
    };
  }

  startMove(move) {
    this.action = { move, frame: 0, hasHit: false };
    this.state = 'attack';
    this.vx = 0;
  }

  enterStun(kind, frames) {
    this.action = null;
    this.state = kind === 'block' ? 'blockstun' : 'hitstun';
    this.stun = frames;
    this.stateFrame = 0;
  }

  enterKo(direction) {
    this.action = null;
    this.state = 'ko';
    this.stun = 0;
    this.vy = -5.5;
    this.vx = direction * 4;
    this.stateFrame = 0;
  }

  // Advance one frame. foe is the other fighter (for facing and for
  // judging whether this fighter is holding away to guard).
  step(rawIntent, foe) {
    const intent = rawIntent ?? EMPTY_INTENT;
    this.stateFrame++;

    if (this.ghostHealth > this.health) {
      this.ghostHealth = Math.max(this.health, this.ghostHealth - 0.3);
    }

    if (this.state === 'ko') {
      this.integrate();
      if (this.grounded) this.vx *= 0.8;
      return;
    }

    // Guard is judged on the frame's intent before anything else moves:
    // grounded, not mid-attack, holding the guard key or holding away.
    const holdingAway = foe
      ? (foe.x < this.x ? intent.right : intent.left)
      : false;
    this.blocking = this.grounded
      && this.state !== 'attack'
      && (intent.block || holdingAway);

    if (this.state === 'hitstun' || this.state === 'blockstun') {
      this.stun--;
      this.integrate();
      if (this.grounded) this.vx *= 0.7;
      if (this.stun <= 0) {
        if (this.state === 'hitstun') this.chainTaken = 0;
        this.state = 'idle';
        this.stateFrame = 0;
        this.fireBuffered();
      }
      this.rememberBuffer(intent);
      return;
    }

    if (this.state === 'attack') {
      this.action.frame++;
      const data = this.moveData();
      if (this.action.frame > data.startup + data.active + data.recovery) {
        this.action = null;
        this.state = 'idle';
        this.stateFrame = 0;
        this.fireBuffered();
      }
      this.rememberBuffer(intent);
      this.integrate();
      return;
    }

    if (this.state === 'win') {
      this.integrate();
      return;
    }

    // Idle: the fighter is free to act.
    if (this.grounded && foe) {
      const toward = Math.sign(foe.x - this.x);
      if (toward !== 0) this.facing = toward;
    }

    const move = intent.light ? 'light'
      : intent.special ? 'special'
        : (this.bufferAge <= BUFFER_FRAMES ? this.bufferedMove : null);
    if (move && this.grounded) {
      this.bufferedMove = null;
      this.bufferAge = BUFFER_FRAMES + 1;
      this.startMove(move);
      this.integrate();
      return;
    }
    this.rememberBuffer(intent);

    if (this.grounded) {
      this.vx = (intent.right ? WALK_SPEED : 0) - (intent.left ? WALK_SPEED : 0);
      if (intent.jump) {
        this.vy = JUMP_VELOCITY;
      }
    } else {
      this.vx = (intent.right ? AIR_DRIFT : 0) - (intent.left ? AIR_DRIFT : 0);
    }
    if (this.grounded && this.vx !== 0) this.walkPhase += Math.abs(this.vx) * 0.045;
    this.integrate();
  }

  // Start a move the player pressed slightly early, on the very frame
  // the fighter becomes free to act.
  fireBuffered() {
    if (this.bufferAge > BUFFER_FRAMES || !this.bufferedMove || !this.grounded) return;
    const move = this.bufferedMove;
    this.bufferedMove = null;
    this.bufferAge = BUFFER_FRAMES + 1;
    this.startMove(move);
  }

  rememberBuffer(intent) {
    if (intent.light || intent.special) {
      this.bufferedMove = intent.light ? 'light' : 'special';
      this.bufferAge = 0;
    } else if (this.bufferAge <= BUFFER_FRAMES) {
      this.bufferAge++;
    }
  }

  integrate() {
    if (!this.grounded || this.vy < 0) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= FLOOR_Y) {
        this.y = FLOOR_Y;
        this.vy = 0;
      }
    }
    this.x += this.vx;
    const half = this.def.bodyW / 2;
    if (this.x < STAGE_MIN_X + half) this.x = STAGE_MIN_X + half;
    if (this.x > STAGE_MAX_X - half) this.x = STAGE_MAX_X - half;
  }
}
