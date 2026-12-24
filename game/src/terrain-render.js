// Pre-renders the whole island once (sea, sand, meadows, fields, river, roads,
// plazas, bridges) so each frame is a single blit plus living things on top.
import { WORLD_W, WORLD_H } from './config.js';
import { makeRng, pointInPolygon } from './rng.js';
import { ISLAND_COAST, RIVER, ROADS, BRIDGES, LANDMARKS, FIELDS, RUIN } from './world-map.js';

function tracePolygon(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
}

function traceSmooth(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
}

function paintSea(ctx, rng) {
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  grad.addColorStop(0, '#3fb3c9');
  grad.addColorStop(0.55, '#2e9db8');
  grad.addColorStop(1, '#1d7fa3');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 340; i++) {
    const x = rng() * WORLD_W;
    const y = rng() * WORLD_H;
    if (pointInPolygon(x, y, ISLAND_COAST)) continue;
    const w = 26 + rng() * 60;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x, y - 7, x + w / 2, y);
    ctx.stroke();
  }
}

function paintIslandBase(ctx, rng) {
  // Shallow halo, then sand rim, then grass.
  for (const [width, colour] of [[150, 'rgba(140,225,220,0.55)'], [84, '#f6dfa4'], [40, '#eed28e']]) {
    tracePolygon(ctx, ISLAND_COAST);
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  const grad = ctx.createLinearGradient(0, 150, 0, WORLD_H);
  grad.addColorStop(0, '#8fce6d');
  grad.addColorStop(0.5, '#74bd5e');
  grad.addColorStop(1, '#5cab52');
  tracePolygon(ctx, ISLAND_COAST);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  tracePolygon(ctx, ISLAND_COAST);
  ctx.clip();
  // Meadow patches in varied greens.
  const greens = ['rgba(150,215,110,0.5)', 'rgba(96,170,80,0.45)', 'rgba(190,225,130,0.4)', 'rgba(70,150,90,0.35)'];
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = greens[i % greens.length];
    ctx.beginPath();
    ctx.ellipse(rng() * WORLD_W, rng() * WORLD_H, 90 + rng() * 260, 55 + rng() * 150, rng() * 3, 0, 6.29);
    ctx.fill();
  }
  // Forest floor in the north-east.
  ctx.fillStyle = 'rgba(46,107,62,0.35)';
  ctx.beginPath();
  ctx.ellipse(2820, 760, 620, 520, 0.4, 0, 6.29);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(760, 760, 480, 420, -0.3, 0, 6.29);
  ctx.fill();
  // Mountain ground.
  ctx.fillStyle = 'rgba(148,158,160,0.55)';
  ctx.beginPath();
  ctx.ellipse(2050, 450, 760, 360, 0, 0, 6.29);
  ctx.fill();
  ctx.restore();
}

function paintFields(ctx, rng) {
  for (const f of FIELDS) {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.angle);
    ctx.fillStyle = f.colour;
    ctx.beginPath();
    ctx.roundRect(-f.w / 2, -f.h / 2, f.w, f.h, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,85,30,0.35)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 5;
    for (let x = -f.w / 2 + 26; x < f.w / 2 - 10; x += 34) {
      ctx.beginPath();
      ctx.moveTo(x, -f.h / 2 + 14);
      ctx.lineTo(x + 12, f.h / 2 - 14);
      ctx.stroke();
    }
    ctx.restore();
  }
  void rng;
}

function paintRiver(ctx) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  traceSmooth(ctx, RIVER);
  ctx.strokeStyle = '#e8d194';
  ctx.lineWidth = 118;
  ctx.stroke();
  traceSmooth(ctx, RIVER);
  ctx.strokeStyle = '#35a6c4';
  ctx.lineWidth = 92;
  ctx.stroke();
  traceSmooth(ctx, RIVER);
  ctx.strokeStyle = 'rgba(170,235,245,0.75)';
  ctx.lineWidth = 34;
  ctx.stroke();
}

