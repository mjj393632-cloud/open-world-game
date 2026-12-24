// Saltwind Vale — an open-world courier adventure. Cross the island on foot or
// by brass scooter, deliver six parcels, relight the beacons, ring the sky bell.
// This module owns game state, the frame loop, camera and scene composition;
// every system it calls lives in its own clearly-named file.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, DAY_LENGTH_SECONDS, INTERACT_RADIUS, DISCOVER_RADIUS } from './config.js';
import { clamp, lerp, dist, makeRng, pointInPolygon } from './rng.js';
import { LANDMARKS, BUILDINGS, MARKET_STALLS, MOUNTAINS, RUIN, ISLAND_COAST, scatterWorld, findRoute, isWalkable } from './world-map.js';
import { buildTerrainCanvas, drawWaterSparkles, drawCloudShadows } from './terrain-render.js';
import {
  drawTree, drawRock, drawHouse, drawLighthouse, drawWindmill, drawShrine, drawCamp,
  drawMarketStall, drawObservatoryRuin, drawBeaconPost, drawBoat, drawSheep,
  drawCourier, drawVillager, drawScooter, drawShard, drawMountainPeak,
} from './sprites.js';
import { makeCourier, makeScooter, updateCourierOnFoot, updateScooterRide, rechargeScooter, ParticlePool } from './player.js';
import { QuestState } from './quests.js';
import { Villagers, SheepFlock } from './npcs.js';
import { InputState } from './input.js';
import { ValeAudio } from './audio.js';
import {
  drawMinimap, drawQuestCard, drawCompass, drawStatusBars, drawControlsHint,
  drawBanner, drawInteractPrompt, drawSpeechBubble, drawFullMap,
  drawTitleScreen, drawPauseScreen, drawVictoryScreen,
} from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261224) >>> 0;
const shotName = params.get('shot') || '';

const terrain = buildTerrainCanvas(seed);
const scatter = scatterWorld(seed);
const input = new InputState(canvas, VIEW_W, VIEW_H);
const audio = new ValeAudio();

const state = {
  mode: 'title', // title | playing | paused | victory
  mapOpen: false,
  time: 0,
  timeOfDay: 0.36,
  elapsed: 0,
  player: makeCourier(660, 2110),
  scooter: makeScooter(735, 2145),
  quests: new QuestState(),
  villagers: new Villagers(seed),
  sheep: new SheepFlock(seed),
  particles: new ParticlePool(),
  camera: { x: 660, y: 2110, zoom: 1 },
  route: [],
  routeTimer: 0,
  waypoint: null,
  objective: null,
  banner: null,
  prompt: '',
  rng: makeRng(seed ^ 0xbeef),
  lastStepMark: 0,
  victoryDismissed: false,
  muted: false,
};

const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

function showBanner(kicker, title, seconds = 4.4) {
  state.banner = { kicker, title, until: state.time + seconds, shownFor: seconds };
}

function refreshObjective() {
  const quest = state.quests.current;
  if (!quest) { state.objective = null; return; }
  if (quest.giver) {
    const npc = state.villagers.byId(quest.giver);
    state.objective = { x: npc.x, y: npc.y, name: npc.name, id: quest.targetId };
  } else {
    const lm = landmarkById(quest.targetId);
    state.objective = { x: lm.x, y: lm.y, name: lm.name, id: quest.targetId };
  }
}

function refreshRoute() {
  const target = state.waypoint || state.objective;
  state.route = target ? findRoute(state.player.x, state.player.y, target.x, target.y) : [];
}

