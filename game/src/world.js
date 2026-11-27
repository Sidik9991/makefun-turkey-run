// Gobble Run — the world: three stages of rising danger (farmyard, barn,
// kitchen), each with its own obstacles, corn, haystacks, ovens and exits.
// Layouts are seeded, so the same seed always builds the same farm.
import { CONFIG } from './config.js';
import { makeRng } from './random.js';

export class World {
  constructor(seed) {
    this.seed = seed;
    this.stageIndex = 0;
    this.buildStage(0);
  }

  buildStage(index) {
    this.stageIndex = index;
    const stage = CONFIG.stages[index];
    const rng = makeRng(this.seed * 31 + index * 101 + 7);
    const W = CONFIG.world.width, H = CONFIG.world.height;

    // Obstacles: fences and crates the turkey must run around.
    this.obstacles = [];
    const obstacleCount = 7 + index * 3;
    for (let i = 0; i < obstacleCount; i++) {
      const w = rng.range(70, 170), h = rng.range(50, 110);
      const x = rng.range(140, W - 220 - w), y = rng.range(140, H - 200 - h);
      // Keep the spawn corner and the exit gate clear.
      if (x < 320 && y > H - 420) continue;
      if (x > W - 420 && y < 380) continue;
      this.obstacles.push({ x, y, w, h, kind: rng.chance(0.5) ? 'fence' : 'crate' });
    }

    // Corn cobs to collect, scattered away from obstacles.
    this.corn = [];
    for (let i = 0; i < stage.corn; i++) {
      const p = this._freeSpot(rng, 90);
      this.corn.push({ x: p.x, y: p.y, taken: false, bob: rng.range(0, Math.PI * 2) });
    }

    // Haystacks: stand inside one and the farmer loses your trail.
    this.haystacks = [];
    for (let i = 0; i < stage.haystacks; i++) {
      const p = this._freeSpot(rng, 110);
      this.haystacks.push({ x: p.x, y: p.y, r: 52 });
    }

    // Ovens glow hot in the barn and kitchen; standing in the glow burns.
    this.ovens = [];
    for (let i = 0; i < stage.ovens; i++) {
      const p = this._freeSpot(rng, 190);
      this.ovens.push({ x: p.x, y: p.y, r: CONFIG.hazards.ovenRadius, flicker: rng.range(0, 10) });
    }

    // Exit gate: top-right of the farmyard and barn, the forest gate after
    // the kitchen (far right edge, framed by trees).
    this.exit = index === 2
      ? { x: W - 90, y: H / 2, w: 70, h: 220, forest: true }
      : { x: W - 130, y: 90, w: 120, h: 60, forest: false };

    this.spawn = { x: 130, y: H - 130 };
    this.farmerSpawns = [];
    for (let i = 0; i < stage.farmerCount; i++) {
      this.farmerSpawns.push({ x: W * (0.45 + 0.18 * i), y: H * (0.3 + 0.25 * i) });
    }
  }

  _freeSpot(rng, margin) {
    const W = CONFIG.world.width, H = CONFIG.world.height;
    for (let tries = 0; tries < 40; tries++) {
      const x = rng.range(margin, W - margin), y = rng.range(margin, H - margin);
      if (x < 300 && y > H - 380) continue; // spawn corner
      if (x > W - 380 && y < 340) continue; // exit corner
      if (this.obstacles.some(o => x > o.x - 60 && x < o.x + o.w + 60 && y > o.y - 60 && y < o.y + o.h + 60)) continue;
      return { x, y };
    }
    return { x: W / 2, y: H / 2 };
  }

  // Circle-vs-rectangle push-out; returns the corrected position.
  collideCircle(x, y, r) {
    const W = CONFIG.world.width, H = CONFIG.world.height;
    x = Math.max(r + 8, Math.min(W - r - 8, x));
    y = Math.max(r + 8, Math.min(H - r - 8, y));
    for (const o of this.obstacles) {
      const cx = Math.max(o.x, Math.min(x, o.x + o.w));
      const cy = Math.max(o.y, Math.min(y, o.y + o.h));
      const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;
      if (d2 < r * r && d2 > 0.0001) {
        const d = Math.sqrt(d2);
        x = cx + (dx / d) * r; y = cy + (dy / d) * r;
      } else if (d2 <= 0.0001) {
        x = o.x - r - 1;
      }
    }
    return { x, y };
  }

  inHaystack(x, y) {
    return this.haystacks.some(h => Math.hypot(x - h.x, y - h.y) < h.r * 0.82);
  }

  inOvenGlow(x, y) {
    return this.ovens.some(o => Math.hypot(x - o.x, y - o.y) < o.r);
  }

  atExit(x, y) {
    const e = this.exit;
    return x > e.x - 10 && x < e.x + e.w + 10 && y > e.y - 10 && y < e.y + e.h + 10;
  }

  cornLeft() { return this.corn.filter(c => !c.taken).length; }
}
