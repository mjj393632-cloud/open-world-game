// Everything the courier reads: quest card, compass, minimap, full island map,
// discovery banners, title / pause / victory screens. Big, glanceable text.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PALETTE, FONT_DISPLAY, FONT_UI, CONTROLS_LINES } from './config.js';
import { clamp, formatDistance } from './rng.js';
import { ISLAND_COAST, RIVER, ROADS, LANDMARKS, RUIN, MOUNTAINS, FIELDS } from './world-map.js';

export function roundedPanel(ctx, x, y, w, h, radius, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

function drawIslandShape(ctx, project, discovered, route, player, objective, waypoint, opts = {}) {
  const { labels = false, big = false } = opts;
  // Sea backdrop is the caller's panel; here: island, river, roads.
  ctx.beginPath();
  ISLAND_COAST.forEach(([x, y], i) => {
    const p = project(x, y);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.fillStyle = '#79c25f';
  ctx.fill();
  ctx.strokeStyle = '#f2d492';
  ctx.lineWidth = big ? 7 : 4;
  ctx.stroke();

  if (big) {
    ctx.save();
    ctx.beginPath();
    ISLAND_COAST.forEach(([x, y], i) => {
      const p = project(x, y);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.clip();
    // Terrain the map shares with the world: amber fields, pine forest, peaks.
    for (const f of FIELDS) {
      const p = project(f.x, f.y);
      const q = project(f.x + f.w, f.y + f.h);
      ctx.fillStyle = f.colour;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.roundRect(p.x - (q.x - p.x) / 2, p.y - (q.y - p.y) / 2, q.x - p.x, q.y - p.y, 10);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = 'rgba(46,107,62,0.34)';
    for (const [fx, fy, fr] of [[2820, 760, 470], [760, 760, 360]]) {
      const p = project(fx, fy);
      const q = project(fx + fr, fy + fr * 0.8);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, q.x - p.x, q.y - p.y, 0.3, 0, 6.29);
      ctx.fill();
    }
    for (const peak of MOUNTAINS) {
      const p = project(peak.x, peak.y);
      const s = big ? 30 : 16;
      ctx.fillStyle = '#8d9aa1';
      ctx.beginPath();
      ctx.moveTo(p.x - s, p.y + s * 0.7);
      ctx.lineTo(p.x, p.y - s);
      ctx.lineTo(p.x + s, p.y + s * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(p.x - s * 0.34, p.y - s * 0.42);
      ctx.lineTo(p.x, p.y - s);
      ctx.lineTo(p.x + s * 0.34, p.y - s * 0.42);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.strokeStyle = '#35a6c4';
  ctx.lineWidth = big ? 9 : 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  RIVER.forEach(([x, y], i) => {
    const p = project(x, y);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,243,214,0.95)';
  ctx.lineWidth = big ? 5 : 3;
  for (const road of ROADS) {
    ctx.beginPath();
    road.pts.forEach(([x, y], i) => {
      const p = project(x, y);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  }

  // Route polyline in bold gold dashes.
  if (route && route.length > 1) {
    ctx.strokeStyle = '#ff8c1a';
    ctx.lineWidth = big ? 7 : 4.5;
    ctx.setLineDash(big ? [16, 11] : [9, 7]);
    ctx.beginPath();
    route.forEach(([x, y], i) => {
      const p = project(x, y);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Landmark pins: gold star for the objective, teal dot once discovered.
  for (const lm of LANDMARKS) {
    const p = project(lm.x, lm.y);
    const isObjective = objective && objective.id === lm.id;
    const known = discovered.has(lm.id);
    ctx.fillStyle = isObjective ? '#ffc94d' : known ? '#147d82' : 'rgba(90,110,115,0.75)';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, big ? 13 : 8, 0, 6.29);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isObjective ? '#7a4a00' : '#ffffff';
    ctx.font = `bold ${big ? 17 : 11}px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isObjective ? '★' : known ? '◆' : '?', p.x, p.y + 1);
    if (labels) {
      ctx.font = `bold ${big ? 24 : 15}px ${FONT_UI}`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(255,243,214,0.92)';
      const label = known || isObjective ? lm.name : 'Undiscovered';
      const labelOffsets = {
        lighthouse: [-6, -34], windmill: [38, 44], market: [6, -36],
        harbour: [10, -36], camp: [30, -36], shrine: [-16, -40],
      };
      const [lox, loy] = labelOffsets[lm.id] || [0, -32];
      ctx.strokeText(label, p.x + lox, p.y + loy);
      ctx.fillStyle = '#20303a';
      ctx.fillText(label, p.x + lox, p.y + loy);
    }
  }

  if (labels) {
    const rp = project(RUIN.x, RUIN.y);
    ctx.fillStyle = '#6d7c84';
    ctx.font = `bold ${big ? 20 : 13}px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255,243,214,0.9)';
    ctx.strokeText(RUIN.name, rp.x, rp.y - 18);
    ctx.fillText(RUIN.name, rp.x, rp.y - 18);
  }

  if (waypoint) {
    const p = project(waypoint.x, waypoint.y);
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y - (big ? 34 : 24));
    ctx.lineTo(p.x + (big ? 24 : 17), p.y - (big ? 26 : 18));
    ctx.lineTo(p.x, p.y - (big ? 17 : 12));
    ctx.closePath();
    ctx.fill();
  }

  // Player arrow.
  const pp = project(player.x, player.y);
  ctx.save();
  ctx.translate(pp.x, pp.y);
  ctx.rotate(player.dir);
  ctx.fillStyle = '#ff4757';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  const s = big ? 17 : 12;
  ctx.beginPath();
  ctx.moveTo(s, 0);
  ctx.lineTo(-s * 0.75, s * 0.62);
  ctx.lineTo(-s * 0.38, 0);
  ctx.lineTo(-s * 0.75, -s * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawMinimap(ctx, state) {
  const w = 252, h = 196, x = VIEW_W - w - 18, y = 18;
  roundedPanel(ctx, x - 6, y - 6, w + 12, h + 38, 16, 'rgba(18,64,84,0.88)', 'rgba(255,243,214,0.85)');
  const project = (wx, wy) => ({ x: x + (wx / WORLD_W) * w, y: y + (wy / WORLD_H) * h });
  drawIslandShape(ctx, project, state.quests.discovered, state.route, state.player, state.objective, state.waypoint);
  ctx.fillStyle = '#fff3d6';
  ctx.font = `bold 17px ${FONT_UI}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SALTWIND VALE', x + 2, y + h + 16);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffc94d';
  ctx.fillText('M — map', x + w - 2, y + h + 16);
}

export function drawQuestCard(ctx, state) {
  const quest = state.quests.current;
  const x = 18, y = 18, w = 392;
  const h = quest ? 142 : 104;
  roundedPanel(ctx, x, y, w, h, 16, 'rgba(255,243,214,0.94)', PALETTE.parchmentEdge);
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.roundRect(x, y, 12, h, [16, 0, 0, 16]);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#8a6a3b';
  ctx.font = `bold 16px ${FONT_UI}`;
  ctx.fillText(quest ? '✦ QUEST — THE COURIER OF SALTWIND' : '✦ QUEST COMPLETE', x + 26, y + 32);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 22px ${FONT_UI}`;
  const headline = quest ? quest.objective : 'Every beacon burns bright. Free roam!';
  wrapText(ctx, headline, x + 26, y + 64, w - 48, 27, 2);
  if (quest && state.objective) {
    const d = Math.hypot(state.objective.x - state.player.x, state.objective.y - state.player.y);
    const bearing = Math.atan2(state.objective.y - state.player.y, state.objective.x - state.player.x);
    ctx.save();
    ctx.translate(x + 40, y + h - 24);
    ctx.rotate(bearing);
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-8, 8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#5b4a2f';
    ctx.font = `bold 20px ${FONT_UI}`;
    ctx.fillText(`${formatDistance(d)} · gold route`, x + 64, y + h - 17);
  }
  // Progress pips under the card.
  const py = y + h + 12;
  roundedPanel(ctx, x, py, w, 40, 12, 'rgba(32,48,58,0.78)', 'rgba(255,243,214,0.5)');
  ctx.fillStyle = '#fff3d6';
  ctx.font = `bold 17px ${FONT_UI}`;
  ctx.fillText(state.quests.progressLine(), x + 16, py + 27);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      line = word;
      if (lines >= maxLines) return;
    } else line = trial;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

export function drawCompass(ctx, state) {
  const w = 396, x = VIEW_W / 2 - w / 2, y = 16, h = 42;
  roundedPanel(ctx, x, y, w, h, 21, 'rgba(32,48,58,0.72)', 'rgba(255,243,214,0.55)');
  const heading = state.player.dir;
  const points = [['E', 0], ['SE', Math.PI / 4], ['S', Math.PI / 2], ['SW', 3 * Math.PI / 4], ['W', Math.PI], ['NW', -3 * Math.PI / 4], ['N', -Math.PI / 2], ['NE', -Math.PI / 4]];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [label, angle] of points) {
    let rel = angle - heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > 1.15) continue;
    const px = VIEW_W / 2 + rel * (w / 2.3);
    ctx.fillStyle = label === 'N' ? '#ffc94d' : '#fff3d6';
    ctx.font = `bold ${label.length === 1 ? 22 : 17}px ${FONT_UI}`;
    ctx.fillText(label, px, y + h / 2 + 1);
  }
  if (state.objective) {
    const bearing = Math.atan2(state.objective.y - state.player.y, state.objective.x - state.player.x);
    let rel = bearing - heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const px = VIEW_W / 2 + clamp(rel, -1.12, 1.12) * (w / 2.3);
    ctx.fillStyle = '#ffc94d';
    ctx.font = 'bold 24px ' + FONT_UI;
    ctx.fillText('★', px, y + h / 2 + 1);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2 - 7, y + 2);
  ctx.lineTo(VIEW_W / 2 + 7, y + 2);
  ctx.lineTo(VIEW_W / 2, y + 13);
  ctx.closePath();
  ctx.fill();
}

export function drawStatusBars(ctx, state) {
  const x = 18, y = VIEW_H - 118, w = 322;
  roundedPanel(ctx, x, y, w, 100, 14, 'rgba(32,48,58,0.78)', 'rgba(255,243,214,0.5)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff3d6';
  ctx.font = `bold 17px ${FONT_UI}`;
  ctx.fillText(state.player.riding ? '🛵 Riding the brass scooter' : '🥾 On foot · E mounts scooter', x + 16, y + 28);
  const bar = (label, value, colour, by) => {
    ctx.fillStyle = '#fff3d6';
    ctx.font = `bold 15px ${FONT_UI}`;
    ctx.fillText(label, x + 16, by + 13);
    roundedPanel(ctx, x + 92, by, w - 112, 15, 7, 'rgba(255,255,255,0.22)', null);
    if (value > 1) roundedPanel(ctx, x + 92, by, (w - 112) * clamp(value / 100, 0, 1), 15, 7, colour, null);
  };
  bar('Stamina', state.player.stamina, '#7ed957', y + 40);
  bar('Battery', state.scooter.battery, '#ffc94d', y + 64);
  if (state.player.riding) {
    const kmh = Math.round((state.scooter.displaySpeed ?? Math.hypot(state.scooter.vx, state.scooter.vy)) * 0.11);
    ctx.fillStyle = '#ffc94d';
    ctx.font = `bold 30px ${FONT_UI}`;
    ctx.textAlign = 'right';
    ctx.fillText(`${kmh} km/h`, VIEW_W - 26, VIEW_H - 34);
  }
}

export function drawControlsHint(ctx) {
  const text = 'WASD move · Shift sprint · E interact · Click route pin · Wheel zoom';
  ctx.font = `bold 16px ${FONT_UI}`;
  const w = ctx.measureText(text).width + 32;
  roundedPanel(ctx, VIEW_W - w - 18, VIEW_H - 92, w, 34, 17, 'rgba(32,48,58,0.72)', 'rgba(255,243,214,0.4)');
  ctx.fillStyle = '#fff3d6';
  ctx.textAlign = 'right';
  ctx.fillText(text, VIEW_W - 34, VIEW_H - 70);
}

export function drawBanner(ctx, banner, time) {
  if (!banner || time > banner.until) return;
  const age = banner.until - time;
  const alpha = clamp(Math.min(age, banner.shownFor - age + 0.4), 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  const w = 580, x = VIEW_W / 2 - w / 2, y = 84;
  roundedPanel(ctx, x, y, w, 92, 18, 'rgba(255,243,214,0.96)', PALETTE.parchmentEdge);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8a6a3b';
  ctx.font = `bold 17px ${FONT_UI}`;
  ctx.fillText(banner.kicker, VIEW_W / 2, y + 32);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 36px ${FONT_DISPLAY}`;
  ctx.fillText(banner.title, VIEW_W / 2, y + 72);
  ctx.restore();
}

export function drawInteractPrompt(ctx, text) {
  if (!text) return;
  ctx.font = `bold 21px ${FONT_UI}`;
  const w = ctx.measureText(text).width + 56;
  const x = VIEW_W / 2 - w / 2, y = VIEW_H - 168;
  roundedPanel(ctx, x, y, w, 48, 24, 'rgba(32,48,58,0.88)', PALETTE.gold);
  ctx.fillStyle = '#ffc94d';
  ctx.textAlign = 'left';
  ctx.fillText('E', x + 20, y + 32);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, x + 46, y + 32);
}

export function drawSpeechBubble(ctx, sx, sy, name, text) {
  ctx.font = `bold 19px ${FONT_UI}`;
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (ctx.measureText(`${line} ${word}`).width > 300 && line) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width), ctx.measureText(name).width) + 36;
  const h = 40 + lines.length * 25;
  const x = clamp(sx - w / 2, 12, VIEW_W - w - 12);
  const y = clamp(sy - h - 96, 12, VIEW_H - h - 12);
  roundedPanel(ctx, x, y, w, h, 16, 'rgba(255,252,244,0.97)', PALETTE.parchmentEdge);
  ctx.fillStyle = 'rgba(255,252,244,0.97)';
  ctx.beginPath();
  ctx.moveTo(sx - 12, y + h - 2);
  ctx.lineTo(sx + 12, y + h - 2);
  ctx.lineTo(sx, y + h + 18);
  ctx.closePath();
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#c6503c';
  ctx.font = `bold 16px ${FONT_UI}`;
  ctx.fillText(name.toUpperCase(), x + 18, y + 26);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 19px ${FONT_UI}`;
  lines.forEach((l, i) => ctx.fillText(l, x + 18, y + 54 + i * 25));
}

export function drawFullMap(ctx, state) {
  ctx.fillStyle = 'rgba(14,44,62,0.93)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const mx = 70, my = 80, mw = VIEW_W - 140, mh = VIEW_H - 164;
  roundedPanel(ctx, mx - 18, my - 18, mw + 36, mh + 36, 22, '#f7e7c3', PALETTE.parchmentEdge);
  ctx.fillStyle = '#bfe6ef';
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 14);
  ctx.fill();
  const scale = Math.min(mw / WORLD_W, mh / WORLD_H);
  const ox = mx + (mw - WORLD_W * scale) / 2;
  const oy = my + (mh - WORLD_H * scale) / 2;
  const project = (wx, wy) => ({ x: ox + wx * scale, y: oy + wy * scale });
  drawIslandShape(ctx, project, state.quests.discovered, state.route, state.player, state.objective, state.waypoint, { labels: true, big: true });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.font = `bold 38px ${FONT_DISPLAY}`;
  ctx.fillText('Saltwind Vale', VIEW_W / 2, 44);
  ctx.font = `bold 20px ${FONT_UI}`;
  const quest = state.quests.current;
  ctx.fillText(
    quest ? `★ ${quest.objective}   ·   ${state.quests.progressLine()}   ·   M closes the map` : `${state.quests.progressLine()}   ·   M closes the map`,
    VIEW_W / 2, VIEW_H - 26,
  );
  // Compass rose.
  ctx.save();
  ctx.translate(VIEW_W - 118, 128);
  ctx.fillStyle = '#8a6a3b';
  ctx.font = `bold 24px ${FONT_UI}`;
  ctx.fillText('N', 0, -34);
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(9, 8);
  ctx.lineTo(0, 0);
  ctx.lineTo(-9, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawTitleScreen(ctx, time) {
  ctx.fillStyle = 'rgba(16,42,58,0.42)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 720, x = VIEW_W / 2 - w / 2, y = 92;
  roundedPanel(ctx, x, y, w, 500, 26, 'rgba(255,243,214,0.96)', PALETTE.parchmentEdge);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#c6503c';
  ctx.font = `bold 20px ${FONT_UI}`;
  ctx.fillText('✦ AN OPEN-WORLD COURIER ADVENTURE ✦', VIEW_W / 2, y + 56);
  ctx.fillStyle = PALETTE.deepTeal;
  ctx.font = `bold 84px ${FONT_DISPLAY}`;
  ctx.fillText('Saltwind Vale', VIEW_W / 2, y + 142);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `21px ${FONT_UI}`;
  ctx.fillText('Six beacons went dark in the storm. Walk, ride your brass scooter,', VIEW_W / 2, y + 186);
  ctx.fillText('cross bridges and pine forests, and relight the whole island.', VIEW_W / 2, y + 216);
  ctx.font = `bold 20px ${FONT_UI}`;
  CONTROLS_LINES.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 268 + i * 32));
  const pulse = 1 + Math.sin(time * 3.4) * 0.03;
  ctx.save();
  ctx.translate(VIEW_W / 2, y + 442);
  ctx.scale(pulse, pulse);
  roundedPanel(ctx, -170, -32, 340, 64, 32, PALETTE.coral, '#a83e26');
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 27px ${FONT_UI}`;
  ctx.fillText('▶  Start delivering', 0, 10);
  ctx.restore();
}

export function drawPauseScreen(ctx) {
  ctx.fillStyle = 'rgba(16,42,58,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.font = `bold 58px ${FONT_DISPLAY}`;
  ctx.fillText('Paused', VIEW_W / 2, VIEW_H / 2 - 30);
  ctx.font = `bold 22px ${FONT_UI}`;
  ctx.fillText('P resumes · R restarts the delivery · M opens the map', VIEW_W / 2, VIEW_H / 2 + 24);
}

export function drawVictoryScreen(ctx, state, elapsedSeconds) {
  ctx.fillStyle = 'rgba(16,42,58,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 760, x = VIEW_W / 2 - w / 2, y = 150;
  roundedPanel(ctx, x, y, w, 380, 26, 'rgba(255,243,214,0.97)', PALETTE.gold);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#c6503c';
  ctx.font = `bold 20px ${FONT_UI}`;
  ctx.fillText('✦ THE SKY BELL SINGS ✦', VIEW_W / 2, y + 58);
  ctx.fillStyle = PALETTE.deepTeal;
  ctx.font = `bold 62px ${FONT_DISPLAY}`;
  ctx.fillText('Every beacon burns!', VIEW_W / 2, y + 128);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 24px ${FONT_UI}`;
  const mins = Math.floor(elapsedSeconds / 60);
  const secs = Math.floor(elapsedSeconds % 60);
  ctx.fillText(`Delivery complete in ${mins}:${String(secs).padStart(2, '0')}`, VIEW_W / 2, y + 184);
  ctx.fillText(state.quests.progressLine(), VIEW_W / 2, y + 228);
  ctx.font = `21px ${FONT_UI}`;
  ctx.fillText('The vale is yours — keep exploring for star shards,', VIEW_W / 2, y + 278);
  ctx.fillText('or press R to run the delivery again.', VIEW_W / 2, y + 308);
  roundedPanel(ctx, VIEW_W / 2 - 170, y + 326, 340, 0, 0, 'transparent', null);
}
