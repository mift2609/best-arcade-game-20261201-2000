// Lumen Drift — boot, the frame loop, screens, screenshot scenes and the
// headless self-test (?autotest=1). The simulation runs on a fixed 60 Hz step
// whatever the display's rate; rendering scales the 1280x720 field to the window.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput, trackPresses } from './input.js';
import { createWorld, EVENT_COLLECT, EVENT_HIT, EVENT_OVER, EVENT_WAVE, EVENT_HEART } from './world.js';
import { render, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam !== 0 ? seedParam : 1;
const shotName = params.get('shot');
const autotest = params.get('autotest') === '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const testEl = document.getElementById('testout');
const audio = createAudio();
const input = createInput(canvas);
trackPresses(input);

const world = createWorld(seed);
try {
  world.state.best = Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
} catch {
  world.state.best = 0;
}

let screen = SCREEN_TITLE;
let scale = 1;
let offsetX = 0;
let offsetY = 0;
let lastStatus = '';

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * window.devicePixelRatio);
  canvas.height = Math.floor(h * window.devicePixelRatio);
  scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  offsetX = (canvas.width - FIELD.width * scale) / 2;
  offsetY = (canvas.height - FIELD.height * scale) / 2;
  input.setTransform(scale, offsetX, offsetY);
}
window.addEventListener('resize', resize);
resize();

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, String(Math.max(world.state.best, world.state.score)));
  } catch {
    // Private mode or no storage: the best score just lives for this visit.
  }
}

function startGame() {
  audio.unlock();
  world.reset(seed);
  world.state.best = Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
  screen = SCREEN_PLAY;
  audio.start();
}

function endGame() {
  screen = SCREEN_OVER;
  saveBest();
  audio.gameOver();
}

function setStatus(text) {
  if (text === lastStatus) return;
  lastStatus = text;
  statusEl.textContent = text;
}

function handleEvents(events) {
  if (events & EVENT_COLLECT) audio.collect(world.state.combo);
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_HEART) audio.heart();
  if (events & EVENT_WAVE) audio.waveUp();
  if (events & EVENT_OVER) endGame();
}

function stepFrame(dt) {
  if (screen === SCREEN_PLAY) {
    const events = world.step(dt, input.steering());
    handleEvents(events);
    setStatus(`Score ${world.state.score}, wave ${world.state.wave}, ${world.state.lives} lives.`);
  } else if (screen === SCREEN_TITLE) {
    // The backdrop stays alive behind the title overlay; if the idle skiff is
    // ever caught, the backdrop simply restarts.
    world.step(dt, { x: 0, y: 0, mouse: null });
    if (world.state.over) world.reset(seed);
  }
  // On the game-over screen the world is frozen: the final score must stay put.
}

function onKey() {
  if (input.consume('enter') || input.consume(' ')) {
    if (screen === SCREEN_TITLE) startGame();
    else if (screen === SCREEN_OVER) startGame();
    else if (screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
  }
  if (input.consume('r') && screen === SCREEN_OVER) startGame();
  if (input.consume('p') || input.consume('escape')) {
    if (screen === SCREEN_PLAY) screen = SCREEN_PAUSE;
    else if (screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
  }
  if (input.consume('m')) audio.toggleMute();
}

canvas.addEventListener('pointerdown', () => {
  audio.unlock();
  if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
  else if (screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
});

// ---- deterministic screenshot scenes: ?shot=start|play|wave|end&seed=N ----
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  if (screen === SCREEN_OVER) saveBest();
  resize();
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  render(ctx, world.state, screen);
  document.title = `Lumen Drift — ${shotName} (score ${world.state.score}, wave ${world.state.wave}, lives ${world.state.lives})`;
} else if (autotest) {
  // Headless self-test: play the real rules with the autopilot and report.
  runAutotest();
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    onKey();
    acc += elapsed;
    while (acc >= STEP) {
      stepFrame(STEP);
      acc -= STEP;
    }
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    render(ctx, world.state, screen);
  }
  requestAnimationFrame(frame);
}

/** Play the game headlessly and write the results into the page for the tester. */
function runAutotest() {
  const errors = [];
  window.addEventListener('error', (event) => errors.push(String(event.message)));
  const steer = { x: 0, y: 0, mouse: null };
  const result = { errors, score: 0, lives: 0, wave: 0, collected: 0, hits: 0, over: false, steps: 0 };
  try {
    // Phase 1: title backdrop ticks without crashing.
    world.reset(seed);
    for (let i = 0; i < 300; i += 1) world.step(STEP, steer);
    result.titleTicks = 300;
    // Phase 2: play 90 simulated seconds with a simple autopilot.
    world.reset(seed);
    let events = 0;
    for (let i = 0; i < 90 / STEP; i += 1) {
      events = world.step(STEP, autopilotStep(world.state));
      result.steps = i + 1;
      if (events & EVENT_OVER) break;
    }
    result.score = world.state.score;
    result.lives = world.state.lives;
    result.wave = world.state.wave;
    result.collected = world.state.collected;
    result.hits = world.state.hits;
    result.over = world.state.over;
    result.spawned = world.state.spawned;
    // Phase 3: a fresh world must reach game over eventually with a blind pilot.
    world.reset(seed + 7);
    let overAt = -1;
    for (let i = 0; i < 600 / STEP; i += 1) {
      events = world.step(STEP, { x: 0, y: 0, mouse: null });
      if (events & EVENT_OVER) {
        overAt = i;
        break;
      }
    }
    result.blindGameOverStep = overAt;
    result.blindOver = world.state.over;
    result.blindScore = world.state.score;
    // Phase 4: the game-over screen renders without throwing.
    resize();
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    render(ctx, world.state, SCREEN_OVER);
    result.renderOver = true;
    render(ctx, world.state, SCREEN_TITLE);
    result.renderTitle = true;
  } catch (err) {
    errors.push(`exception: ${err.message}`);
  }
  const line = `AUTOTEST ${JSON.stringify(result)}`;
  testEl.textContent = line;
  document.title = line;
}

/** Minimal chase-the-nearest-mote pilot used only by the self-test. */
function autopilotStep(state) {
  const p = state.player;
  let mote = null;
  for (const e of state.entities) {
    if (e.active && e.kind === 'mote' && (mote === null || e.y > mote.y)) mote = e;
  }
  if (!mote) return { x: 0, y: 0, mouse: null };
  const dx = mote.x - p.x;
  const dy = mote.y - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 10) return { x: 0, y: 0, mouse: null };
  return { x: dx / dist, y: dy / dist, mouse: null };
}

// Exposed for live play-testing from the console and headless drivers.
window.__lumen = {
  get state() {
    return world.state;
  },
  get screen() {
    return screen;
  },
  start: startGame,
};
