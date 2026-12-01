// Lumen Drift — the simulation. A light skiff drifts through a neon nebula,
// gathering star motes for points while void shards, and later comets, hunt it.
// Pure logic: no DOM, no canvas, no audio here, so screenshots and tests can
// drive it with a fixed step and a seeded random generator.
import { COMET, FIELD, HEART, LIVES, MAX_LIVES, MOTE, PLAYER, POOL_SIZE, SHARD, STEP, WAVE } from './config.js';
import { createRandom, range } from './random.js';

export const EVENT_COLLECT = 1;
export const EVENT_HIT = 2;
export const EVENT_WAVE = 4;
export const EVENT_OVER = 8;
export const EVENT_HEART = 16;

export const KIND_MOTE = 'mote';
export const KIND_SHARD = 'shard';
export const KIND_COMET = 'comet';
export const KIND_HEART = 'heart';

function makeEntity(kind, x, y, vx, vy, r) {
  return { kind, x, y, vx, vy, r, spin: 0, phase: 0, active: true, born: 0 };
}

export function createWorld(seed) {
  let random = createRandom(seed);
  const state = {
    time: 0,
    elapsed: 0,
    score: 0,
    best: 0,
    lives: LIVES,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    over: false,
    shake: 0,
    flash: 0,
    player: { x: FIELD.width / 2, y: FIELD.height * 0.62, vx: 0, vy: 0, invuln: 0, angle: -Math.PI / 2, trail: [] },
    entities: [],
    particles: [],
    stars: [],
    moteTimer: 0.4,
    shardTimer: 1.2,
    cometTimer: 5,
    heartTimer: HEART.interval,
    spawned: { motes: 0, shards: 0, comets: 0, hearts: 0 },
    collected: 0,
    hits: 0,
  };

  // A fixed starfield for the backdrop, seeded so every run looks the same.
  for (let i = 0; i < 130; i += 1) {
    state.stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      r: range(random, 0.6, 2.2),
      twinkle: range(random, 0, Math.PI * 2),
      speed: range(random, 0.2, 1.0),
    });
  }
  // Three soft nebula blobs, placed once per seed.
  state.nebulae = [
    { x: range(random, 150, 500), y: range(random, 80, 300), r: range(random, 220, 340), hue: 0 },
    { x: range(random, 700, 1150), y: range(random, 60, 260), r: range(random, 200, 320), hue: 1 },
    { x: range(random, 400, 900), y: range(random, 420, 640), r: range(random, 220, 330), hue: 2 },
  ];

  function spawnMote() {
    if (state.entities.length >= POOL_SIZE) return;
    const speed = MOTE.baseSpeed + MOTE.speedPerWave * (state.wave - 1);
    state.entities.push(makeEntity(
      KIND_MOTE,
      range(random, 40, FIELD.width - 40),
      -20,
      range(random, -30, 30),
      range(random, speed * 0.8, speed * 1.25),
      MOTE.radius,
    ));
    state.spawned.motes += 1;
  }

  function spawnShard() {
    if (state.entities.length >= POOL_SIZE) return;
    const speed = SHARD.baseSpeed + SHARD.speedPerWave * (state.wave - 1);
    state.entities.push(makeEntity(
      KIND_SHARD,
      range(random, 50, FIELD.width - 50),
      -24,
      range(random, -70, 70),
      range(random, speed * 0.85, speed * 1.2),
      SHARD.radius,
    ));
    state.spawned.shards += 1;
  }

  function spawnComet() {
    if (state.entities.length >= POOL_SIZE) return;
    const fromLeft = random() < 0.5;
    const y = range(random, 60, FIELD.height * 0.55);
    state.entities.push(makeEntity(
      KIND_COMET,
      fromLeft ? -20 : FIELD.width + 20,
      y,
      (fromLeft ? 1 : -1) * range(random, COMET.speed * 0.85, COMET.speed * 1.15),
      range(random, 40, 140),
      COMET.radius,
    ));
    state.spawned.comets += 1;
  }

  function spawnHeart() {
    if (state.entities.length >= POOL_SIZE) return;
    state.entities.push(makeEntity(
      KIND_HEART,
      range(random, 60, FIELD.width - 60),
      -20,
      range(random, -15, 15),
      80,
      HEART.radius,
    ));
    state.spawned.hearts += 1;
  }

  function burst(x, y, colour, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const v = range(random, speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: range(random, 0.35, 0.8),
        max: 0.8,
        r: range(random, 2, 4.5),
        colour,
      });
    }
    if (state.particles.length > 220) state.particles.splice(0, state.particles.length - 220);
  }

  function reset(seedValue) {
    // Fresh random stream and a fresh inner state, copied key by key into the
    // state object the closures (and the renderer) already hold.
    random = createRandom(seedValue);
    const fresh = createWorld(seedValue);
    for (const key of Object.keys(fresh.state)) state[key] = fresh.state[key];
  }

  /**
   * Advance the world one fixed step.
   * `steer` is { x, y } from the keyboard (-1..1 each) and an optional `mouse`
   * target { x, y } the skiff drifts toward when no key is held.
   * Returns a bitmask of EVENT_* for this step.
   */
  function step(dt, steer) {
    if (state.over) return 0;
    let events = 0;
    state.time += dt;
    state.elapsed += dt;

    const wave = Math.min(WAVE.max, Math.floor(state.elapsed / WAVE.seconds) + 1);
    if (wave !== state.wave) {
      state.wave = wave;
      events |= EVENT_WAVE;
    }

    // --- player movement: keyboard acceleration, or drift toward the mouse ---
    const p = state.player;
    let ax = 0;
    let ay = 0;
    if (steer.x !== 0 || steer.y !== 0) {
      ax = steer.x * PLAYER.accel;
      ay = steer.y * PLAYER.accel;
    } else if (steer.mouse) {
      const dx = steer.mouse.x - p.x;
      const dy = steer.mouse.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const pull = Math.min(1, dist / 140) * PLAYER.accel * 0.9;
        ax = (dx / dist) * pull;
        ay = (dy / dist) * pull;
      }
    }
    p.vx += ax * dt;
    p.vy += ay * dt;
    const drag = Math.max(0, 1 - PLAYER.drag * dt);
    p.vx *= drag;
    p.vy *= drag;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > PLAYER.maxSpeed) {
      p.vx = (p.vx / speed) * PLAYER.maxSpeed;
      p.vy = (p.vy / speed) * PLAYER.maxSpeed;
    }
    p.x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, p.x + p.vx * dt));
    p.y = Math.min(FIELD.height - PLAYER.radius, Math.max(PLAYER.radius, p.y + p.vy * dt));
    if (speed > 40) p.angle = Math.atan2(p.vy, p.vx);
    p.invuln = Math.max(0, p.invuln - dt);
    p.trail.unshift({ x: p.x, y: p.y, life: 0.35 });
    if (p.trail.length > 22) p.trail.pop();
    for (const t of p.trail) t.life -= dt;
    p.trail = p.trail.filter((t) => t.life > 0);

    // --- combo decay ---
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // --- spawning ---
    const moteInterval = Math.max(MOTE.minInterval, MOTE.interval * Math.pow(MOTE.intervalScale, state.wave - 1));
    state.moteTimer -= dt;
    if (state.moteTimer <= 0) {
      spawnMote();
      state.moteTimer = moteInterval * range(random, 0.7, 1.3);
    }
    const shardInterval = Math.max(SHARD.minInterval, SHARD.interval * Math.pow(SHARD.intervalScale, state.wave - 1));
    state.shardTimer -= dt;
    if (state.shardTimer <= 0) {
      spawnShard();
      state.shardTimer = shardInterval * range(random, 0.75, 1.25);
    }
    if (state.wave >= COMET.fromWave) {
      state.cometTimer -= dt;
      if (state.cometTimer <= 0) {
        spawnComet();
        state.cometTimer = COMET.interval * range(random, 0.8, 1.3);
      }
    }
    state.heartTimer -= dt;
    if (state.heartTimer <= 0) {
      spawnHeart();
      state.heartTimer = HEART.interval * range(random, 0.9, 1.2);
    }

    // --- entities: move, spin, cull, collide ---
    for (const e of state.entities) {
      if (!e.active) continue;
      e.born += dt;
      e.phase += dt;
      e.spin += dt * (e.kind === KIND_SHARD ? 2.4 : 1.2);
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      const margin = 60;
      if (e.y > FIELD.height + margin || e.x < -margin || e.x > FIELD.width + margin) {
        e.active = false;
        continue;
      }
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const reach = e.r + PLAYER.radius - 4;
      if (dx * dx + dy * dy > reach * reach) continue;
      if (e.kind === KIND_MOTE) {
        e.active = false;
        state.combo = state.comboTimer > 0 ? Math.min(MOTE.maxCombo, state.combo + 1) : 1;
        state.comboTimer = MOTE.comboWindow;
        state.score += MOTE.points * state.combo;
        state.collected += 1;
        burst(e.x, e.y, '#ffd75e', 10, 180);
        events |= EVENT_COLLECT;
      } else if (e.kind === KIND_HEART) {
        e.active = false;
        if (state.lives < MAX_LIVES) state.lives += 1;
        else state.score += HEART.bonusPoints;
        burst(e.x, e.y, '#ff6fa5', 16, 220);
        events |= EVENT_HEART;
      } else if (p.invuln <= 0) {
        e.active = false;
        state.lives -= 1;
        state.hits += 1;
        state.combo = 0;
        state.comboTimer = 0;
        state.shake = 0.45;
        state.flash = 0.35;
        p.invuln = PLAYER.invulnerable;
        burst(p.x, p.y, '#ff4d6d', 22, 320);
        events |= EVENT_HIT;
        if (state.lives <= 0) {
          state.over = true;
          burst(p.x, p.y, '#5df2ff', 40, 420);
          events |= EVENT_OVER;
        }
      }
    }
    state.entities = state.entities.filter((e) => e.active);

    // --- particles ---
    for (const pt of state.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.98;
      pt.vy *= 0.98;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);

    state.shake = Math.max(0, state.shake - dt);
    state.flash = Math.max(0, state.flash - dt);
    return events;
  }

  return { state, step, reset, STEP };
}
