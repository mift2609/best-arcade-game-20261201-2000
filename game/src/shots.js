// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (chase the nearest mote, keep clear of shards and comets), so the frame
// is what a short game really looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, KIND_COMET, KIND_HEART, KIND_MOTE, KIND_SHARD } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 22;
const WAVE_SECONDS = 42;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Danger score of standing at (x, y) `t` seconds from now; high means a shard is near. */
function dangerAt(state, x, y, t) {
  let danger = 0;
  for (const e of state.entities) {
    if (!e.active || e.kind === KIND_MOTE || e.kind === KIND_HEART) continue;
    const ex = e.x + e.vx * t;
    const ey = e.y + e.vy * t;
    const dx = ex - x;
    const dy = ey - y;
    const d2 = dx * dx + dy * dy;
    const reach = e.r + 26;
    if (d2 < reach * reach * 4) danger += (reach * 2 - Math.sqrt(d2)) / reach;
  }
  return danger;
}

/**
 * Steer the skiff: toward the nearest mote when the way is clear, away from the
 * nearest shard when one closes in. `horizon` is how far ahead it looks: the play
 * scene looks well ahead and survives; the end scene looks only a moment ahead,
 * so it is caught out once the shards speed up, as a hurried player is.
 */
function autopilot(state, horizon) {
  const p = state.player;
  let mote = null;
  for (const e of state.entities) {
    if (!e.active || e.kind !== KIND_MOTE) continue;
    if (mote === null || e.y > mote.y) mote = e;
  }
  let tx = FIELD.width / 2;
  let ty = FIELD.height * 0.6;
  if (mote) {
    tx = mote.x;
    ty = mote.y;
  }
  // Flee the closest shard inside the danger radius.
  let threat = null;
  let threatDist = Infinity;
  for (const e of state.entities) {
    if (!e.active || (e.kind !== KIND_SHARD && e.kind !== KIND_COMET)) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < threatDist) {
      threatDist = d;
      threat = e;
    }
  }
  if (threat && threatDist < 150) {
    const away = Math.atan2(p.y - threat.y, p.x - threat.x);
    tx = p.x + Math.cos(away) * 200;
    ty = p.y + Math.sin(away) * 200;
  }
  const dx = tx - p.x;
  const dy = ty - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 8) return { x: 0, y: 0, mouse: null };
  // Only commit to the move if it is not clearly more dangerous than standing still.
  const ahead = dangerAt(state, p.x + (dx / dist) * 60, p.y + (dy / dist) * 60, horizon);
  const here = dangerAt(state, p.x, p.y, horizon);
  if (ahead > here + 0.4) return { x: 0, y: 0, mouse: null };
  return { x: dx / dist, y: dy / dist, mouse: null };
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset(1);
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0, mouse: null });
    return { screen: SCREEN_TITLE };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'wave' ? WAVE_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? 0.15 : 0.7;
  for (let i = 0; i < limit / STEP; i += 1) {
    if (world.step(STEP, autopilot(world.state, horizon)) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY };
}
