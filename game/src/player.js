// The courier on foot and the brass scooter: acceleration with weight, stamina,
// battery, collision sliding along coasts, rivers, mountains and houses.
import {
  PLAYER_WALK_SPEED, PLAYER_SPRINT_SPEED, SCOOTER_TOP_SPEED, SCOOTER_ACCEL,
} from './config.js';
import { clamp, angleLerp } from './rng.js';
import { isWalkable, isOnRoad, isOnBridge } from './world-map.js';

export function makeCourier(x, y) {
  return {
    x, y, vx: 0, vy: 0, dir: -Math.PI / 2, walkPhase: 0,
    stamina: 100, riding: false, stepDistance: 0,
  };
}

export function makeScooter(x, y) {
  return { x, y, vx: 0, vy: 0, dir: -Math.PI / 2, wheelSpin: 0, battery: 100 };
}

// Try to move an entity; slide along whichever axis stays walkable.
function moveWithCollision(entity, dx, dy) {
  if (isWalkable(entity.x + dx, entity.y + dy)) {
    entity.x += dx;
    entity.y += dy;
    return true;
  }
  if (isWalkable(entity.x + dx, entity.y)) { entity.x += dx; return true; }
  if (isWalkable(entity.x, entity.y + dy)) { entity.y += dy; return true; }
  return false;
}

export function updateCourierOnFoot(player, move, sprintHeld, dt) {
  const wantsSprint = sprintHeld && player.stamina > 1 && (move.x || move.y);
  const topSpeed = wantsSprint ? PLAYER_SPRINT_SPEED : PLAYER_WALK_SPEED;
  if (wantsSprint) player.stamina = clamp(player.stamina - dt * 26, 0, 100);
  else player.stamina = clamp(player.stamina + dt * 17, 0, 100);

  const accel = 1500;
  player.vx += clamp(move.x * topSpeed - player.vx, -accel * dt, accel * dt);
  player.vy += clamp(move.y * topSpeed - player.vy, -accel * dt, accel * dt);
  if (!move.x && !move.y) {
    const damp = Math.max(0, 1 - dt * 9);
    player.vx *= damp;
    player.vy *= damp;
  }
  const beforeX = player.x, beforeY = player.y;
  moveWithCollision(player, player.vx * dt, player.vy * dt);
  const travelled = Math.hypot(player.x - beforeX, player.y - beforeY);
  player.stepDistance += travelled;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > 14) {
    player.dir = angleLerp(player.dir, Math.atan2(player.vy, player.vx), dt * 14);
    player.walkPhase += dt * (4.6 + speed * 0.028);
  }
  return { speed, travelled, sprinting: wantsSprint };
}

export function updateScooterRide(player, scooter, move, dt) {
  const onRoad = isOnRoad(scooter.x, scooter.y, 40) || isOnBridge(scooter.x, scooter.y);
  const batteryFactor = scooter.battery > 0.5 ? 1 : 0.42;
  const topSpeed = SCOOTER_TOP_SPEED * (onRoad ? 1 : 0.62) * batteryFactor;
  const targetVx = move.x * topSpeed;
  const targetVy = move.y * topSpeed;
  const accel = (move.x || move.y) ? SCOOTER_ACCEL : 520;
  scooter.vx += clamp(targetVx - scooter.vx, -accel * dt, accel * dt);
  scooter.vy += clamp(targetVy - scooter.vy, -accel * dt, accel * dt);
  const beforeX = scooter.x, beforeY = scooter.y;
  const moved = moveWithCollision(scooter, scooter.vx * dt, scooter.vy * dt);
  if (!moved) { scooter.vx *= 0.4; scooter.vy *= 0.4; }
  const speed = Math.hypot(scooter.vx, scooter.vy);
  if (speed > 16) {
    scooter.dir = angleLerp(scooter.dir, Math.atan2(scooter.vy, scooter.vx), dt * 5.2);
    scooter.wheelSpin += (speed * dt) / 16;
    scooter.battery = clamp(scooter.battery - dt * (1.1 + speed / SCOOTER_TOP_SPEED * 1.5), 0, 100);
  }
  player.x = scooter.x;
  player.y = scooter.y - 6;
  player.vx = scooter.vx;
  player.vy = scooter.vy;
  player.dir = scooter.dir;
  player.stamina = clamp(player.stamina + dt * 20, 0, 100);
  return { speed, travelled: Math.hypot(scooter.x - beforeX, scooter.y - beforeY), onRoad };
}

export function rechargeScooter(scooter, dt, nearLandmark) {
  if (nearLandmark) scooter.battery = clamp(scooter.battery + dt * 9, 0, 100);
}

// Dust, leaves, sparkles and celebration confetti in one small pool.
export class ParticlePool {
  constructor() {
    this.list = [];
  }

  spawn(x, y, opts = {}) {
    if (this.list.length > 420) return;
    this.list.push({
      x, y,
      vx: opts.vx ?? (Math.random() - 0.5) * 60,
      vy: opts.vy ?? -30 - Math.random() * 50,
      life: 0,
      ttl: opts.ttl ?? 0.9,
      size: opts.size ?? 5,
      colour: opts.colour ?? 'rgba(240,225,190,0.8)',
      gravity: opts.gravity ?? -14,
      shape: opts.shape ?? 'circle',
      rot: Math.random() * 6.28,
    });
  }

  burst(x, y, count, colours, speed = 190) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      this.spawn(x, y, {
        vx: Math.cos(a) * speed * (0.4 + Math.random() * 0.8),
        vy: Math.sin(a) * speed * (0.4 + Math.random() * 0.8) - 70,
        ttl: 0.9 + Math.random() * 0.8,
        size: 4 + Math.random() * 5,
        colour: colours[i % colours.length],
        gravity: 210,
        shape: 'rect',
      });
    }
  }

  update(dt) {
    for (const p of this.list) {
      p.life += dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += dt * 4;
    }
    this.list = this.list.filter((p) => p.life < p.ttl);
  }

  draw(ctx) {
    for (const p of this.list) {
      const alpha = 1 - p.life / p.ttl;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.colour;
      if (p.shape === 'rect') ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
      else { ctx.beginPath(); ctx.arc(0, 0, p.size * (0.6 + p.life), 0, 6.29); ctx.fill(); }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}