// What pressing E would do right now, in priority order.
function currentInteraction() {
  const p = state.player;
  if (p.riding) return { kind: 'dismount', label: 'Hop off the scooter' };
  const quest = state.quests.current;
  if (quest) {
    const lm = landmarkById(quest.targetId);
    const giver = quest.giver ? state.villagers.byId(quest.giver) : null;
    const nearGiver = giver && dist(p.x, p.y, giver.x, giver.y) < INTERACT_RADIUS + 26;
    const nearShrine = !giver && dist(p.x, p.y, lm.x, lm.y + 30) < INTERACT_RADIUS + 40;
    if (nearGiver || nearShrine) {
      return { kind: 'quest', label: quest.id === 'shrine' ? 'Ring the sky bell' : `Deliver to ${giver.name.split(' ')[0]}` };
    }
  }
  if (dist(p.x, p.y, state.scooter.x, state.scooter.y) < INTERACT_RADIUS) {
    return { kind: 'mount', label: 'Ride the brass scooter' };
  }
  const npc = state.villagers.nearest(p.x, p.y, INTERACT_RADIUS);
  if (npc) return { kind: 'talk', label: `Talk to ${npc.name.split(' ')[0]}`, npc };
  return null;
}

function completeQuestStep() {
  const quest = state.quests.current;
  const giver = quest && quest.giver ? state.villagers.byId(quest.giver) : null;
  const done = state.quests.tryAdvance(quest.targetId);
  if (!done) return;
  const lm = landmarkById(done.targetId);
  if (giver && done.speech) state.villagers.speak(giver, done.speech, state.time, 5.2);
  showBanner('✦ QUEST COMPLETE ✦', done.doneText.replace(/!$/, ''), 4.6);
  state.particles.burst(lm.x, lm.y - 90, 46, ['#ffc94d', '#ff7a59', '#7ed957', '#6fd3e7', '#ffffff']);
  if (done.id === 'shrine') {
    audio.skyBell();
    state.mode = 'victory';
    state.victoryDismissed = false;
  } else {
    audio.chime();
  }
  refreshObjective();
  refreshRoute();
}

function handleInteract() {
  const action = currentInteraction();
  if (!action) return;
  audio.ensureStarted();
  if (action.kind === 'dismount') {
    state.player.riding = false;
    state.player.x = state.scooter.x + 46;
    state.player.y = state.scooter.y + 18;
    if (!isWalkable(state.player.x, state.player.y)) {
      state.player.x = state.scooter.x - 46;
    }
    state.scooter.vx = 0;
    state.scooter.vy = 0;
  } else if (action.kind === 'mount') {
    state.player.riding = true;
    audio.chime();
  } else if (action.kind === 'quest') {
    completeQuestStep();
  } else if (action.kind === 'talk') {
    state.villagers.speak(action.npc, state.villagers.nextLine(action.npc), state.time);
    audio.talkBlip();
  }
}

function resetGame() {
  state.player = makeCourier(660, 2110);
  state.scooter = makeScooter(735, 2145);
  state.quests = new QuestState();
  state.villagers = new Villagers(seed);
  state.sheep = new SheepFlock(seed);
  state.particles = new ParticlePool();
  state.waypoint = null;
  state.elapsed = 0;
  state.timeOfDay = 0.36;
  state.mode = 'playing';
  state.mapOpen = false;
  state.victoryDismissed = false;
  refreshObjective();
  refreshRoute();
  showBanner('✦ NEW DELIVERY ✦', 'Talk to Mara at the harbour');
}

