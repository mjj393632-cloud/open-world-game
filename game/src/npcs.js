// Villagers of the vale: named people who wander their home plaza, face the
// courier when near, and speak in bubbles. Quest givers carry a gold marker.
import { LANDMARKS, isWalkable } from './world-map.js';
import { makeRng, dist } from './rng.js';

const home = (id) => LANDMARKS.find((l) => l.id === id);

export const NPC_DEFS = [
  { id: 'mara', name: 'Mara the Postmistress', homeId: 'harbour', dx: 30, dy: 60, colour: '#c94f7c', hat: 'bun', hatColour: '#4a2c3a', skin: '#f2c49b', lines: ['Roads first, shortcuts second, Wren.', 'Your scooter is by the pier. Mind the gulls!'] },
  { id: 'fisher', name: 'Old Tam', homeId: 'harbour', dx: -120, dy: 120, colour: '#3e6fa3', hat: 'cap', hatColour: '#e9c46a', skin: '#d99e6a', lines: ['Fish bite best when Gullspire shines.', 'Saw a star shard glinting up the coast path.'] },
  { id: 'keeper', name: 'Keeper Lio', homeId: 'lighthouse', dx: 70, dy: 46, colour: '#e4572e', hat: 'cap', hatColour: '#33424e', skin: '#f2c49b', lines: ['Ninety steps to the lamp. Worth every one.', 'Mist rolls in fast off the west water.'] },
  { id: 'miller', name: 'Miller Bram', homeId: 'windmill', dx: 84, dy: 58, colour: '#7b5ea7', hat: 'straw', hatColour: '#e9c46a', skin: '#c98a5a', lines: ['Amber wheat, amber evenings.', 'Sheep in the south field owe me rent.'] },
  { id: 'mayor', name: 'Mayor Sella', homeId: 'market', dx: 0, dy: 84, colour: '#147d82', hat: 'bun', hatColour: '#20303a', skin: '#f2c49b', lines: ['Ternmarket runs on letters and jam.', 'The north road crosses Tern Bridge. Lovely ride.'] },
  { id: 'baker', name: 'Baker Noor', homeId: 'market', dx: -150, dy: 40, colour: '#e9a03d', hat: 'bun', hatColour: '#6d4c2f', skin: '#a96b42', lines: ['Honey buns! Two for the road, courier.', 'Pinewatch sends us pine nuts every autumn.'] },
  { id: 'foreman', name: 'Foreman Ash', homeId: 'camp', dx: 40, dy: 88, colour: '#4d8f7b', hat: 'cap', hatColour: '#c6503c', skin: '#d99e6a', lines: ['Pines grow tall where the river bends.', 'The old observatory still watches the stars.'] },
  { id: 'child', name: 'Pip', homeId: 'market', dx: 150, dy: 110, colour: '#e76f9a', hat: 'cap', hatColour: '#2a9d8f', skin: '#f2c49b', lines: ['I hid star shards all over the vale!', 'Race you to the bridge! …Later.'] },
];

export class Villagers {
  constructor(seed) {
    const rng = makeRng(seed ^ 0x9e37);
    this.list = NPC_DEFS.map((def) => {
      const h = home(def.homeId);
      return {
        ...def,
        x: h.x + def.dx, y: h.y + def.dy,
        homeX: h.x + def.dx, homeY: h.y + def.dy,
        tx: h.x + def.dx, ty: h.y + def.dy,
        face: 1, moving: false, phase: rng() * 6.28,
        wait: rng() * 3, bubble: '', bubbleUntil: 0, lineIndex: 0,
      };
    });
  }

  byId(id) {
    return this.list.find((n) => n.id === id);
  }

  update(dt, player, time, rng) {
    for (const npc of this.list) {
      const nearPlayer = dist(npc.x, npc.y, player.x, player.y) < 150;
      if (nearPlayer) {
        npc.moving = false;
        npc.face = player.x >= npc.x ? 1 : -1;
        continue;
      }
      if (npc.wait > 0) {
        npc.wait -= dt;
        npc.moving = false;
        continue;
      }
      const d = dist(npc.x, npc.y, npc.tx, npc.ty);
      if (d < 8) {
        npc.wait = 1.6 + rng() * 3.4;
        npc.tx = npc.homeX + (rng() - 0.5) * 240;
        npc.ty = npc.homeY + (rng() - 0.5) * 150;
        if (!isWalkable(npc.tx, npc.ty)) { npc.tx = npc.homeX; npc.ty = npc.homeY; }
        npc.moving = false;
      } else {
        const speed = 52;
        npc.x += ((npc.tx - npc.x) / d) * speed * dt;
        npc.y += ((npc.ty - npc.y) / d) * speed * dt;
        npc.face = npc.tx >= npc.x ? 1 : -1;
        npc.moving = true;
        npc.phase += dt * 9;
      }
      void time;
    }
  }

  speak(npc, text, time, seconds = 4.2) {
    npc.bubble = text;
    npc.bubbleUntil = time + seconds;
  }

  nextLine(npc) {
    const line = npc.lines[npc.lineIndex % npc.lines.length];
    npc.lineIndex += 1;
    return line;
  }

  nearest(x, y, radius) {
    let best = null, bestD = radius;
    for (const npc of this.list) {
      const d = dist(x, y, npc.x, npc.y);
      if (d < bestD) { bestD = d; best = npc; }
    }
    return best;
  }
}

// Sheep graze the Millow fields and amble away from a fast scooter.
export class SheepFlock {
  constructor(seed) {
    const rng = makeRng(seed ^ 0x51ee);
    this.list = Array.from({ length: 9 }, (_, i) => ({
      x: 820 + rng() * 620, y: 1560 + rng() * 420,
      tx: 0, ty: 0, face: i % 2 ? 1 : -1, moving: false,
      phase: rng() * 6.28, wait: rng() * 4,
    }));
    for (const s of this.list) { s.tx = s.x; s.ty = s.y; }
  }

  update(dt, player, rng) {
    for (const sheep of this.list) {
      const dPlayer = dist(sheep.x, sheep.y, player.x, player.y);
      if (dPlayer < 130) {
        sheep.tx = sheep.x + (sheep.x - player.x) * 1.6;
        sheep.ty = sheep.y + (sheep.y - player.y) * 1.6;
        sheep.wait = 0;
      }
      if (sheep.wait > 0) { sheep.wait -= dt; sheep.moving = false; continue; }
      const d = dist(sheep.x, sheep.y, sheep.tx, sheep.ty);
      if (d < 10) {
        sheep.wait = 2 + rng() * 4;
        sheep.tx = 760 + rng() * 760;
        sheep.ty = 1480 + rng() * 560;
        if (!isWalkable(sheep.tx, sheep.ty)) { sheep.tx = sheep.x; sheep.ty = sheep.y; }
        sheep.moving = false;
      } else {
        const speed = dPlayer < 130 ? 150 : 42;
        sheep.x += ((sheep.tx - sheep.x) / d) * speed * dt;
        sheep.y += ((sheep.ty - sheep.y) / d) * speed * dt;
        sheep.face = sheep.tx >= sheep.x ? 1 : -1;
        sheep.moving = true;
      }
    }
  }
}
