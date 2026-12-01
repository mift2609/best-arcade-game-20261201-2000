// Lumen Drift — everything the player sees: the nebula backdrop, the skiff, the
// motes and shards, the HUD, and the title / pause / game-over screens.
// Rendering is pure drawing from a world state; it never changes the rules.
import { FIELD, FONT, PALETTE } from './config.js';
import { KIND_COMET, KIND_HEART, KIND_MOTE, KIND_SHARD } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

const NEBULA_COLOURS = [
  ['rgba(88, 40, 180, 0.55)', 'rgba(88, 40, 180, 0)'],
  ['rgba(24, 90, 160, 0.5)', 'rgba(24, 90, 160, 0)'],
  ['rgba(160, 30, 90, 0.45)', 'rgba(160, 30, 90, 0)'],
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeartShape(ctx, x, y, size, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-11, -4, -6, -12, 0, -6);
  ctx.bezierCurveTo(6, -12, 11, -4, 0, 5);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.restore();
}

function drawBackdrop(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, '#0d0624');
  grad.addColorStop(0.55, PALETTE.backdrop);
  grad.addColorStop(1, '#12082e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  for (const neb of state.nebulae) {
    const colours = NEBULA_COLOURS[neb.hue % NEBULA_COLOURS.length];
    const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
    g.addColorStop(0, colours[0]);
    g.addColorStop(1, colours[1]);
    ctx.fillStyle = g;
    ctx.fillRect(neb.x - neb.r, neb.y - neb.r, neb.r * 2, neb.r * 2);
  }

  for (const star of state.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(state.time * star.speed + star.twinkle));
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#dfe6ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMote(ctx, e) {
  const pulse = 1 + 0.18 * Math.sin(e.phase * 5);
  const r = e.r * pulse;
  const glow = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, r * 3);
  glow.addColorStop(0, 'rgba(255, 215, 94, 0.55)');
  glow.addColorStop(1, 'rgba(255, 215, 94, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(e.x, e.y, r * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.mote;
  ctx.beginPath();
  ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.moteRing;
  ctx.beginPath();
  ctx.arc(e.x - r * 0.3, e.y - r * 0.3, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 243, 176, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(e.x, e.y, r + 5 + 2 * Math.sin(e.phase * 3), 0, Math.PI * 2);
  ctx.stroke();
}

function drawShard(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.spin);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, e.r * 2.2);
  glow.addColorStop(0, 'rgba(255, 77, 109, 0.5)');
  glow.addColorStop(1, 'rgba(255, 77, 109, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, e.r * 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -e.r);
  ctx.lineTo(e.r * 0.75, 0);
  ctx.lineTo(0, e.r);
  ctx.lineTo(-e.r * 0.75, 0);
  ctx.closePath();
  ctx.fillStyle = PALETTE.shard;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -e.r * 0.5);
  ctx.lineTo(e.r * 0.38, 0);
  ctx.lineTo(0, e.r * 0.5);
  ctx.lineTo(-e.r * 0.38, 0);
  ctx.closePath();
  ctx.fillStyle = PALETTE.shardCore;
  ctx.fill();
  ctx.restore();
}