// Deterministic staging for screenshots: real game state, posed for the camera.
function stageShot(name) {
  state.mode = 'playing';
  if (name === 'cover') {
    state.quests.step = 1;
    state.quests.discovered = new Set(['harbour', 'lighthouse']);
    state.quests.shardsFound = 3;
    state.quests.shards.forEach((s, i) => { s.taken = i < 3; });
    state.player.x = 664; state.player.y = 1632;
    state.player.dir = Math.atan2(1360 - 1632, 420 - 664);
    state.scooter.x = 772; state.scooter.y = 1672;
    state.scooter.dir = state.player.dir;
    state.timeOfDay = 0.6;
    state.camera.zoom = 0.82;
    state.stagedCamera = { x: 630, y: 1410 };
  } else if (name === 'map') {
    state.quests.step = 4;
    state.quests.litBeacons = new Set(['lighthouse', 'windmill', 'market']);
    state.quests.discovered = new Set(['harbour', 'lighthouse', 'windmill', 'market']);
    state.quests.shardsFound = 7;
    state.player.x = 1880; state.player.y = 1406;
    state.player.riding = true;
    state.player.dir = -0.5;
    state.scooter.x = 1880; state.scooter.y = 1412;
    state.scooter.dir = -0.5;
    state.mapOpen = true;
    state.timeOfDay = 0.42;
  } else if (name === 'vehicle') {
    state.quests.step = 4;
    state.quests.litBeacons = new Set(['lighthouse', 'windmill', 'market']);
    state.quests.discovered = new Set(['harbour', 'lighthouse', 'windmill', 'market']);
    state.quests.shardsFound = 7;
    state.player.riding = true;
    state.scooter.x = 2330; state.scooter.y = 1252;
    state.scooter.vx = 390; state.scooter.vy = -120;
    state.scooter.dir = Math.atan2(-120, 390);
    state.player.x = 2330; state.player.y = 1246;
    state.player.dir = state.scooter.dir;
    state.timeOfDay = 0.42;
    state.scooter.displaySpeed = 408;
    state.holdVehiclePose = true;
  } else if (name === 'quest') {
    state.quests.step = 4;
    state.quests.litBeacons = new Set(['lighthouse', 'windmill', 'market']);
    state.quests.discovered = new Set(['harbour', 'lighthouse', 'windmill', 'market']);
    state.quests.shardsFound = 6;
    state.player.x = 1822; state.player.y = 1452;
    state.player.dir = Math.atan2(1414 - 1452, 1880 - 1822);
    state.scooter.x = 1728; state.scooter.y = 1496;
    state.scooter.dir = -0.4;
    state.timeOfDay = 0.52;
    state.stagedCamera = { x: 1880, y: 1336 };
    const mayor = state.villagers.byId('mayor');
    mayor.x = 1942; mayor.y = 1478; mayor.face = -1;
    state.villagers.speak(mayor, 'The harbour letter at last! Ring the market bell, everyone!', 0, 9999);
    showBanner('✦ QUEST COMPLETE ✦', 'Ternmarket\'s market bell rings out', 999);
    state.particles.burst(1880, 1250, 40, ['#ffc94d', '#ff7a59', '#7ed957', '#6fd3e7']);
  }
  refreshObjective();
  refreshRoute();
  snapCamera();
  if (state.stagedCamera) {
    state.camera.x = state.stagedCamera.x;
    state.camera.y = state.stagedCamera.y;
  }
}

function snapCamera() {
  state.camera.x = state.player.x;
  state.camera.y = state.player.y - 40;
}

