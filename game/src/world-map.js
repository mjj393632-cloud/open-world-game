// The island of Saltwind Vale: coastline, river, roads, landmarks, buildings,
// trees, shards and the road graph that route-finding walks. All hand-placed,
// with seeded scatter for forests and meadows.
import { makeRng, pointInPolygon, polylineDistance, dist } from './rng.js';

export const ISLAND_COAST = [
  [520, 330], [900, 210], [1400, 170], [1950, 230], [2450, 300], [2950, 430],
  [3300, 700], [3420, 1100], [3330, 1550], [3120, 1980], [2780, 2280], [2280, 2420],
  [1720, 2460], [1180, 2400], [720, 2280], [430, 2020], [280, 1640], [300, 1180],
  [380, 760],
];

export const RIVER = [
  [2380, 250], [2320, 560], [2400, 880], [2310, 1180], [2430, 1500],
  [2340, 1820], [2420, 2140], [2380, 2460],
];

export const BRIDGES = [
  { x: 2365, y: 1245, angle: -0.06, name: 'Tern Bridge' },
  { x: 2395, y: 1995, angle: 0.05, name: 'South Ford Bridge' },
];

// Roads as polylines; the same lines are drawn, walked and routed over.
export const ROADS = [
  { name: 'Harbour Road', pts: [[640, 2040], [900, 1900], [1150, 1640], [1180, 1500]] },
  { name: 'Coast Path', pts: [[640, 2040], [500, 1820], [430, 1580], [420, 1420]] },
  { name: 'Mill Road', pts: [[1180, 1500], [1480, 1420], [1780, 1360], [1880, 1330]] },
  { name: 'North Road', pts: [[1880, 1330], [2050, 1120], [2240, 1050], [2365, 1245], [2560, 1060], [2760, 830]] },
  { name: 'Shrine Path', pts: [[1880, 1330], [1920, 1010], [1980, 720], [2050, 500]] },
  { name: 'South Road', pts: [[1880, 1330], [2050, 1620], [2240, 1880], [2395, 1995], [2680, 1960], [2920, 1880]] },
  { name: 'Pine Trail', pts: [[2760, 830], [2860, 1180], [2920, 1560], [2920, 1880]] },
];

// Road graph nodes for route-finding (Dijkstra over these edges).
export const ROAD_NODES = [
  [640, 2040], [900, 1900], [1180, 1500], [500, 1820], [420, 1420], [1480, 1420],
  [1880, 1330], [2050, 1120], [2365, 1245], [2560, 1060], [2760, 830], [1920, 1010],
  [1980, 720], [2050, 500], [2050, 1620], [2240, 1880], [2395, 1995], [2680, 1960],
  [2920, 1880], [2860, 1180], [2920, 1560],
];
export const ROAD_EDGES = [
  [0, 1], [1, 2], [0, 3], [3, 4], [2, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10],
  [6, 11], [11, 12], [12, 13], [6, 14], [14, 15], [15, 16], [16, 17], [17, 18],
  [10, 19], [19, 20], [20, 18],
];

export const LANDMARKS = [
  { id: 'harbour', name: 'Brinewick Harbour', short: 'Brinewick', x: 640, y: 2040, icon: 'anchor', blurb: 'Fishing boats, gulls and Mara the postmistress.' },
  { id: 'lighthouse', name: 'Gullspire Lighthouse', short: 'Gullspire', x: 420, y: 1360, icon: 'lighthouse', blurb: 'Its lamp guides every boat home through the mist.' },
  { id: 'windmill', name: 'Millow Windmill', short: 'Millow', x: 1180, y: 1430, icon: 'windmill', blurb: 'Amber fields turn slowly under four great sails.' },
  { id: 'market', name: 'Ternmarket Town', short: 'Ternmarket', x: 1880, y: 1330, icon: 'market', blurb: 'Stalls, banners and the mayor with a letter to send.' },
  { id: 'camp', name: 'Pinewatch Camp', short: 'Pinewatch', x: 2760, y: 790, icon: 'camp', blurb: 'Woodcutters rest where the pines grow tallest.' },
  { id: 'shrine', name: 'Skybell Shrine', short: 'Skybell', x: 2050, y: 440, icon: 'shrine', blurb: 'Ring the sky bell and every beacon answers.' },
];

