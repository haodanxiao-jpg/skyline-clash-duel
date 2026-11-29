// The CPU opponent for 1P mode. It thinks in short plans — approach,
// strike with the quick move, strike with the heavy move, guard, jump
// in, back off — and re-plans every few frames, so it reads as a
// learning sparring partner rather than a script. All of its choices
// come from a seeded generator: the same seed always fights the same.

import { MOVES } from './config.js';
import { EMPTY_INTENT } from './fighter.js';
import { createRng } from './rng.js';

export class CpuController {
  constructor(seed = 20261129) {
    this.rng = createRng(seed);
    this.plan = 'approach';
    this.planFrames = 0;
    this.thinkIn = 0;
  }

  reset() {
    this.plan = 'approach';
    this.planFrames = 0;
    this.thinkIn = 0;
  }

  decide(self, foe) {
    const intent = { ...EMPTY_INTENT };
    if (self.state === 'ko' || foe.state === 'ko') return intent;

    const dx = foe.x - self.x;
    const dist = Math.abs(dx);
    const toward = dx >= 0 ? 'right' : 'left';
    const away = dx >= 0 ? 'left' : 'right';
    const myMoves = MOVES[self.def.id];
    const lightRange = myMoves.light.reach + self.def.bodyW;
    const specialRange = myMoves.special.reach + self.def.bodyW;

    this.thinkIn--;
    if (this.thinkIn <= 0) {
      this.thinkIn = 5 + Math.floor(this.rng() * 6);
      this.plan = this.choosePlan(self, foe, dist, lightRange, specialRange);
      this.planFrames = 0;
    }
    this.planFrames++;

    switch (this.plan) {
      case 'strikeLight':
        if (dist <= lightRange + 16) intent.light = true;
        else intent[toward] = true;
        break;
      case 'strikeSpecial':
        if (dist <= specialRange + 10) intent.special = true;
        else intent[toward] = true;
        break;
      case 'guard':
        intent.block = true;
        intent[away] = this.planFrames % 3 !== 0;
        break;
      case 'jumpIn':
        if (self.grounded && this.planFrames === 1) intent.jump = true;
        intent[toward] = true;
        if (!self.grounded && dist <= lightRange + 30) intent.light = true;
        break;
      case 'retreat':
        intent[away] = true;
        break;
      case 'wait':
        break;
      default: // approach
        intent[toward] = true;
        break;
    }
    return intent;
  }

  choosePlan(self, foe, dist, lightRange, specialRange) {
    const roll = this.rng();
    // Answer an incoming attack with a guard fairly often.
    if (foe.state === 'attack' && dist < 210 && roll < 0.5) return 'guard';
    if (self.state === 'hitstun' || self.state === 'blockstun') return 'guard';
    if (dist > specialRange + 90) {
      if (roll < 0.14) return 'jumpIn';
      return 'approach';
    }
    if (dist > lightRange + 18) {
      if (roll < 0.42) return 'strikeSpecial';
      if (roll < 0.52) return 'jumpIn';
      return 'approach';
    }
    // In quick-move range: mix the two strikes, the odd guard or step out.
    if (roll < 0.46) return 'strikeLight';
    if (roll < 0.62) return 'strikeSpecial';
    if (roll < 0.74) return 'guard';
    if (roll < 0.84) return 'retreat';
    return 'wait';
  }
}
