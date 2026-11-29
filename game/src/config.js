// Skyline Clash — shared tuning numbers. Every other module reads its
// constants from here so the game's feel can be adjusted in one place.
// Coordinates: x grows to the right, y grows downward, and a fighter's
// position is the centre of its feet on the rooftop floor.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const FLOOR_Y = 648;

export const STAGE_MIN_X = 64;
export const STAGE_MAX_X = 1216;

export const GRAVITY = 0.95;
export const WALK_SPEED = 4.4;
export const AIR_DRIFT = 3.6;
export const JUMP_VELOCITY = -19.5;

export const MAX_HEALTH = 100;
export const ROUNDS_TO_WIN = 2;
export const ROUND_SECONDS = 60;
export const INTRO_FRAMES = 100;
export const ROUND_END_FRAMES = 175;

export const START_X = [430, 850];

// Move data, per fighter and move name. Frames are at 60 steps a second.
// span is [top, bottom] measured upward from the attacker's feet: the
// vertical band the strike can hit. reach is how far past the attacker's
// front edge the strike extends.
export const MOVES = {
  blaze: {
    light: {
      label: 'Ember Jab', startup: 6, active: 4, recovery: 8,
      reach: 76, span: [162, 89], damage: 5, chip: 1, push: 5,
      hitstun: 20, blockstun: 8, hitstop: 3, launch: 0,
    },
    special: {
      label: 'Rising Flame Arc', startup: 12, active: 6, recovery: 24,
      reach: 86, span: [213, 35], damage: 11, chip: 2, push: 9,
      hitstun: 24, blockstun: 12, hitstop: 6, launch: 7.5,
    },
  },
  volt: {
    light: {
      label: 'Storm Prod', startup: 9, active: 4, recovery: 10,
      reach: 110, span: [154, 92], damage: 5, chip: 1, push: 5,
      hitstun: 23, blockstun: 8, hitstop: 3, launch: 0,
    },
    special: {
      label: 'Thunder Arc Sweep', startup: 15, active: 5, recovery: 27,
      reach: 130, span: [149, 70], damage: 11, chip: 2, push: 10,
      hitstun: 24, blockstun: 12, hitstop: 6, launch: 0,
    },
  },
};

// The two fighters. bodyW/bodyH size the hurt box; the palette drives the
// hand-drawn art in fighters-art.js.
export const FIGHTER_DEFS = {
  blaze: {
    id: 'blaze', name: 'BLAZE', epithet: 'the Crimson Fist',
    bodyW: 73, bodyH: 200,
    skin: '#f2c29b', hair: '#1c1420', cloth: '#d7263d', clothDark: '#8f1626',
    trim: '#ffd23f', glove: '#e63946', spark: '#ffab5e',
  },
  volt: {
    id: 'volt', name: 'VOLT', epithet: 'the Azure Staff',
    bodyW: 73, bodyH: 200,
    skin: '#e8b98d', hair: '#cfd8e3', cloth: '#0e7c86', clothDark: '#084e57',
    trim: '#7ce7ff', glove: '#0aa2b5', spark: '#8feaff',
  },
};
