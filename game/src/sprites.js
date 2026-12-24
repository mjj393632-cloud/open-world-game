// Every living and built thing drawn as vector sprites: the courier, villagers,
// the brass scooter, houses, lighthouse, windmill, shrine, trees and sheep.
// Oblique 2.5D: facades face the camera, roofs and canopies sit above ground.
import { PALETTE } from './config.js';

const ROOFS = [PALETTE.roofRed, PALETTE.roofBlue, PALETTE.roofGold];
const WALLS = ['#fff1d6', '#ffe3c2', '#eaf3ff', '#ffe9e4'];

export function drawShadow(ctx, x, y, rx, ry, alpha = 0.22) {
  ctx.fillStyle = `rgba(25,45,40,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, 6.29);
  ctx.fill();
}

export function drawTree(ctx, tree, time) {
  const sway = Math.sin(time * 1.3 + tree.phase) * 2.4;
  drawShadow(ctx, tree.x + 10, tree.y + 4, 30 * tree.s, 10 * tree.s, 0.18);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(tree.x - 5 * tree.s, tree.y - 34 * tree.s, 10 * tree.s, 36 * tree.s);
  if (tree.pine) {
    const greens = ['#2e6b3e', '#35784a', '#408a55'];
    for (let i = 0; i < 3; i++) {
      const w = (58 - i * 13) * tree.s;
      const topY = tree.y - (52 + i * 34) * tree.s;
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.moveTo(tree.x - w / 2 + sway * (i + 1) * 0.4, topY + 44 * tree.s);
      ctx.lineTo(tree.x + sway * (i + 1) * 0.7, topY);
      ctx.lineTo(tree.x + w / 2 + sway * (i + 1) * 0.4, topY + 44 * tree.s);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    const greens = tree.hue > 0.82 ? ['#d98e4a', '#e8a856', '#f2c063'] : ['#3f9150', '#52ab5e', '#6cc46a'];
    const blobs = [[0, -78, 40], [-30, -58, 30], [30, -58, 31], [0, -48, 34]];
    blobs.forEach(([ox, oy, r], i) => {
      ctx.fillStyle = greens[Math.min(i, 2)];
      ctx.beginPath();
      ctx.arc(tree.x + ox * tree.s + sway, tree.y + oy * tree.s, r * tree.s, 0, 6.29);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.beginPath();
    ctx.arc(tree.x - 14 * tree.s + sway, tree.y - 92 * tree.s, 16 * tree.s, 0, 6.29);
    ctx.fill();
  }
}

export function drawRock(ctx, rock) {
  drawShadow(ctx, rock.x + 6, rock.y + 3, 22 * rock.s, 8 * rock.s, 0.16);
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.rot);
  ctx.fillStyle = '#98a2a8';
  ctx.beginPath();
  ctx.moveTo(-22 * rock.s, 0);
  ctx.lineTo(-10 * rock.s, -20 * rock.s);
  ctx.lineTo(12 * rock.s, -24 * rock.s);
  ctx.lineTo(24 * rock.s, -4 * rock.s);
  ctx.lineTo(14 * rock.s, 4 * rock.s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(-10 * rock.s, -20 * rock.s);
  ctx.lineTo(12 * rock.s, -24 * rock.s);
  ctx.lineTo(6 * rock.s, -8 * rock.s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawHouse(ctx, house, time) {
  const { x, y, w, h } = house;
  drawShadow(ctx, x + 14, y + 8, w * 0.62, 18, 0.2);
  const wallTop = y - h;
  ctx.fillStyle = WALLS[house.roof % WALLS.length];
  ctx.fillRect(x - w / 2, wallTop, w, h);
  ctx.strokeStyle = 'rgba(90,65,40,0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x - w / 2, wallTop, w, h);
  // Roof: two slabs meeting at a ridge.
  const roofH = h * 0.62;
  ctx.fillStyle = ROOFS[house.roof % ROOFS.length];
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 14, wallTop + 6);
  ctx.lineTo(x, wallTop - roofH);
  ctx.lineTo(x + w / 2 + 14, wallTop + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.moveTo(x, wallTop - roofH);
  ctx.lineTo(x + w / 2 + 14, wallTop + 6);
  ctx.lineTo(x, wallTop + 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    ctx.beginPath();
    ctx.moveTo(x - (w / 2 + 14) * (1 - t), wallTop + 6 - roofH * t);
    ctx.lineTo(x + (w / 2 + 14) * (1 - t), wallTop + 6 - roofH * t);
    ctx.stroke();
  }
  // Chimney with a lazy smoke curl.
  ctx.fillStyle = '#8d7d72';
  ctx.fillRect(x + w * 0.24, wallTop - roofH - 4, 16, 30);
  ctx.fillStyle = 'rgba(255,255,255,0.26)';
  for (let i = 0; i < 3; i++) {
    const rise = ((time * 14 + i * 22) % 66);
    ctx.beginPath();
    ctx.arc(x + w * 0.24 + 8 + Math.sin(time + i) * 5 + rise * 0.16, wallTop - roofH - 12 - rise, 5 + rise * 0.1, 0, 6.29);
    ctx.fill();
  }
  // Door and glowing windows.
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath();
  ctx.roundRect(x - 15, y - 46, 30, 46, [14, 14, 0, 0]);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(x + 8, y - 23, 3.4, 0, 6.29);
  ctx.fill();
  for (const ox of [-w * 0.32, w * 0.32]) {
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(x + ox - 13, wallTop + 20, 26, 26);
    ctx.strokeStyle = '#7a5a38';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + ox - 13, wallTop + 20, 26, 26);
    ctx.beginPath();
    ctx.moveTo(x + ox, wallTop + 20);
    ctx.lineTo(x + ox, wallTop + 46);
    ctx.stroke();
  }
  if (house.hall) {
    ctx.fillStyle = PALETTE.coral;
    ctx.beginPath();
    ctx.moveTo(x, wallTop - roofH - 34);
    ctx.lineTo(x + 34, wallTop - roofH - 24);
    ctx.lineTo(x, wallTop - roofH - 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6d4c2f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, wallTop - roofH);
    ctx.lineTo(x, wallTop - roofH - 36);
    ctx.stroke();
  }
}

export function drawLighthouse(ctx, x, y, time, lit) {
  drawShadow(ctx, x + 20, y + 10, 74, 20, 0.22);
  // Tapered striped tower.
  const bands = ['#ffffff', '#e4572e', '#ffffff', '#e4572e', '#ffffff'];
  const towerH = 236;
  for (let i = 0; i < bands.length; i++) {
    const y0 = y - (towerH / bands.length) * i;
    const y1 = y - (towerH / bands.length) * (i + 1);
    const w0 = 46 - i * 4;
    const w1 = 46 - (i + 1) * 4;
    ctx.fillStyle = bands[i];
    ctx.beginPath();
    ctx.moveTo(x - w0, y0);
    ctx.lineTo(x - w1, y1);
    ctx.lineTo(x + w1, y1);
    ctx.lineTo(x + w0, y0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(90,60,40,0.3)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 46, y);
  ctx.lineTo(x - 26, y - towerH);
  ctx.lineTo(x + 26, y - towerH);
  ctx.lineTo(x + 46, y);
  ctx.stroke();
  // Gallery, lamp room and cap.
  ctx.fillStyle = '#33424e';
  ctx.fillRect(x - 38, y - towerH - 12, 76, 14);
  const glow = lit ? 0.75 + Math.sin(time * 2.4) * 0.25 : 0.35;
  ctx.fillStyle = `rgba(255,214,110,${glow})`;
  ctx.fillRect(x - 24, y - towerH - 52, 48, 42);
  ctx.strokeStyle = '#33424e';
  ctx.lineWidth = 4;
  ctx.strokeRect(x - 24, y - towerH - 52, 48, 42);
  ctx.fillStyle = '#c6503c';
  ctx.beginPath();
  ctx.moveTo(x - 34, y - towerH - 52);
  ctx.lineTo(x, y - towerH - 92);
  ctx.lineTo(x + 34, y - towerH - 52);
  ctx.closePath();
  ctx.fill();
  // Rotating light beam.
  if (lit) {
    const beamAngle = time * 0.55;
    const grad = ctx.createRadialGradient(x, y - towerH - 31, 10, x, y - towerH - 31, 430);
    grad.addColorStop(0, 'rgba(255,230,150,0.5)');
    grad.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, y - towerH - 31);
    ctx.arc(x, y - towerH - 31, 430, beamAngle - 0.16, beamAngle + 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - towerH - 31, 64, 0, 6.29);
    ctx.fillStyle = 'rgba(255,224,140,0.45)';
    ctx.fill();
  }
  ctx.fillStyle = '#5b3a24';
  ctx.beginPath();
  ctx.roundRect(x - 13, y - 44, 26, 44, [12, 12, 0, 0]);
  ctx.fill();
}

export function drawWindmill(ctx, x, y, time, lit) {
  drawShadow(ctx, x + 22, y + 10, 82, 20, 0.22);
  ctx.fillStyle = '#f3e2c2';
  ctx.beginPath();
  ctx.moveTo(x - 52, y);
  ctx.lineTo(x - 34, y - 190);
  ctx.lineTo(x + 34, y - 190);
  ctx.lineTo(x + 52, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,90,50,0.4)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = 'rgba(190,150,95,0.5)';
  for (let i = 1; i < 5; i++) ctx.fillRect(x - 52 + i * 3, y - i * 38, 104 - i * 6, 5);
  ctx.fillStyle = '#a8642f';
  ctx.beginPath();
  ctx.moveTo(x - 44, y - 188);
  ctx.lineTo(x, y - 238);
  ctx.lineTo(x + 44, y - 188);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(x - 12, y - 128, 24, 26);
  ctx.strokeStyle = '#7a5a38';
  ctx.strokeRect(x - 12, y - 128, 24, 26);
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath();
  ctx.roundRect(x - 15, y - 52, 30, 52, [14, 14, 0, 0]);
  ctx.fill();
  // Four lattice sails turning slowly.
  const hubY = y - 196;
  ctx.save();
  ctx.translate(x, hubY);
  ctx.rotate(time * 0.42);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.strokeStyle = '#6d4c2f';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -118);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,248,230,0.92)';
    ctx.beginPath();
    ctx.moveTo(4, -34);
    ctx.lineTo(40, -48);
    ctx.lineTo(40, -116);
    ctx.lineTo(4, -108);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,110,60,0.6)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle = lit ? PALETTE.gold : '#8a6a3b';
  ctx.beginPath();
  ctx.arc(x, hubY, 13, 0, 6.29);
  ctx.fill();
}

export function drawShrine(ctx, x, y, time, lit) {
  drawShadow(ctx, x + 16, y + 10, 96, 22, 0.22);
  // Stone steps and pillars.
  ctx.fillStyle = '#aab3b8';
  ctx.fillRect(x - 92, y - 16, 184, 16);
  ctx.fillRect(x - 74, y - 32, 148, 16);
  for (const ox of [-62, 62]) {
    ctx.fillStyle = '#c3cbce';
    ctx.fillRect(x + ox - 13, y - 150, 26, 120);
    ctx.fillStyle = '#98a2a8';
    ctx.fillRect(x + ox - 19, y - 162, 38, 14);
    ctx.fillRect(x + ox - 19, y - 44, 38, 14);
  }
  // Curved teal roof.
  ctx.fillStyle = PALETTE.deepTeal;
  ctx.beginPath();
  ctx.moveTo(x - 108, y - 156);
  ctx.quadraticCurveTo(x, y - 226, x + 108, y - 156);
  ctx.quadraticCurveTo(x, y - 186, x - 108, y - 156);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath();
  ctx.moveTo(x - 108, y - 156);
  ctx.quadraticCurveTo(x, y - 226, x + 108, y - 156);
  ctx.lineTo(x + 88, y - 150);
  ctx.quadraticCurveTo(x, y - 204, x - 88, y - 150);
  ctx.closePath();
  ctx.fill();
  // The sky bell.
  const swing = lit ? Math.sin(time * 2.2) * 0.16 : Math.sin(time * 0.7) * 0.04;
  ctx.save();
  ctx.translate(x, y - 168);
  ctx.rotate(swing);
  ctx.strokeStyle = '#6d4c2f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 26);
  ctx.stroke();
  const bellGrad = ctx.createLinearGradient(-30, 26, 30, 96);
  bellGrad.addColorStop(0, '#ffe29a');
  bellGrad.addColorStop(0.5, '#e8a83e');
  bellGrad.addColorStop(1, '#b97a24');
  ctx.fillStyle = bellGrad;
  ctx.beginPath();
  ctx.moveTo(-16, 26);
  ctx.quadraticCurveTo(-34, 62, -38, 92);
  ctx.lineTo(38, 92);
  ctx.quadraticCurveTo(34, 62, 16, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a5a18';
  ctx.fillRect(-40, 90, 80, 9);
  ctx.restore();
  if (lit) {
    ctx.strokeStyle = 'rgba(255,214,110,0.65)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const r = 60 + ((time * 46 + i * 44) % 132);
      ctx.globalAlpha = 1 - r / 200;
      ctx.beginPath();
      ctx.arc(x, y - 96, r, 0, 6.29);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // Prayer flags strung from the pillars.
  const flagColours = ['#e4572e', '#e9c46a', '#2a9d8f', '#7b5ea7', '#e76f9a'];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const t = i / 5;
      const fx = x + side * (62 + t * 96);
      const fy = y - 150 + Math.sin(t * 3.1) * 14 + t * 34;
      ctx.fillStyle = flagColours[i];
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + side * 20, fy + 5);
      ctx.lineTo(fx, fy + 17);
      ctx.closePath();
      ctx.fill();
    }
  }
}

export function drawCamp(ctx, x, y, time, lit) {
  // Tents, log pile and a crackling fire.
  for (const [ox, colour] of [[-96, '#e07a3f'], [92, '#4d8f7b']]) {
    drawShadow(ctx, x + ox + 8, y + 8, 56, 14, 0.2);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x + ox - 54, y + 6);
    ctx.lineTo(x + ox, y - 76);
    ctx.lineTo(x + ox + 54, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.moveTo(x + ox, y - 76);
    ctx.lineTo(x + ox + 54, y + 6);
    ctx.lineTo(x + ox, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a2c20';
    ctx.beginPath();
    ctx.moveTo(x + ox - 17, y + 6);
    ctx.lineTo(x + ox, y - 38);
    ctx.lineTo(x + ox + 17, y + 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#8a6238';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(x - 30 + i * 20, y + 44, 15, 9, 0, 0, 6.29);
    ctx.fill();
  }
  const flicker = 1 + Math.sin(time * 11) * 0.14 + Math.sin(time * 23) * 0.08;
  const fireGrad = ctx.createRadialGradient(x, y + 18, 4, x, y + 18, 92 * flicker);
  fireGrad.addColorStop(0, lit ? 'rgba(255,190,90,0.75)' : 'rgba(255,170,80,0.45)');
  fireGrad.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = fireGrad;
  ctx.beginPath();
  ctx.arc(x, y + 18, 92 * flicker, 0, 6.29);
  ctx.fill();
  for (const [w, h, colour] of [[30, 52, '#e4572e'], [20, 40, '#f2a03d'], [11, 27, '#ffe29a']]) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y + 34);
    ctx.quadraticCurveTo(x - w / 2, y + 34 - h * 0.6, x + Math.sin(time * 9) * 4, y + 34 - h * flicker);
    ctx.quadraticCurveTo(x + w / 2, y + 34 - h * 0.6, x + w / 2, y + 34);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawMarketStall(ctx, stall, time) {
  const { x, y } = stall;
  drawShadow(ctx, x + 8, y + 8, 58, 14, 0.2);
  ctx.fillStyle = '#a97c50';
  ctx.fillRect(x - 48, y - 34, 96, 38);
  ctx.fillStyle = '#c99a63';
  ctx.fillRect(x - 48, y - 34, 96, 10);
  // Goods: fruit piles.
  const goods = ['#e4572e', '#e9c46a', '#7fb069', '#c94f7c'];
  goods.forEach((colour, i) => {
    ctx.fillStyle = colour;
    for (let j = 0; j < 4; j++) {
      ctx.beginPath();
      ctx.arc(x - 34 + i * 23 + (j % 2) * 9, y - 42 - Math.floor(j / 2) * 9, 7.5, 0, 6.29);
      ctx.fill();
    }
  });
  for (const ox of [-50, 50]) {
    ctx.strokeStyle = '#6d4c2f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + ox, y + 4);
    ctx.lineTo(x + ox, y - 92);
    ctx.stroke();
  }
  // Striped awning.
  const flap = Math.sin(time * 2.6 + x) * 3;
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#fff6e3' : stall.colour;
    ctx.beginPath();
    ctx.moveTo(x - 60 + i * 20, y - 92);
    ctx.lineTo(x - 40 + i * 20, y - 92);
    ctx.lineTo(x - 34 + i * 20, y - 62 + flap);
    ctx.lineTo(x - 54 + i * 20, y - 62 + flap);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawObservatoryRuin(ctx, x, y, time) {
  drawShadow(ctx, x + 14, y + 10, 92, 20, 0.2);
  for (const [ox, h] of [[-78, 120], [-26, 74], [30, 138], [80, 92]]) {
    ctx.fillStyle = '#c9cfd2';
    ctx.fillRect(x + ox - 15, y - h, 30, h);
    ctx.fillStyle = '#a7b0b5';
    ctx.fillRect(x + ox - 20, y - h - 12, 40, 13);
    ctx.strokeStyle = 'rgba(90,100,105,0.5)';
    ctx.lineWidth = 2.5;
    for (let yy = y - h + 26; yy < y - 8; yy += 28) {
      ctx.beginPath();
      ctx.moveTo(x + ox - 15, yy);
      ctx.lineTo(x + ox + 15, yy);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#8fa3ad';
  ctx.beginPath();
  ctx.arc(x + 6, y - 150, 52, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(x - 12, y - 172, 20, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  // A brass telescope tube poking from the dome.
  ctx.save();
  ctx.translate(x + 18, y - 168);
  ctx.rotate(-0.62 + Math.sin(time * 0.3) * 0.03);
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(0, -9, 92, 18);
  ctx.fillStyle = '#8a5a18';
  ctx.fillRect(78, -12, 18, 24);
  ctx.restore();
}

export function drawBeaconPost(ctx, x, y, time, lit) {
  drawShadow(ctx, x + 6, y + 4, 20, 7, 0.18);
  ctx.strokeStyle = '#6d4c2f';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 64);
  ctx.stroke();
  if (lit) {
    const grad = ctx.createRadialGradient(x, y - 76, 4, x, y - 76, 78);
    grad.addColorStop(0, 'rgba(255,220,130,0.85)');
    grad.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y - 76, 78 + Math.sin(time * 3) * 6, 0, 6.29);
    ctx.fill();
  }
  ctx.fillStyle = lit ? '#ffd66e' : '#cfd8dc';
  ctx.beginPath();
  ctx.arc(x, y - 76, 15, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = '#6d4c2f';
  ctx.lineWidth = 3.5;
  ctx.stroke();
}

export function drawBoat(ctx, x, y, time, colour) {
  const bob = Math.sin(time * 1.6 + x * 0.05) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(20,70,90,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 62, 12, 0, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-58, 0);
  ctx.lineTo(58, 0);
  ctx.lineTo(38, 24);
  ctx.lineTo(-38, 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff6e3';
  ctx.fillRect(-58, -8, 116, 9);
  ctx.strokeStyle = '#6d4c2f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(0, -86);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(4, -84);
  ctx.quadraticCurveTo(44, -52, 4, -14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(0, -86);
  ctx.lineTo(30, -78);
  ctx.lineTo(0, -70);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawSheep(ctx, sheep, time) {
  const hop = sheep.moving ? Math.abs(Math.sin(time * 7 + sheep.phase)) * 4 : 0;
  drawShadow(ctx, sheep.x + 5, sheep.y + 4, 26, 8, 0.16);
  ctx.fillStyle = '#5b4a3a';
  ctx.fillRect(sheep.x - 16, sheep.y - 12 - hop, 7, 14);
  ctx.fillRect(sheep.x + 10, sheep.y - 12 - hop, 7, 14);
  ctx.fillStyle = '#fdfaf2';
  for (const [ox, oy, r] of [[-16, -26, 17], [0, -33, 21], [17, -26, 17], [0, -20, 19]]) {
    ctx.beginPath();
    ctx.arc(sheep.x + ox, sheep.y + oy - hop, r, 0, 6.29);
    ctx.fill();
  }
  ctx.fillStyle = '#6b5744';
  ctx.beginPath();
  ctx.ellipse(sheep.x + sheep.face * 30, sheep.y - 28 - hop, 11, 9, 0, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#fdfaf2';
  ctx.beginPath();
  ctx.arc(sheep.x + sheep.face * 26, sheep.y - 38 - hop, 9, 0, 6.29);
  ctx.fill();
}

// The courier: teal cloak, coral scarf, straw hat, parcel pack. dir is radians.
export function drawCourier(ctx, p, time) {
  const speed = Math.hypot(p.vx, p.vy);
  const stride = p.walkPhase;
  const bob = speed > 12 ? Math.abs(Math.sin(stride)) * 4.5 : Math.sin(time * 2) * 1.2;
  const face = Math.cos(p.dir) >= 0 ? 1 : -1;
  drawShadow(ctx, p.x + 4, p.y + 5, 24, 9, 0.26);
  ctx.save();
  ctx.translate(p.x, p.y - bob);
  ctx.scale(face, 1);
  // Legs and boots.
  const legSwing = speed > 12 ? Math.sin(stride) * 13 : 0;
  ctx.strokeStyle = '#4a3b2c';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -22);
  ctx.lineTo(-4 + legSwing, -2);
  ctx.moveTo(7, -22);
  ctx.lineTo(7 - legSwing, -2);
  ctx.stroke();
  ctx.fillStyle = '#6d4c2f';
  ctx.beginPath();
  ctx.ellipse(-2 + legSwing, -1, 9, 5, 0, 0, 6.29);
  ctx.ellipse(9 - legSwing, -1, 9, 5, 0, 0, 6.29);
  ctx.fill();
  // Cloak body.
  const cloakGrad = ctx.createLinearGradient(0, -72, 0, -16);
  cloakGrad.addColorStop(0, '#1b9aaa');
  cloakGrad.addColorStop(1, '#0d6e7e');
  ctx.fillStyle = cloakGrad;
  ctx.beginPath();
  ctx.moveTo(-19, -18);
  ctx.quadraticCurveTo(-23, -58, -10, -70);
  ctx.lineTo(13, -70);
  ctx.quadraticCurveTo(23, -56, 19, -18);
  ctx.quadraticCurveTo(0, -10, -19, -18);
  ctx.closePath();
  ctx.fill();
  // Parcel pack on the back.
  ctx.fillStyle = '#c98d4e';
  ctx.beginPath();
  ctx.roundRect(-27, -64, 19, 30, 4);
  ctx.fill();
  ctx.strokeStyle = '#8a5a28';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-27, -49);
  ctx.lineTo(-8, -49);
  ctx.stroke();
  // Swinging arm.
  ctx.strokeStyle = '#0d6e7e';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(10, -60);
  ctx.lineTo(17 - legSwing * 0.7, -34);
  ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(17 - legSwing * 0.7, -31, 6, 0, 6.29);
  ctx.fill();
  // Scarf tails flying behind.
  ctx.fillStyle = PALETTE.coral;
  const flutter = Math.sin(time * 7) * 4 + speed * 0.03;
  ctx.beginPath();
  ctx.moveTo(-8, -66);
  ctx.quadraticCurveTo(-30 - flutter, -58, -38 - flutter, -42 + Math.sin(time * 9) * 4);
  ctx.quadraticCurveTo(-22, -48, -6, -54);
  ctx.closePath();
  ctx.fill();
  // Head, hair, straw hat.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(2, -82, 15, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#5b3a24';
  ctx.beginPath();
  ctx.arc(-4, -88, 12, Math.PI * 0.7, Math.PI * 1.75);
  ctx.fill();
  ctx.fillStyle = '#20303a';
  ctx.beginPath();
  ctx.arc(9, -82, 2.6, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = 'rgba(240,140,120,0.65)';
  ctx.beginPath();
  ctx.arc(11, -75, 4.4, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath();
  ctx.ellipse(1, -94, 27, 8, -0.08, 0, 6.29);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(1, -95, 15, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.coral;
  ctx.fillRect(-14, -99, 30, 6);
  ctx.restore();
}

// Villagers share the courier's rig with their own colours and hats.
export function drawVillager(ctx, npc, time) {
  const speed = npc.moving ? 60 : 0;
  const bob = npc.moving ? Math.abs(Math.sin(npc.phase)) * 3.6 : Math.sin(time * 2 + npc.phase) * 1.1;
  drawShadow(ctx, npc.x + 4, npc.y + 5, 22, 8, 0.24);
  ctx.save();
  ctx.translate(npc.x, npc.y - bob);
  ctx.scale(npc.face, 1);
  const legSwing = npc.moving ? Math.sin(npc.phase) * 10 : 0;
  ctx.strokeStyle = '#4a3b2c';
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -20);
  ctx.lineTo(-4 + legSwing, -2);
  ctx.moveTo(6, -20);
  ctx.lineTo(6 - legSwing, -2);
  ctx.stroke();
  ctx.fillStyle = npc.colour;
  ctx.beginPath();
  ctx.moveTo(-17, -16);
  ctx.quadraticCurveTo(-20, -54, -9, -66);
  ctx.lineTo(12, -66);
  ctx.quadraticCurveTo(20, -52, 17, -16);
  ctx.quadraticCurveTo(0, -9, -17, -16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-17, -30, 34, 7);
  ctx.strokeStyle = npc.colour;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(9, -56);
  ctx.lineTo(15 - legSwing * 0.6, -32);
  ctx.stroke();
  ctx.fillStyle = npc.skin;
  ctx.beginPath();
  ctx.arc(2, -78, 14, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#20303a';
  ctx.beginPath();
  ctx.arc(8, -78, 2.4, 0, 6.29);
  ctx.fill();
  if (npc.hat === 'cap') {
    ctx.fillStyle = npc.hatColour;
    ctx.beginPath();
    ctx.arc(1, -84, 15, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(6, -86, 18, 5);
  } else if (npc.hat === 'bun') {
    ctx.fillStyle = npc.hatColour;
    ctx.beginPath();
    ctx.arc(-2, -88, 13, Math.PI * 0.85, Math.PI * 2.05);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-11, -96, 7.5, 0, 6.29);
    ctx.fill();
  } else {
    ctx.fillStyle = npc.hatColour;
    ctx.beginPath();
    ctx.ellipse(1, -90, 24, 7, -0.06, 0, 6.29);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1, -91, 13, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  void speed;
}

// The brass scooter, drawn side-on and rotated to its heading; rider optional.
export function drawScooter(ctx, scooter, time, rider) {
  const speed = Math.hypot(scooter.vx, scooter.vy);
  const lean = Math.sin(scooter.dir) * 0.06;
  drawShadow(ctx, scooter.x + 6, scooter.y + 8, 52, 13, 0.26);
  ctx.save();
  ctx.translate(scooter.x, scooter.y);
  const flip = Math.cos(scooter.dir) >= 0 ? 1 : -1;
  ctx.scale(flip, 1);
  ctx.rotate(lean * flip);
  // Wheels with spinning spokes.
  for (const ox of [-38, 40]) {
    ctx.fillStyle = '#26313a';
    ctx.beginPath();
    ctx.arc(ox, -13, 16, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#d8dee2';
    ctx.beginPath();
    ctx.arc(ox, -13, 8, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = '#7d8a92';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const a = scooter.wheelSpin + (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(ox - Math.cos(a) * 8, -13 - Math.sin(a) * 8);
      ctx.lineTo(ox + Math.cos(a) * 8, -13 + Math.sin(a) * 8);
      ctx.stroke();
    }
  }
  // Curved body, floorboard, front shield.
  const bodyGrad = ctx.createLinearGradient(0, -70, 0, -10);
  bodyGrad.addColorStop(0, '#ffb35c');
  bodyGrad.addColorStop(1, '#e07a2e');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-52, -22);
  ctx.quadraticCurveTo(-56, -52, -30, -56);
  ctx.lineTo(-6, -54);
  ctx.quadraticCurveTo(6, -40, 18, -38);
  ctx.lineTo(34, -36);
  ctx.quadraticCurveTo(52, -34, 54, -20);
  ctx.quadraticCurveTo(40, -12, 24, -14);
  ctx.lineTo(-24, -14);
  ctx.quadraticCurveTo(-46, -14, -52, -22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,20,0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.ellipse(-34, -44, 17, 10, -0.2, 0, 6.29);
  ctx.fill();
  // Seat and rear parcel crate.
  ctx.fillStyle = '#5b3a24';
  ctx.beginPath();
  ctx.roundRect(-34, -66, 46, 13, 6);
  ctx.fill();
  ctx.fillStyle = '#c98d4e';
  ctx.beginPath();
  ctx.roundRect(-66, -72, 30, 30, 4);
  ctx.fill();
  ctx.strokeStyle = '#8a5a28';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-66, -57);
  ctx.lineTo(-36, -57);
  ctx.stroke();
  // Steering column, handlebar, headlamp.
  ctx.strokeStyle = '#8a97a0';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(38, -34);
  ctx.lineTo(50, -78);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(38, -82);
  ctx.lineTo(62, -80);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(56, -70, 10, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  if (speed > 60) {
    const beam = ctx.createLinearGradient(62, -70, 240, -52);
    beam.addColorStop(0, 'rgba(255,233,168,0.4)');
    beam.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(62, -76);
    ctx.lineTo(245, -88);
    ctx.lineTo(245, -22);
    ctx.lineTo(62, -62);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  if (rider) {
    const bob = Math.sin(time * 13) * Math.min(2.4, speed * 0.006);
    ctx.save();
    ctx.translate(scooter.x, scooter.y - 58 + bob);
    ctx.scale(flip, 1);
    ctx.strokeStyle = '#4a3b2c';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 6);
    ctx.lineTo(12, 22);
    ctx.lineTo(16, 40);
    ctx.stroke();
    const cloakGrad = ctx.createLinearGradient(0, -40, 0, 14);
    cloakGrad.addColorStop(0, '#1b9aaa');
    cloakGrad.addColorStop(1, '#0d6e7e');
    ctx.fillStyle = cloakGrad;
    ctx.beginPath();
    ctx.moveTo(-17, 12);
    ctx.quadraticCurveTo(-20, -26, -8, -38);
    ctx.lineTo(12, -38);
    ctx.quadraticCurveTo(20, -24, 15, 12);
    ctx.quadraticCurveTo(0, 18, -17, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0d6e7e';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(9, -28);
    ctx.lineTo(42, -18);
    ctx.stroke();
    ctx.fillStyle = '#f2c49b';
    ctx.beginPath();
    ctx.arc(44, -17, 6, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = PALETTE.coral;
    const flutter = 10 + speed * 0.09 + Math.sin(time * 9) * 5;
    ctx.beginPath();
    ctx.moveTo(-7, -34);
    ctx.quadraticCurveTo(-30 - flutter, -30, -44 - flutter, -16 + Math.sin(time * 11) * 5);
    ctx.quadraticCurveTo(-24, -18, -5, -22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2c49b';
    ctx.beginPath();
    ctx.arc(2, -50, 15, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#20303a';
    ctx.beginPath();
    ctx.arc(9, -50, 2.6, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#e9c46a';
    ctx.beginPath();
    ctx.ellipse(1, -62, 27, 8, -0.08, 0, 6.29);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1, -63, 15, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.coral;
    ctx.fillRect(-14, -67, 30, 6);
    ctx.restore();
  }
}

export function drawShard(ctx, x, y, time, phase) {
  const bob = Math.sin(time * 2.6 + phase) * 6;
  const glow = ctx.createRadialGradient(x, y - 26 + bob, 2, x, y - 26 + bob, 44);
  glow.addColorStop(0, 'rgba(150,230,255,0.8)');
  glow.addColorStop(1, 'rgba(150,230,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - 26 + bob, 44, 0, 6.29);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y - 26 + bob);
  ctx.rotate(Math.sin(time * 1.8 + phase) * 0.35);
  ctx.fillStyle = '#bdf3ff';
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(7, -7);
  ctx.lineTo(22, 0);
  ctx.lineTo(7, 7);
  ctx.lineTo(0, 22);
  ctx.lineTo(-7, 7);
  ctx.lineTo(-22, 0);
  ctx.lineTo(-7, -7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, 6.29);
  ctx.fill();
  ctx.restore();
}

export function drawMountainPeak(ctx, peak, time) {
  const { x, y, r } = peak;
  drawShadow(ctx, x + 30, y + 16, r * 0.72, r * 0.16, 0.16);
  const grad = ctx.createLinearGradient(x - r, y - r * 1.15, x + r, y);
  grad.addColorStop(0, '#b9c4c9');
  grad.addColorStop(0.55, '#8d9aa1');
  grad.addColorStop(1, '#6d7c84');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - r, y + 10);
  ctx.lineTo(x - r * 0.34, y - r * 0.62);
  ctx.lineTo(x, y - r * 1.18);
  ctx.lineTo(x + r * 0.4, y - r * 0.55);
  ctx.lineTo(x + r, y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(70,90,100,0.35)';
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.18);
  ctx.lineTo(x + r * 0.4, y - r * 0.55);
  ctx.lineTo(x + r, y + 10);
  ctx.lineTo(x + r * 0.18, y + 10);
  ctx.closePath();
  ctx.fill();
  // Snow cap.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.2, y - r * 0.9);
  ctx.lineTo(x, y - r * 1.18);
  ctx.lineTo(x + r * 0.21, y - r * 0.88);
  ctx.lineTo(x + r * 0.08, y - r * 0.8);
  ctx.lineTo(x - r * 0.02, y - r * 0.87);
  ctx.lineTo(x - r * 0.1, y - r * 0.79);
  ctx.closePath();
  ctx.fill();
  void time;
}