export const RUIN = { name: 'Old Star Observatory', x: 2920, y: 1810 };

export const MOUNTAINS = [
  { x: 1720, y: 470, r: 300 }, { x: 2050, y: 380, r: 330 }, { x: 2400, y: 470, r: 290 },
  { x: 1520, y: 650, r: 220 }, { x: 2620, y: 640, r: 210 },
];

// Houses: x, y is the ground-centre; w/h the footprint; roof picks a colour.
export const BUILDINGS = [
  // Brinewick Harbour
  { x: 540, y: 1980, w: 118, h: 86, roof: 0, town: 'harbour' },
  { x: 760, y: 1960, w: 104, h: 80, roof: 1, town: 'harbour' },
  { x: 545, y: 2145, w: 96, h: 74, roof: 2, town: 'harbour' },
  { x: 790, y: 2120, w: 124, h: 88, roof: 0, town: 'harbour' },
  { x: 665, y: 1885, w: 92, h: 70, roof: 1, town: 'harbour' },
  // Millow farmhouses
  { x: 1030, y: 1560, w: 104, h: 78, roof: 2, town: 'windmill' },
  { x: 1345, y: 1555, w: 96, h: 72, roof: 0, town: 'windmill' },
  // Ternmarket Town
  { x: 1720, y: 1245, w: 118, h: 86, roof: 0, town: 'market' },
  { x: 2050, y: 1235, w: 128, h: 92, roof: 1, town: 'market' },
  { x: 1705, y: 1455, w: 104, h: 78, roof: 2, town: 'market' },
  { x: 2065, y: 1460, w: 112, h: 82, roof: 0, town: 'market' },
  { x: 1885, y: 1145, w: 138, h: 96, roof: 1, town: 'market', hall: true },
  // Pinewatch cabins
  { x: 2640, y: 880, w: 96, h: 70, roof: 2, town: 'camp' },
  { x: 2890, y: 905, w: 90, h: 66, roof: 0, town: 'camp' },
];

export const MARKET_STALLS = [
  { x: 1790, y: 1335, colour: '#e4572e' }, { x: 1965, y: 1330, colour: '#2a9d8f' },
  { x: 1830, y: 1420, colour: '#e9c46a' }, { x: 1940, y: 1425, colour: '#7b5ea7' },
];

export const FIELDS = [
  { x: 950, y: 1330, w: 420, h: 250, angle: -0.18, colour: '#e8b64c' },
  { x: 1420, y: 1620, w: 460, h: 280, angle: 0.12, colour: '#a8c256' },
  { x: 900, y: 1720, w: 380, h: 230, angle: 0.3, colour: '#d98e4a' },
  { x: 1520, y: 980, w: 420, h: 260, angle: -0.1, colour: '#8fbf5a' },
  { x: 2680, y: 1620, w: 430, h: 270, angle: 0.16, colour: '#e3c15c' },
];

export const SHARD_SPOTS = [
  [430, 1180], [760, 1560], [1180, 1180], [1500, 760], [2050, 860], [2365, 1100],
  [2760, 560], [3050, 1000], [2920, 1810], [2620, 2200], [1900, 2050], [1300, 2050],
  [700, 2260], [420, 1900], [2050, 380], [3150, 1500], [980, 900], [1650, 1750],
];

export function isOnRoad(x, y, pad) {
  return ROADS.some((road) => polylineDistance(x, y, road.pts) < pad);
}
export function isOnBridge(x, y) {
  return BRIDGES.some((b) => Math.abs(x - b.x) < 120 && Math.abs(y - b.y) < 52);
}
export function isInRiver(x, y) {
  return polylineDistance(x, y, RIVER) < 46 && !isOnBridge(x, y);
}
export function isInMountains(x, y) {
  if (polylineDistance(x, y, ROADS[4].pts) < 70) return false; // shrine path climbs through
  return MOUNTAINS.some((m) => dist(x, y, m.x, m.y) < m.r * 0.62);
}
export function isWalkable(x, y) {
  if (!pointInPolygon(x, y, ISLAND_COAST)) return false;
  if (isInRiver(x, y)) return false;
  if (isInMountains(x, y)) return false;
  for (const b of BUILDINGS) {
    if (Math.abs(x - b.x) < b.w / 2 + 8 && y > b.y - b.h - 6 && y < b.y + 14) return false;
  }
  return true;
}

