// Lumen Drift — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  accel: 2600,
  maxSpeed: 540,
  drag: 3.2,
  invulnerable: 2.0,
};

export const LIVES = 3;
export const MAX_LIVES = 5;

/** Seconds of play per wave; difficulty stops growing at the last wave. */
export const WAVE = { seconds: 18, max: 12 };

export const MOTE = {
  radius: 11,
  points: 10,
  /** Seconds a collected mote keeps the combo alive. */
  comboWindow: 2.5,
  maxCombo: 8,
  baseSpeed: 70,
  speedPerWave: 9,
  interval: 0.85,
  intervalScale: 0.93,
  minInterval: 0.3,
};

export const SHARD = {
  radius: 17,
  baseSpeed: 150,
  speedPerWave: 22,
  interval: 1.5,
  intervalScale: 0.9,
  minInterval: 0.55,
};

export const COMET = {
  radius: 15,
  speed: 430,
  /** First wave a comet can appear in. */
  fromWave: 3,
  interval: 6.0,
};

export const HEART = {
  radius: 14,
  /** Seconds between possible heart spawns (rare). */
  interval: 26,
  bonusPoints: 250,
};

/** How many falling things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 96;

export const PALETTE = {
  backdrop: '#070412',
  nebulaA: '#2a1155',
  nebulaB: '#0e2a4d',
  nebulaC: '#4d0e3a',
  player: '#5df2ff',
  playerCore: '#eafcff',
  mote: '#ffd75e',
  moteRing: '#fff3b0',
  shard: '#ff4d6d',
  shardCore: '#7a0e2e',
  comet: '#ff9f43',
  heart: '#ff6fa5',
  text: '#f4f6ff',
  muted: '#9aa3c7',
  panel: 'rgba(10, 8, 28, 0.72)',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lumen-drift.best';