function update(dt) {
  state.time += dt;
  if (input.anyInput) audio.ensureStarted();

  if (state.mode === 'title') {
    state.timeOfDay = 0.62 + Math.sin(state.time * 0.05) * 0.04;
    // Slow pan across the harbour behind the title card.
    state.camera.x = 760 + Math.sin(state.time * 0.07) * 160;
    state.camera.y = 1760 + Math.cos(state.time * 0.05) * 90;
    state.camera.zoom = 0.82;
    if (input.wasPressed('enter') || input.wasPressed(' ')) startPlaying();
    for (const click of input.takeClicks()) {
      if (click.button === 0) startPlaying();
    }
    state.villagers.update(dt, state.player, state.time, state.rng);
    state.particles.update(dt);
    return;
  }

  if (input.wasPressed('m') || input.wasPressed('tab')) state.mapOpen = !state.mapOpen;
  if (input.wasPressed('n')) state.muted = audio.toggleMute();
  if (input.wasPressed('r')) { resetGame(); return; }
  if (state.mode === 'victory') {
    if (input.wasPressed('enter') || input.wasPressed(' ') || input.takeClicks().length) {
      state.mode = 'playing';
      state.victoryDismissed = true;
    }
    state.particles.update(dt);
    return;
  }
  if (input.wasPressed('p') || input.wasPressed('escape')) {
    state.mode = state.mode === 'paused' ? 'playing' : 'paused';
  }
  if (state.mode === 'paused' || state.mapOpen) {
    input.takeClicks();
    return;
  }

  state.elapsed += dt;
  state.timeOfDay = (state.timeOfDay + dt / DAY_LENGTH_SECONDS) % 1;

  const move = input.moveVector();
  let motion;
  if (state.holdVehiclePose) {
    // Screenshot staging: hold the bridge pose, wheels spinning, dust trailing.
    state.scooter.wheelSpin += dt * 24;
    motion = { speed: state.scooter.displaySpeed, travelled: 0, onRoad: true };
    if (state.rng() < dt * 40) {
      state.particles.spawn(state.scooter.x - 52, state.scooter.y + 2, {
        vx: -150 - state.rng() * 90, vy: -18 - state.rng() * 36,
        ttl: 0.9, size: 6 + state.rng() * 4, colour: 'rgba(242,225,190,0.75)',
      });
    }
  } else if (state.player.riding) {
    motion = updateScooterRide(state.player, state.scooter, move, dt);
    if (motion.speed > 90 && state.rng() < dt * 26) {
      state.particles.spawn(
        state.scooter.x - Math.cos(state.scooter.dir) * 46,
        state.scooter.y - 4,
        { vx: -state.scooter.vx * 0.22, vy: -26 - state.rng() * 30, ttl: 0.8, size: 6, colour: motion.onRoad ? 'rgba(242,225,190,0.7)' : 'rgba(150,200,120,0.7)' },
      );
    }
  } else {
    motion = updateCourierOnFoot(state.player, move, input.sprinting, dt);
    if (state.player.stepDistance - state.lastStepMark > 92) {
      state.lastStepMark = state.player.stepDistance;
      audio.footstep(motion.sprinting);
      state.particles.spawn(state.player.x, state.player.y + 2, { vx: 0, vy: -12, ttl: 0.5, size: 4, colour: 'rgba(240,225,190,0.55)' });
    }
  }
  audio.setEngine(clamp(motion.speed / 452, 0, 1), state.player.riding);
  const isDay = state.timeOfDay > 0.24 && state.timeOfDay < 0.78;
  audio.updateAmbient(dt, isDay);

  if (input.wasPressed('e') || input.wasPressed('f')) handleInteract();
  state.prompt = (currentInteraction() || {}).label || '';

  // Mouse: wheel zoom, click sets a route pin, right-click clears it.
  if (input.wheelDelta) {
    state.camera.zoom = clamp(state.camera.zoom - input.wheelDelta * 0.09, 0.68, 1.35);
  }
  for (const click of input.takeClicks()) {
    if (click.button === 2) {
      state.waypoint = null;
      refreshRoute();
    } else if (click.button === 0) {
      const world = screenToWorld(click.x, click.y);
      if (pointInPolygon(world.x, world.y, ISLAND_COAST) && isWalkable(world.x, world.y)) {
        state.waypoint = world;
        refreshRoute();
        state.particles.burst(world.x, world.y - 10, 12, ['#ff7a59', '#ffc94d', '#ffffff'], 110);
      }
    }
  }
  if (state.waypoint && dist(state.player.x, state.player.y, state.waypoint.x, state.waypoint.y) < 56) {
    state.waypoint = null;
    refreshRoute();
    audio.chime();
  }

  // Discovery, shards, battery recharge near landmarks.
  let nearLandmark = false;
  for (const lm of LANDMARKS) {
    const d = dist(state.player.x, state.player.y, lm.x, lm.y);
    if (d < 300) nearLandmark = true;
    if (d < DISCOVER_RADIUS) {
      const found = state.quests.discover(lm.id);
      if (found) {
        showBanner('✦ DISCOVERED ✦', found.name);
        audio.discovery();
      }
    }
  }
  if (!state.player.riding) rechargeScooter(state.scooter, dt, nearLandmark);
  const shard = state.quests.collectShardAt(state.player.x, state.player.y);
  if (shard) {
    audio.shardSparkle();
    state.particles.burst(shard.x, shard.y - 26, 20, ['#bdf3ff', '#ffffff', '#ffc94d'], 150);
    showBanner('✦ STAR SHARD ✦', `${state.quests.shardsFound} of ${state.quests.shards.length} found`, 2.6);
  }

  state.villagers.update(dt, state.player, state.time, state.rng);
  state.sheep.update(dt, state.player, state.rng);
  state.particles.update(dt);

  // Camera: smooth follow with velocity and mouse look-ahead.
  if (shotName) {
    state.routeTimer -= dt;
    if (state.routeTimer <= 0) { state.routeTimer = 0.6; refreshObjective(); refreshRoute(); }
    return;
  }
  const lookX = state.player.vx * 0.34 + (input.mouseX - VIEW_W / 2) * 0.1;
  const lookY = state.player.vy * 0.3 + (input.mouseY - VIEW_H / 2) * 0.08;
  const targetX = state.player.x + lookX;
  const targetY = state.player.y - 46 + lookY;
  const ease = 1 - Math.pow(0.0018, dt);
  state.camera.x = lerp(state.camera.x, targetX, ease);
  state.camera.y = lerp(state.camera.y, targetY, ease);
  const halfW = VIEW_W / 2 / state.camera.zoom;
  const halfH = VIEW_H / 2 / state.camera.zoom;
  state.camera.x = clamp(state.camera.x, halfW - 260, WORLD_W - halfW + 260);
  state.camera.y = clamp(state.camera.y, halfH - 220, WORLD_H - halfH + 220);

  state.routeTimer -= dt;
  if (state.routeTimer <= 0) {
    state.routeTimer = 0.6;
    refreshObjective();
    refreshRoute();
  }
}

