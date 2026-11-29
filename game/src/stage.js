// The stage: a neon rooftop above a night city. Everything is drawn
// with canvas shapes — a gradient sky, a moon, two skyline layers with
// lit windows, glowing signs, and the rooftop slab the fighters stand
// on. The dressing is generated once from a fixed seed, so the stage
// looks identical on every load and in every screenshot.

import { FLOOR_Y, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { createRng } from './rng.js';

const rng = createRng(112233);

const STARS = Array.from({ length: 110 }, () => ({
  x: rng() * VIEW_WIDTH,
  y: rng() * 380,
  r: 0.6 + rng() * 1.5,
  phase: rng() * Math.PI * 2,
}));

function skyline(baseY, minH, maxH, minW, maxW) {
  const buildings = [];
  let x = -20;
  while (x < VIEW_WIDTH + 20) {
    const w = minW + rng() * (maxW - minW);
    const h = minH + rng() * (maxH - minH);
    const windows = [];
    const cols = Math.floor(w / 16);
    const rows = Math.floor(h / 22);
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        if (rng() < 0.34) windows.push({ dx: 5 + c * 16, dy: 8 + r * 22, warm: rng() < 0.7 });
      }
    }
    buildings.push({ x, w, h, windows });
    x += w + 2 + rng() * 10;
  }
  return buildings;
}

const FAR = skyline(FLOOR_Y, 120, 300, 46, 92);
const NEAR = skyline(FLOOR_Y, 60, 170, 60, 120);

function drawBuildings(ctx, buildings, baseY, color, windowAlpha) {
  ctx.fillStyle = color;
  for (const b of buildings) {
    ctx.fillRect(b.x, baseY - b.h, b.w, b.h);
  }
  for (const b of buildings) {
    for (const win of b.windows) {
      ctx.fillStyle = win.warm
        ? `rgba(255, 196, 110, ${windowAlpha})`
        : `rgba(150, 220, 255, ${windowAlpha})`;
      ctx.fillRect(b.x + win.dx, baseY - b.h + win.dy, 6, 8);
    }
  }
}

function neonSign(ctx, x, y, text, color, tick) {
  const flicker = Math.sin(tick * 0.31 + x) > -0.92 ? 1 : 0.35;
  ctx.save();
  ctx.globalAlpha = flicker;
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.fillStyle = 'rgba(8, 6, 20, 0.85)';
  const w = ctx.measureText(text).width + 26;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 40, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 13, y + 21);
  ctx.restore();
}

export function drawStage(ctx, tick) {
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, '#070418');
  sky.addColorStop(0.55, '#1c0d3d');
  sky.addColorStop(1, '#33124f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, FLOOR_Y);

  for (const star of STARS) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(tick * 0.02 + star.phase));
    ctx.fillStyle = `rgba(230, 238, 255, ${0.75 * tw})`;
    ctx.fillRect(star.x, star.y, star.r, star.r);
  }

  // The moon and its halo.
  ctx.save();
  ctx.shadowColor = 'rgba(245, 234, 210, 0.8)';
  ctx.shadowBlur = 42;
  ctx.fillStyle = '#f5ead2';
  ctx.beginPath();
  ctx.arc(1064, 118, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(214, 199, 168, 0.5)';
  ctx.beginPath();
  ctx.arc(1048, 104, 8, 0, Math.PI * 2);
  ctx.arc(1082, 134, 6, 0, Math.PI * 2);
  ctx.arc(1058, 140, 4.5, 0, Math.PI * 2);
  ctx.fill();

  drawBuildings(ctx, FAR, FLOOR_Y, '#150e30', 0.5);
  drawBuildings(ctx, NEAR, FLOOR_Y, '#0c0820', 0.85);

  ctx.font = 'bold 24px system-ui, sans-serif';
  neonSign(ctx, 118, FLOOR_Y - 218, 'SKY', '#ff5da2', tick);
  neonSign(ctx, 1010, FLOOR_Y - 168, 'HOTEL', '#39d5e8', tick + 40);

  // The rooftop slab: a dark deck with a lit front edge and panel seams.
  const deck = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW_HEIGHT);
  deck.addColorStop(0, '#1a1428');
  deck.addColorStop(1, '#0a0714');
  ctx.fillStyle = deck;
  ctx.fillRect(0, FLOOR_Y, VIEW_WIDTH, VIEW_HEIGHT - FLOOR_Y);
  ctx.fillStyle = '#2de2e6';
  ctx.fillRect(0, FLOOR_Y, VIEW_WIDTH, 3);
  ctx.fillStyle = 'rgba(45, 226, 230, 0.16)';
  ctx.fillRect(0, FLOOR_Y + 3, VIEW_WIDTH, 7);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 2;
  for (let x = 84; x < VIEW_WIDTH; x += 118) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y + 12);
    ctx.lineTo(x - 14, VIEW_HEIGHT);
    ctx.stroke();
  }

  // Roof props: a water tank on the left, an antenna on the right.
  ctx.fillStyle = '#080614';
  ctx.fillRect(28, FLOOR_Y - 96, 74, 96);
  ctx.beginPath();
  ctx.moveTo(20, FLOOR_Y - 96);
  ctx.lineTo(110, FLOOR_Y - 96);
  ctx.lineTo(65, FLOOR_Y - 128);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#080614';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(1218, FLOOR_Y);
  ctx.lineTo(1218, FLOOR_Y - 150);
  ctx.moveTo(1196, FLOOR_Y - 128);
  ctx.lineTo(1240, FLOOR_Y - 128);
  ctx.moveTo(1204, FLOOR_Y - 104);
  ctx.lineTo(1232, FLOOR_Y - 104);
  ctx.stroke();
  ctx.fillStyle = '#ff3860';
  ctx.beginPath();
  ctx.arc(1218, FLOOR_Y - 156, 4, 0, Math.PI * 2);
  ctx.fill();
}
