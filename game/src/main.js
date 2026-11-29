// Skyline Clash — entry point. Wires the keyboard, the CPU controller,
// the match, the effects and the sounds together, runs the fight at a
// fixed sixty steps a second, and draws every frame. Two URL parameters
// exist for the makers: ?shot=<name> renders one deterministic scene
// for the screenshots, and ?time=<seconds> shortens the round clock
// for play-testing.

import { Match } from './match.js';
import { KeyTracker, intentFor, mergeIntents } from './input.js';
import { CpuController } from './ai.js';
import { Effects } from './effects.js';
import { SoundBank } from './audio.js';
import { drawStage } from './stage.js';
import { drawFighter } from './fighters-art.js';
import { drawHud } from './hud.js';
import { drawMenu, drawMatchEnd, MENU_ROWS } from './screens.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const timeParam = Number(params.get('time'));

const match = new Match({ roundSeconds: timeParam > 0 ? timeParam : undefined });
const effects = new Effects();
const sounds = new SoundBank();
const tracker = new KeyTracker(window);
const cpu = new CpuController(20261129);
let paused = false;
let tick = 0;

// Exposed for play-testing and debugging in the browser console.
window.skylineClash = { match, effects, cpu };

window.addEventListener('pointerdown', () => sounds.unlock());
window.addEventListener('keydown', () => sounds.unlock());
canvas.addEventListener('pointerdown', (event) => {
  sounds.unlock();
  if (match.phase !== 'menu') return;
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (canvas.width / rect.width);
  const y = (event.clientY - rect.top) * (canvas.height / rect.height);
  for (const row of MENU_ROWS) {
    if (y >= row.y0 && y <= row.y1 && x >= 440 && x <= 840) {
      match.menuIndex = row.index;
      match.startMatch(row.index === 0 ? 'cpu' : '2p');
      sounds.select();
    }
  }
});

function currentIntents() {
  const one = intentFor(tracker, 'p1');
  const two = intentFor(tracker, 'p2');
  if (match.phase === 'menu' || match.phase === 'matchEnd') {
    const merged = mergeIntents(one, two);
    return [merged, merged];
  }
  const foe = match.mode === 'cpu' ? cpu.decide(match.volt, match.blaze) : two;
  return [one, foe];
}

function playEvents() {
  for (const event of match.events.splice(0)) {
    if (event.type === 'hit') {
      const heavy = event.move === 'special';
      effects.burst(event.x, event.y, event.attacker.def.spark, heavy ? 16 : 11, heavy ? 6 : 4.5);
      if (heavy) effects.addShake(5, 7);
      sounds.hit(heavy);
    } else if (event.type === 'block') {
      effects.blockBurst(event.x, event.y);
      sounds.block();
    } else if (event.type === 'ko') {
      effects.burst(event.x, event.y, event.attacker.def.spark, 22, 7);
      effects.addShake(8, 12);
      sounds.ko();
    }
  }
  for (const f of match.fighters) {
    if (f.action && f.action.frame === 0 && !f.action.sounded) {
      f.action.sounded = true;
      sounds.swing(f.action.move === 'special');
    }
  }
}

function step() {
  const [one, two] = currentIntents();
  if (one.pause && match.phase === 'fight') paused = !paused;
  if (!paused) {
    const wasPhase = match.phase;
    match.update(one, two);
    if (wasPhase === 'intro' && match.phase === 'fight') sounds.bell();
    playEvents();
  }
  effects.update();
  tracker.endFrame();
  tick++;
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const off = effects.shakeOffset();
  ctx.save();
  ctx.translate(off.x, off.y);
  drawStage(ctx, tick);
  const order = [...match.fighters].sort(
    (a, b) => (a.state === 'ko' ? 0 : 1) - (b.state === 'ko' ? 0 : 1),
  );
  for (const f of order) drawFighter(ctx, f, tick);
  effects.draw(ctx);
  ctx.restore();

  if (match.phase !== 'menu') drawHud(ctx, match, tick);
  if (match.phase === 'menu') drawMenu(ctx, match, tick);  if (match.phase === 'matchEnd') drawMatchEnd(ctx, match, tick);
  if (paused) {
    ctx.fillStyle = 'rgba(4, 2, 12, 0.55)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = 'italic bold 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PAUSED', 640, 380);
  }
}

if (shotName) {
  applyShot(match, effects, shotName);
  effects.update();
  effects.update();
  tick = 36;
  render();
} else {
  let last = performance.now();
  let acc = 0;
  const loop = (now) => {
    acc += Math.min(100, now - last);
    last = now;
    while (acc >= 1000 / 60) {
      step();
      acc -= 1000 / 60;
    }
    render();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
