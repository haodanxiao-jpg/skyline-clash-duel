// The match: menu, round introductions, the fight itself, round and
// match endings. A match is best-of-three rounds of ROUND_SECONDS; a
// round is won by knockout or by holding more health when the clock runs
// out, and a double knockout or an exactly tied clock is a draw that
// scores for neither fighter. Pure logic — main.js renders it.

import {
  FIGHTER_DEFS, INTRO_FRAMES, ROUND_END_FRAMES, ROUND_SECONDS,
  ROUNDS_TO_WIN, START_X,
} from './config.js';
import { Fighter, EMPTY_INTENT } from './fighter.js';
import { resolveCombat, separateFighters } from './combat.js';

export class Match {
  constructor(options = {}) {
    this.roundSeconds = options.roundSeconds ?? ROUND_SECONDS;
    this.blaze = new Fighter(FIGHTER_DEFS.blaze, START_X[0], 1);
    this.volt = new Fighter(FIGHTER_DEFS.volt, START_X[1], -1);
    this.fighters = [this.blaze, this.volt];
    this.phase = 'menu';
    this.phaseFrame = 0;
    this.mode = 'cpu';
    this.menuIndex = 0;
    this.round = 1;
    this.wins = [0, 0];
    this.framesLeft = this.roundSeconds * 60;
    this.hitstop = 0;
    this.events = [];
    this.roundWinner = -1;
    this.bestCombo = [0, 0];
    this.damageDealt = [0, 0];
  }

  get timerSeconds() {
    return Math.max(0, Math.ceil(this.framesLeft / 60));
  }

  startMatch(mode) {
    this.mode = mode;
    this.wins = [0, 0];
    this.bestCombo = [0, 0];
    this.damageDealt = [0, 0];
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.blaze.reset(START_X[0], 1);
    this.volt.reset(START_X[1], -1);
    this.framesLeft = this.roundSeconds * 60;
    this.hitstop = 0;
    this.roundWinner = -1;
    this.phase = 'intro';
    this.phaseFrame = 0;
  }

  update(first, second) {
    const one = first ?? EMPTY_INTENT;
    const two = second ?? EMPTY_INTENT;
    this.phaseFrame++;

    if (this.phase === 'menu') {
      if (one.up || two.up) this.menuIndex = 0;
      if (one.down || two.down) this.menuIndex = 1;
      if (one.confirm || two.confirm) {
        this.startMatch(this.menuIndex === 0 ? 'cpu' : '2p');
      }
      return;
    }

    if (this.phase === 'intro') {
      this.blaze.step(EMPTY_INTENT, this.volt);
      this.volt.step(EMPTY_INTENT, this.blaze);
      if (this.phaseFrame >= INTRO_FRAMES) {
        this.phase = 'fight';
        this.phaseFrame = 0;
      }
      return;
    }

    if (this.phase === 'fight') {
      this.updateFight(one, two);
      return;
    }

    if (this.phase === 'roundEnd') {
      this.blaze.step(EMPTY_INTENT, this.volt);
      this.volt.step(EMPTY_INTENT, this.blaze);
      if (this.phaseFrame >= ROUND_END_FRAMES) {
        if (this.wins[0] >= ROUNDS_TO_WIN || this.wins[1] >= ROUNDS_TO_WIN) {
          this.phase = 'matchEnd';
          this.phaseFrame = 0;
        } else {
          this.round++;
          this.startRound();
        }
      }
      return;
    }

    if (this.phase === 'matchEnd') {
      this.blaze.step(EMPTY_INTENT, this.volt);
      this.volt.step(EMPTY_INTENT, this.blaze);
      if (one.confirm || two.confirm) this.startMatch(this.mode);
      else if (one.cancel || two.cancel) {
        this.phase = 'menu';
        this.phaseFrame = 0;
      }
    }
  }

  updateFight(one, two) {
    if (this.hitstop > 0) {
      this.hitstop--;
      return;
    }

    this.blaze.step(one, this.volt);
    this.volt.step(two, this.blaze);
    separateFighters(this.blaze, this.volt);

    const landed = [];
    const stop = resolveCombat(this.blaze, this.volt, landed);
    for (const event of landed) {
      const attackerIndex = event.attacker === this.blaze ? 0 : 1;
      if (event.type === 'hit' || event.type === 'ko') {
        this.damageDealt[attackerIndex] += event.damage ?? 0;
        if (event.combo) {
          this.bestCombo[attackerIndex] = Math.max(this.bestCombo[attackerIndex], event.combo);
        }
      }
      this.events.push(event);
    }
    if (stop > 0) this.hitstop = stop;

    this.framesLeft--;
    const blazeDown = this.blaze.state === 'ko';
    const voltDown = this.volt.state === 'ko';
    if (blazeDown || voltDown) {
      this.endRound(blazeDown && voltDown ? 2 : voltDown ? 0 : 1);
    } else if (this.framesLeft <= 0) {
      if (this.blaze.health === this.volt.health) this.endRound(2);
      else this.endRound(this.blaze.health > this.volt.health ? 0 : 1);
    }
  }

  endRound(winner) {
    this.roundWinner = winner;
    if (winner === 0 || winner === 1) {
      this.wins[winner]++;
      const victor = this.fighters[winner];
      if (victor.state !== 'ko') victor.state = 'win';
    }
    this.phase = 'roundEnd';
    this.phaseFrame = 0;
  }
}
