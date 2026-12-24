// The courier's quest chain: six deliveries that relight the vale's beacons,
// plus discovery tracking and star-shard collectibles.
import { LANDMARKS, SHARD_SPOTS } from './world-map.js';

const landmark = (id) => LANDMARKS.find((l) => l.id === id);

export const QUEST_CHAIN = [
  {
    id: 'accept', giver: 'mara', targetId: 'harbour',
    title: 'The Courier of Saltwind',
    objective: 'Talk to Mara at Brinewick Harbour',
    doneText: 'Mara presses a parcel into your pack.',
    speech: 'Wren! Six beacons went dark in the storm. Carry my parcels, relight them all!',
  },
  {
    id: 'lighthouse', giver: 'keeper', targetId: 'lighthouse',
    title: 'The Courier of Saltwind',
    objective: 'Deliver the parcel to Gullspire Lighthouse',
    doneText: 'The Gullspire lamp flares back to life!',
    speech: 'Lamp oil and wicks — just in time. Watch her shine, courier!',
  },
  {
    id: 'windmill', giver: 'miller', targetId: 'windmill',
    title: 'The Courier of Saltwind',
    objective: 'Carry the sail-cloth to Millow Windmill',
    doneText: 'Millow\'s sails catch the wind and turn.',
    speech: 'New sail-cloth! The whole vale will have flour by Friday.',
  },
  {
    id: 'market', giver: 'mayor', targetId: 'market',
    title: 'The Courier of Saltwind',
    objective: 'Bring the letter to the Mayor of Ternmarket',
    doneText: 'Ternmarket\'s market bell rings out.',
    speech: 'The harbour letter at last! Ring the market bell, everyone!',
  },
  {
    id: 'camp', giver: 'foreman', targetId: 'camp',
    title: 'The Courier of Saltwind',
    objective: 'Take supplies north to Pinewatch Camp',
    doneText: 'Pinewatch\'s fire roars high and warm.',
    speech: 'Tea, nails and lamp oil — you crossed the whole vale for us!',
  },
  {
    id: 'shrine', giver: null, targetId: 'shrine',
    title: 'The Courier of Saltwind',
    objective: 'Climb to Skybell Shrine and ring the sky bell',
    doneText: 'The sky bell sings — every beacon answers!',
    speech: '',
  },
];

export class QuestState {
  constructor() {
    this.step = 0;
    this.litBeacons = new Set();
    this.discovered = new Set(['harbour']);
    this.shards = SHARD_SPOTS.map(([x, y], i) => ({ x, y, taken: false, phase: i * 1.37 }));
    this.shardsFound = 0;
    this.finished = false;
    this.startedAt = 0;
  }

  get current() {
    return this.finished ? null : QUEST_CHAIN[this.step];
  }

  objectivePoint() {
    const quest = this.current;
    if (!quest) return null;
    const lm = landmark(quest.targetId);
    return { x: lm.x, y: lm.y, name: lm.name };
  }

  // Advance when the player interacts at the current target. Returns the
  // completed quest, or null when this interaction was not the objective.
  tryAdvance(nearLandmarkId) {
    const quest = this.current;
    if (!quest || quest.targetId !== nearLandmarkId) return null;
    if (quest.id !== 'accept') this.litBeacons.add(quest.targetId);
    this.step += 1;
    if (this.step >= QUEST_CHAIN.length) {
      this.finished = true;
      this.litBeacons.add('shrine');
    }
    return quest;
  }

  discover(landmarkId) {
    if (this.discovered.has(landmarkId)) return null;
    this.discovered.add(landmarkId);
    return landmark(landmarkId);
  }

  collectShardAt(x, y) {
    for (const shard of this.shards) {
      if (!shard.taken && Math.hypot(shard.x - x, shard.y - y) < 52) {
        shard.taken = true;
        this.shardsFound += 1;
        return shard;
      }
    }
    return null;
  }

  progressLine() {
    return `Beacons ${this.litBeacons.size}/5 · Places ${this.discovered.size}/6 · Star shards ${this.shardsFound}/${this.shards.length}`;
  }
}
