// Deterministic scenes for the screenshots, selected with ?shot=<name>.
// Each one arranges the match directly — positions, health, mid-move
// poses, a spray of sparks from the effects' seeded stream — and the
// page then renders a single frozen frame, so a shot retaken tomorrow
// is the shot taken today.

import { FLOOR_Y } from './config.js';

export function applyShot(match, effects, name) {
  if (name === 'menu') {
    match.phase = 'menu';
    return;
  }
  match.startMatch('2p');
  const blaze = match.blaze;
  const volt = match.volt;

  if (name === 'fight') {
    // Round two: VOLT's Thunder Arc Sweep has just connected for the
    // third hit of a combo; BLAZE reels, both bars show the fight.
    match.round = 2;
    match.wins = [1, 0];
    match.phase = 'fight';
    match.phaseFrame = 200;
    match.framesLeft = 38 * 60;
    blaze.x = 545;
    volt.x = 688;
    blaze.health = 62;
    blaze.ghostHealth = 78;
    volt.health = 47;
    volt.action = { move: 'special', frame: 20, hasHit: true };
    volt.state = 'attack';
    blaze.state = 'hitstun';
    blaze.stateFrame = 6;
    blaze.stun = 16;
    blaze.chainTaken = 3;
    match.bestCombo = [0, 3];
    match.damageDealt = [95, 128];
    effects.burst(575, FLOOR_Y - 208, '#8feaff', 15, 5.5);
    effects.addShake(5, 8);
    return;
  }

  if (name === 'ko') {
    // VOLT has just taken the first round by knockout.
    match.phase = 'roundEnd';
    match.phaseFrame = 42;
    match.roundWinner = 1;
    match.wins = [0, 1];
    match.framesLeft = 41 * 60;
    blaze.x = 512;
    blaze.health = 0;
    blaze.ghostHealth = 20;
    blaze.enterKo(-1);
    blaze.y = FLOOR_Y;
    blaze.vy = 0;
    blaze.vx = 0;
    blaze.stateFrame = 14;
    volt.x = 742;
    volt.health = 58;
    volt.state = 'win';
    match.bestCombo = [2, 5];
    match.damageDealt = [121, 244];
    effects.burst(548, FLOOR_Y - 42, '#ffab5e', 10, 4);
    return;
  }

  if (name === 'winner') {
    // The match is over: VOLT takes it two rounds to one.
    match.phase = 'matchEnd';
    match.phaseFrame = 30;
    match.round = 3;
    match.framesLeft = 24 * 60;
    match.wins = [1, 2];
    match.bestCombo = [4, 6];
    match.damageDealt = [212, 268];
    blaze.health = 34;
    blaze.ghostHealth = 34;
    volt.health = 57;
    volt.ghostHealth = 57;
    volt.state = 'win';
  }
}
