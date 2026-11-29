// Keyboard input. A KeyTracker records which keys are held and which
// were newly pressed since the last frame; intentFor then maps a
// player's key set onto the intent object the fighters understand.
// Player one: A/D move, W jump, S guard, F jab, G special.
// Player two: arrow keys move and guard, K prod, L special.
// Enter confirms, Escape cancels, P pauses — read by both players.

import { EMPTY_INTENT } from './fighter.js';

const GAME_CODES = new Set([
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG',
  'KeyK', 'KeyL', 'KeyP', 'Enter', 'Escape',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
]);

export class KeyTracker {
  constructor(target) {
    this.held = new Set();
    this.pressed = new Set();
    target.addEventListener('keydown', (event) => {
      if (GAME_CODES.has(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.held.add(event.code);
    });
    target.addEventListener('keyup', (event) => {
      this.held.delete(event.code);
    });
    target.addEventListener('blur', () => {
      this.held.clear();
      this.pressed.clear();
    });
  }

  endFrame() {
    this.pressed.clear();
  }
}

const MAPS = {
  p1: {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    light: 'KeyF', special: 'KeyG',
  },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    light: 'KeyK', special: 'KeyL',
  },
};

export function intentFor(tracker, player) {
  const map = MAPS[player];
  const held = (code) => tracker.held.has(code);
  const tapped = (code) => tracker.pressed.has(code);
  return {
    ...EMPTY_INTENT,
    left: held(map.left),
    right: held(map.right),
    jump: tapped(map.jump),
    block: held(map.block),
    light: tapped(map.light),
    special: tapped(map.special),
    up: tapped(map.jump),
    down: tapped(map.block),
    confirm: tapped('Enter') || tapped(map.light),
    cancel: tapped('Escape'),
    pause: tapped('KeyP'),
  };
}

// The two players' menu and match-end inputs merged: either side can
// navigate, confirm or cancel.
export function mergeIntents(a, b) {
  const merged = { ...EMPTY_INTENT };
  for (const key of Object.keys(merged)) merged[key] = Boolean(a[key] || b[key]);
  return merged;
}