// Seeded scatter: pines in the north-east, round trees elsewhere, rocks, flowers.
export function scatterWorld(seed) {
  const rng = makeRng(seed);
  const trees = [];
  const rocks = [];
  const flowers = [];
  let guard = 0;
  while (trees.length < 470 && guard++ < 9000) {
    const x = 260 + rng() * 3200;
    const y = 180 + rng() * 2280;
    if (!pointInPolygon(x, y, ISLAND_COAST)) continue;
    if (isOnRoad(x, y, 98) || isInRiver(x, y)) continue;
    if (LANDMARKS.some((l) => dist(x, y, l.x, l.y) < 305)) continue;
    if (BUILDINGS.some((b) => dist(x, y, b.x, b.y) < 178)) continue;
    const pineBias = x > 2250 && y < 1250 ? 0.85 : y < 800 ? 0.45 : 0.12;
    const forestDensity = x > 2300 && y < 1300 ? 0.95 : x < 1100 && y < 1100 ? 0.55 : 0.42;
    if (rng() > forestDensity) continue;
    trees.push({ x, y, pine: rng() < pineBias, s: 0.62 + rng() * 0.5, phase: rng() * 6.28, hue: rng() });
  }
  guard = 0;
  while (rocks.length < 130 && guard++ < 3000) {
    const x = 300 + rng() * 3100;
    const y = 220 + rng() * 2200;
    if (!pointInPolygon(x, y, ISLAND_COAST) || isOnRoad(x, y, 84)) continue;
    if (LANDMARKS.some((l) => dist(x, y, l.x, l.y) < 210)) continue;
    rocks.push({ x, y, s: 0.42 + rng() * 0.58, rot: rng() * 6.28 });
  }
  guard = 0;
  while (flowers.length < 700 && guard++ < 6000) {
    const x = 320 + rng() * 3050;
    const y = 240 + rng() * 2150;
    if (!pointInPolygon(x, y, ISLAND_COAST) || isOnRoad(x, y, 44) || isInRiver(x, y)) continue;
    flowers.push({ x, y, c: Math.floor(rng() * 4), s: 0.7 + rng() * 0.8 });
  }
  return { trees, rocks, flowers };
}

// Shortest road route between two world points, via the nearest graph nodes.
export function findRoute(fromX, fromY, toX, toY) {
  const nearest = (x, y) => {
    let best = 0, bestD = Infinity;
    ROAD_NODES.forEach((n, i) => { const d = dist(x, y, n[0], n[1]); if (d < bestD) { bestD = d; best = i; } });
    return best;
  };
  const start = nearest(fromX, fromY);
  const goal = nearest(toX, toY);
  const cost = new Array(ROAD_NODES.length).fill(Infinity);
  const prev = new Array(ROAD_NODES.length).fill(-1);
  const done = new Array(ROAD_NODES.length).fill(false);
  cost[start] = 0;
  for (let step = 0; step < ROAD_NODES.length; step++) {
    let u = -1, best = Infinity;
    for (let i = 0; i < cost.length; i++) if (!done[i] && cost[i] < best) { best = cost[i]; u = i; }
    if (u < 0 || u === goal) break;
    done[u] = true;
    for (const [a, b] of ROAD_EDGES) {
      const v = a === u ? b : b === u ? a : -1;
      if (v < 0) continue;
      const w = dist(ROAD_NODES[u][0], ROAD_NODES[u][1], ROAD_NODES[v][0], ROAD_NODES[v][1]);
      if (cost[u] + w < cost[v]) { cost[v] = cost[u] + w; prev[v] = u; }
    }
  }
  const path = [];
  let cur = goal;
  while (cur >= 0) { path.unshift(ROAD_NODES[cur]); if (cur === start) break; cur = prev[cur]; }
  return [[fromX, fromY], ...path, [toX, toY]];
}