function paintRoads(ctx) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const road of ROADS) {
    traceSmooth(ctx, road.pts);
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 54;
    ctx.stroke();
    traceSmooth(ctx, road.pts);
    ctx.strokeStyle = '#e9d3a1';
    ctx.lineWidth = 42;
    ctx.stroke();
    traceSmooth(ctx, road.pts);
    ctx.strokeStyle = 'rgba(255,252,240,0.85)';
    ctx.lineWidth = 5;
    ctx.setLineDash([26, 30]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function paintPlazasAndPiers(ctx) {
  for (const lm of LANDMARKS) {
    ctx.fillStyle = 'rgba(238,216,168,0.9)';
    ctx.beginPath();
    ctx.ellipse(lm.x, lm.y + 26, 168, 104, 0, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,125,70,0.5)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(160,125,70,0.28)';
    for (const r of [52, 96, 140]) {
      ctx.beginPath();
      ctx.ellipse(lm.x, lm.y + 26, r * 1.2, r * 0.74, 0, 0, 6.29);
      ctx.stroke();
    }
  }
  // Harbour pier and boats' mooring posts.
  ctx.fillStyle = '#a97c50';
  ctx.fillRect(560, 2190, 190, 34);
  ctx.fillStyle = '#8a6238';
  for (let x = 575; x < 745; x += 34) ctx.fillRect(x, 2182, 10, 52);
  // Ruin floor.
  ctx.fillStyle = 'rgba(200,205,205,0.8)';
  ctx.beginPath();
  ctx.ellipse(RUIN.x, RUIN.y + 20, 150, 92, 0, 0, 6.29);
  ctx.fill();
}

function paintBridges(ctx) {
  for (const b of BRIDGES) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    ctx.fillStyle = '#9a6b40';
    ctx.beginPath();
    ctx.roundRect(-128, -40, 256, 80, 12);
    ctx.fill();
    ctx.fillStyle = '#b98a58';
    for (let x = -118; x < 120; x += 26) ctx.fillRect(x, -36, 18, 72);
    ctx.fillStyle = '#7c5327';
    ctx.fillRect(-128, -46, 256, 12);
    ctx.fillRect(-128, 34, 256, 12);
    ctx.restore();
  }
}

function paintSpeckles(ctx, rng) {
  const tones = ['rgba(255,255,255,0.16)', 'rgba(40,90,40,0.18)', 'rgba(255,240,180,0.20)'];
  for (let i = 0; i < 5200; i++) {
    const x = rng() * WORLD_W;
    const y = rng() * WORLD_H;
    if (!pointInPolygon(x, y, ISLAND_COAST)) continue;
    ctx.fillStyle = tones[i % tones.length];
    ctx.fillRect(x, y, 5 + rng() * 8, 3 + rng() * 5);
  }
}

export function buildTerrainCanvas(seed) {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_W;
  canvas.height = WORLD_H;
  const ctx = canvas.getContext('2d');
  const rng = makeRng(seed ^ 0x5eed);
  paintSea(ctx, rng);
  paintIslandBase(ctx, rng);
  paintFields(ctx, rng);
  paintRiver(ctx);
  paintRoads(ctx);
  paintPlazasAndPiers(ctx);
  paintBridges(ctx);
  paintSpeckles(ctx, rng);
  return canvas;
}

// Animated sparkle strokes on the sea and river, drawn live over the terrain.
export function drawWaterSparkles(ctx, cam, time) {
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const gx = Math.floor(cam.x / 160) + (i % 10);
    const gy = Math.floor(cam.y / 160) + Math.floor(i / 10);
    const px = gx * 160 + ((i * 67) % 130);
    const py = gy * 160 + ((i * 41) % 130);
    if (pointInPolygon(px, py, ISLAND_COAST)) continue;
    const w = 22 + 14 * Math.sin(time * 1.7 + i);
    ctx.beginPath();
    ctx.moveTo(px - w / 2, py);
    ctx.quadraticCurveTo(px, py - 6, px + w / 2, py);
    ctx.stroke();
  }
}

// Soft drifting cloud shadows give the meadows slow-moving depth.
export function drawCloudShadows(ctx, cam, time) {
  ctx.fillStyle = 'rgba(30,60,80,0.10)';
  for (let i = 0; i < 7; i++) {
    const x = ((i * 733 + time * 26) % (WORLD_W + 700)) - 350;
    const y = 260 + ((i * 389) % 2000);
    if (x < cam.x - 500 || x > cam.x + 1800 || y < cam.y - 400 || y > cam.y + 1200) continue;
    ctx.beginPath();
    ctx.ellipse(x, y, 300, 120, 0.2, 0, 6.29);
    ctx.ellipse(x + 180, y + 40, 210, 90, 0.2, 0, 6.29);
    ctx.fill();
  }
}