function startPlaying() {
  audio.ensureStarted();
  state.mode = 'playing';
  state.camera.zoom = 1;
  snapCamera();
  refreshObjective();
  refreshRoute();
  showBanner('✦ SALTWIND VALE ✦', 'Talk to Mara at the harbour');
}

function screenToWorld(sx, sy) {
  return {
    x: state.camera.x + (sx - VIEW_W / 2) / state.camera.zoom,
    y: state.camera.y + (sy - VIEW_H / 2) / state.camera.zoom,
  };
}

function drawRouteInWorld() {
  if (state.route.length < 2) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [width, colour, dash] of [[11, 'rgba(255,252,240,0.75)', [4, 30]], [7, '#ff8c1a', [4, 30]]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.lineDashOffset = -state.time * 46;
    ctx.beginPath();
    state.route.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
}

function drawObjectiveMarker() {
  if (!state.objective || state.mode === 'title') return;
  const { x, y } = state.objective;
  const grad = ctx.createLinearGradient(x, y - 330, x, y);
  grad.addColorStop(0, 'rgba(255,201,77,0)');
  grad.addColorStop(1, 'rgba(255,201,77,0.4)');
  ctx.fillStyle = grad;
  ctx.fillRect(x - 17, y - 330, 34, 330);
  const bob = Math.sin(state.time * 3.2) * 9;
  ctx.save();
  ctx.translate(x, y - 150 + bob);
  ctx.fillStyle = '#ffc94d';
  ctx.strokeStyle = '#8a5a00';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 15 : 34;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,201,77,0.85)';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 46 + Math.sin(state.time * 3.2) * 7, 15, 0, 0, 6.29);
  ctx.fill();
}

function drawBirds() {
  ctx.strokeStyle = 'rgba(40,60,75,0.75)';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  for (let flock = 0; flock < 3; flock++) {
    const fx = ((state.time * (36 + flock * 9) + flock * 1400) % (WORLD_W + 600)) - 300;
    const fy = 420 + flock * 560 + Math.sin(state.time * 0.7 + flock) * 60;
    for (let i = 0; i < 5; i++) {
      const bx = fx + (i % 3) * 52 - Math.floor(i / 3) * 30;
      const by = fy + Math.floor(i / 3) * 34 + (i % 2) * 12;
      const flap = Math.sin(state.time * 9 + i * 1.4) * 8;
      ctx.beginPath();
      ctx.moveTo(bx - 17, by - flap);
      ctx.quadraticCurveTo(bx - 6, by + 4, bx, by);
      ctx.quadraticCurveTo(bx + 6, by + 4, bx + 17, by - flap);
      ctx.stroke();
    }
  }
}