function drawComet(ctx, e) {
  const tail = 70;
  const angle = Math.atan2(e.vy, e.vx);
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(angle);
  const grad = ctx.createLinearGradient(-tail, 0, 0, 0);
  grad.addColorStop(0, 'rgba(255, 159, 67, 0)');
  grad.addColorStop(1, 'rgba(255, 159, 67, 0.8)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-tail, -5);
  ctx.lineTo(0, -e.r * 0.5);
  ctx.lineTo(0, e.r * 0.5);
  ctx.lineTo(-tail, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe3b3';
  ctx.beginPath();
  ctx.arc(0, 0, e.r * 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.comet;
  ctx.beginPath();
  ctx.arc(0, 0, e.r, 0, Math.PI * 2);
  ctx.globalAlpha = 0.35;
  ctx.fill();
  ctx.restore();
}

function drawEntityHeart(ctx, e) {
  const pulse = 1 + 0.25 * Math.sin(e.phase * 6);
  const glow = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 3);
  glow.addColorStop(0, 'rgba(255, 111, 165, 0.55)');
  glow.addColorStop(1, 'rgba(255, 111, 165, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.r * 3, 0, Math.PI * 2);
  ctx.fill();
  drawHeartShape(ctx, e.x, e.y, e.r * 1.9 * pulse, PALETTE.heart);
}

function drawPlayer(ctx, state) {
  const p = state.player;
  // Engine trail: fading dots along the recorded path.
  for (const t of p.trail) {
    ctx.globalAlpha = Math.max(0, t.life / 0.35) * 0.55;
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 5 * (t.life / 0.35) + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (p.invuln > 0 && Math.floor(state.time * 12) % 2 === 0) return; // blink while invulnerable

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 46);
  glow.addColorStop(0, 'rgba(93, 242, 255, 0.55)');
  glow.addColorStop(1, 'rgba(93, 242, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  // Engine flame, flickering behind the skiff.
  const flame = 12 + 6 * Math.sin(state.time * 31);
  ctx.fillStyle = '#ff9f43';
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.lineTo(-14 - flame, 0);
  ctx.lineTo(-14, 6);
  ctx.closePath();
  ctx.fill();
  // The skiff: a sleek arrow with swept wings.
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-12, -15);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 15);
  ctx.closePath();
  ctx.fillStyle = PALETTE.player;
  ctx.fill();
  ctx.strokeStyle = 'rgba(234, 252, 255, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.colour;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state, screen) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // Score, top centre, always visible.
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 44px ${FONT}`;
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 52);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText(`BEST ${Math.max(state.best, state.score)}`, FIELD.width / 2, 76);
  if (state.combo > 1 && screen === SCREEN_PLAY) {
    ctx.fillStyle = PALETTE.mote;
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(`COMBO x${state.combo}`, FIELD.width / 2, 106);
    const w = 120 * (state.comboTimer / 2.5);
    ctx.fillStyle = 'rgba(255, 215, 94, 0.35)';
    ctx.fillRect(FIELD.width / 2 - 60, 114, 120, 5);
    ctx.fillStyle = PALETTE.mote;
    ctx.fillRect(FIELD.width / 2 - 60, 114, Math.max(0, w), 5);
  }
  // Lives, top left, as hearts.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText('LIVES', 28, 34);
  for (let i = 0; i < state.lives; i += 1) {
    drawHeartShape(ctx, 44 + i * 34, 56, 22, PALETTE.heart);
  }
  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 28, 44);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText(state.wave >= 12 ? 'MAX WAVE' : 'NEXT WAVE SOON', FIELD.width - 28, 68);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `500 13px ${FONT}`;
  ctx.fillText('P pause · M mute', 28, FIELD.height - 18);
}

function centreText(ctx, text, y, font, colour) {
  ctx.textAlign = 'center';
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.fillText(text, FIELD.width / 2, y);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, FIELD.width / 2 - 430, 128, 860, 420, 24);
  ctx.fill();
  const bob = Math.sin(state.time * 1.6) * 6;
  centreText(ctx, 'LUMEN DRIFT', 250 + bob, `800 92px ${FONT}`, PALETTE.player);
  centreText(ctx, 'Ride the light. Gather the stars. Dodge the dark.', 300 + bob, `600 24px ${FONT}`, PALETTE.text);
  centreText(ctx, 'Catch glowing star motes to build your combo —', 372, `500 20px ${FONT}`, PALETTE.muted);
  centreText(ctx, 'void shards cost a life. Comets arrive from wave 3.', 400, `500 20px ${FONT}`, PALETTE.muted);
  const blink = 0.55 + 0.45 * Math.sin(state.time * 4);
  ctx.globalAlpha = blink;
  centreText(ctx, 'PRESS ENTER OR CLICK TO PLAY', 462, `700 26px ${FONT}`, PALETTE.mote);
  ctx.globalAlpha = 1;
  centreText(ctx, 'Arrows / WASD or mouse to steer · P pause · M mute', 508, `500 17px ${FONT}`, PALETTE.muted);
  if (state.best > 0) centreText(ctx, `BEST SCORE  ${state.best}`, 196, `700 20px ${FONT}`, PALETTE.mote);
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(7, 4, 18, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  centreText(ctx, 'PAUSED', 330, `800 72px ${FONT}`, PALETTE.text);
  centreText(ctx, 'Press P or click to keep drifting', 390, `600 22px ${FONT}`, PALETTE.muted);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(7, 4, 18, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, FIELD.width / 2 - 380, 150, 760, 380, 24);
  ctx.fill();
  centreText(ctx, 'GAME OVER', 250, `800 76px ${FONT}`, PALETTE.shard);
  centreText(ctx, 'FINAL SCORE', 316, `600 20px ${FONT}`, PALETTE.muted);
  centreText(ctx, String(state.score), 390, `800 84px ${FONT}`, PALETTE.text);
  const best = Math.max(state.best, state.score);
  centreText(ctx, state.score >= state.best && state.score > 0 ? `NEW BEST!  ${best}` : `BEST  ${best}`, 440, `700 24px ${FONT}`, PALETTE.mote);
  centreText(ctx, `WAVE ${state.wave}  ·  ${state.collected} MOTES GATHERED`, 478, `600 18px ${FONT}`, PALETTE.muted);
  const blink = 0.55 + 0.45 * Math.sin(state.time * 4);
  ctx.globalAlpha = blink;
  centreText(ctx, 'PRESS R TO FLY AGAIN', 516, `700 24px ${FONT}`, PALETTE.player);
  ctx.globalAlpha = 1;
}

/** Draw one frame. `screen` is one of the SCREEN_* constants. */
export function render(ctx, state, screen) {
  ctx.save();
  if (state.shake > 0) {
    const mag = state.shake * 18;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawBackdrop(ctx, state);
  if (screen !== SCREEN_TITLE) {
    for (const e of state.entities) {
      if (!e.active) continue;
      if (e.kind === KIND_MOTE) drawMote(ctx, e);
      else if (e.kind === KIND_SHARD) drawShard(ctx, e);
      else if (e.kind === KIND_COMET) drawComet(ctx, e);
      else if (e.kind === KIND_HEART) drawEntityHeart(ctx, e);
    }
    drawPlayer(ctx, state);
    drawParticles(ctx, state);
  }
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 77, 109, ${state.flash * 0.5})`;
    ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
  }
  ctx.restore();
  drawHud(ctx, state, screen);
  if (screen === SCREEN_TITLE) drawTitle(ctx, state);
  else if (screen === SCREEN_PAUSE) drawPause(ctx);
  else if (screen === SCREEN_OVER) drawGameOver(ctx, state);
}