function dayTint() {
  const t = state.timeOfDay;
  // 0.25 sunrise, 0.5 noon, 0.75 sunset, 0/1 midnight.
  const sun = Math.sin(((t - 0.25) / 0.5) * Math.PI); // 1 at noon, -1 at midnight
  const darkness = clamp((0.16 - sun) * 0.52, 0, 0.5);
  const warmth = clamp(1 - Math.abs(sun) * 2.4, 0, 1) * (t > 0.2 && t < 0.85 ? 1 : 0);
  return { darkness, warmth };
}

function render() {
  const cam = state.camera;
  const halfW = VIEW_W / 2 / cam.zoom;
  const halfH = VIEW_H / 2 / cam.zoom;
  const view = { x: cam.x - halfW, y: cam.y - halfH, w: halfW * 2, h: halfH * 2 };
  const inView = (x, y, pad = 260) => x > view.x - pad && x < view.x + view.w + pad && y > view.y - pad && y < view.y + view.h + pad;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#1d7fa3';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.setTransform(cam.zoom, 0, 0, cam.zoom, VIEW_W / 2 - cam.x * cam.zoom, VIEW_H / 2 - cam.y * cam.zoom);

  ctx.drawImage(terrain, 0, 0);
  drawWaterSparkles(ctx, view, state.time);
  drawCloudShadows(ctx, view, state.time);
  if (state.mode !== 'title') drawRouteInWorld();

  // Flowers and shards sit flat on the ground.
  const flowerColours = ['#ff8fab', '#ffd166', '#ffffff', '#c77dff'];
  for (const f of scatter.flowers) {
    if (!inView(f.x, f.y, 40)) continue;
    ctx.fillStyle = flowerColours[f.c];
    ctx.beginPath();
    ctx.arc(f.x, f.y, 4.6 * f.s, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(f.x, f.y, 1.9 * f.s, 0, 6.29);
    ctx.fill();
  }
  for (const shard of state.quests.shards) {
    if (!shard.taken && inView(shard.x, shard.y)) drawShard(ctx, shard.x, shard.y, state.time, shard.phase);
  }

  // Y-sorted entities so the courier walks behind roofs and in front of doors.
  const entities = [];
  for (const peak of MOUNTAINS) entities.push({ y: peak.y + 12, draw: () => drawMountainPeak(ctx, peak, state.time) });
  for (const tree of scatter.trees) if (inView(tree.x, tree.y)) entities.push({ y: tree.y, draw: () => drawTree(ctx, tree, state.time) });
  for (const rock of scatter.rocks) if (inView(rock.x, rock.y)) entities.push({ y: rock.y, draw: () => drawRock(ctx, rock) });
  for (const house of BUILDINGS) if (inView(house.x, house.y)) entities.push({ y: house.y, draw: () => drawHouse(ctx, house, state.time) });
  for (const stall of MARKET_STALLS) entities.push({ y: stall.y + 6, draw: () => drawMarketStall(ctx, stall, state.time) });
  const lit = state.quests.litBeacons;
  const lh = landmarkById('lighthouse');
  const wm = landmarkById('windmill');
  const camp = landmarkById('camp');
  const shrine = landmarkById('shrine');
  entities.push({ y: lh.y, draw: () => drawLighthouse(ctx, lh.x, lh.y, state.time, lit.has('lighthouse')) });
  entities.push({ y: wm.y, draw: () => drawWindmill(ctx, wm.x, wm.y, state.time, lit.has('windmill')) });
  entities.push({ y: camp.y + 30, draw: () => drawCamp(ctx, camp.x, camp.y, state.time, lit.has('camp')) });
  entities.push({ y: shrine.y + 20, draw: () => drawShrine(ctx, shrine.x, shrine.y, state.time, lit.has('shrine')) });
  entities.push({ y: RUIN.y + 24, draw: () => drawObservatoryRuin(ctx, RUIN.x, RUIN.y, state.time) });
  for (const lm of LANDMARKS) {
    entities.push({ y: lm.y + 96, draw: () => drawBeaconPost(ctx, lm.x + 118, lm.y + 96, state.time, lit.has(lm.id)) });
  }
  entities.push({ y: 2290, draw: () => drawBoat(ctx, 520, 2290, state.time, '#c6503c') });
  entities.push({ y: 2340, draw: () => drawBoat(ctx, 800, 2340, state.time + 2, '#3e6fa3') });
  for (const sheep of state.sheep.list) entities.push({ y: sheep.y, draw: () => drawSheep(ctx, sheep, state.time) });
  for (const npc of state.villagers.list) entities.push({ y: npc.y, draw: () => drawVillager(ctx, npc, state.time) });
  if (state.player.riding) {
    entities.push({ y: state.scooter.y + 4, draw: () => drawScooter(ctx, state.scooter, state.time, true) });
  } else {
    entities.push({ y: state.scooter.y + 4, draw: () => drawScooter(ctx, state.scooter, state.time, false) });
    entities.push({ y: state.player.y, draw: () => drawCourier(ctx, state.player, state.time) });
  }
  entities.sort((a, b) => a.y - b.y);
  for (const e of entities) e.draw();

  drawBirds();
  state.particles.draw(ctx);
  drawObjectiveMarker();

  // Waypoint flag in the world.
  if (state.waypoint) {
    const { x, y } = state.waypoint;
    ctx.strokeStyle = '#6d4c2f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 66);
    ctx.stroke();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.moveTo(x, y - 66);
    ctx.lineTo(x + 40, y - 54);
    ctx.lineTo(x, y - 42);
    ctx.closePath();
    ctx.fill();
  }

  // Fireflies at dusk and night.
  const tint = dayTint();
  if (tint.darkness > 0.24) {
    for (let i = 0; i < 30; i++) {
      const fx = state.player.x + Math.sin(state.time * 0.6 + i * 2.39) * (140 + (i % 7) * 62);
      const fy = state.player.y + Math.cos(state.time * 0.5 + i * 1.71) * (100 + (i % 5) * 54) - 30;
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 2.2 + i));
      ctx.fillStyle = `rgba(255,240,150,${glow * tint.darkness * 1.7})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 3.6, 0, 6.29);
      ctx.fill();
    }
  }

  // Day-cycle tint and vignette in screen space.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (tint.warmth > 0.02) {
    ctx.fillStyle = `rgba(255,140,60,${tint.warmth * 0.16})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (tint.darkness > 0.02) {
    ctx.fillStyle = `rgba(18,28,72,${tint.darkness})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  const vignette = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.52, VIEW_W / 2, VIEW_H / 2, VIEW_H * 1.05);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(10,25,35,0.28)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Speech bubbles float above the tint.
  for (const npc of state.villagers.list) {
    if (npc.bubble && state.time < npc.bubbleUntil) {
      const sx = VIEW_W / 2 + (npc.x - cam.x) * cam.zoom;
      const sy = VIEW_H / 2 + (npc.y - cam.y) * cam.zoom;
      if (sx > -160 && sx < VIEW_W + 160) drawSpeechBubble(ctx, sx, sy, npc.name, npc.bubble);
    }
  }

  if (state.mode === 'title') {
    drawTitleScreen(ctx, state.time);
    return;
  }
  drawQuestCard(ctx, state);
  drawCompass(ctx, state);
  drawMinimap(ctx, state);
  drawStatusBars(ctx, state);
  drawControlsHint(ctx);
  drawBanner(ctx, state.banner, state.time);
  if (!state.mapOpen && state.mode === 'playing') drawInteractPrompt(ctx, state.prompt);
  if (state.mapOpen) drawFullMap(ctx, state);
  if (state.mode === 'paused') drawPauseScreen(ctx);
  if (state.mode === 'victory') drawVictoryScreen(ctx, state, state.elapsed);
}

let lastTimestamp = performance.now();
function frame(now) {
  const dt = clamp((now - lastTimestamp) / 1000, 0, 0.05);
  lastTimestamp = now;
  update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

refreshObjective();
refreshRoute();
snapCamera();
if (shotName) stageShot(shotName);
requestAnimationFrame(frame);

// Small handle for automated play-testing; harmless in normal play.
window.__game = { state, startPlaying, handleInteract, resetGame, stageShot };
