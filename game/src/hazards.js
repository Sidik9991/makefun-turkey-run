// Gobble Run — hazards: glowing ovens (stand in the glow and you burn) and
// carving knives thrown on telegraphed arcs (the warning line shows first,
// the knife follows it — a fair dodge, never a surprise).
import { CONFIG } from './config.js';

export class Hazards {
  constructor() {
    this.knives = []; // flying knives {x, y, vx, vy, angle, spin}
    this.ovenBurnTimer = 0;
  }

  reset() { this.knives = []; this.ovenBurnTimer = 0; }

  throwKnife(from, target) {
    const dx = target.x - from.x, dy = target.y - from.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    const s = CONFIG.hazards.knifeSpeed;
    this.knives.push({
      x: from.x, y: from.y,
      vx: (dx / d) * s, vy: (dy / d) * s,
      angle: Math.atan2(dy, dx), spin: 0, life: 2.2,
    });
  }

  update(dt, turkey, world) {
    const hits = { knife: false, oven: false };
    for (const k of this.knives) {
      k.x += k.vx * dt; k.y += k.vy * dt;
      k.spin += dt * 14;
      k.life -= dt;
      if (turkey.invulnerable <= 0 && Math.hypot(k.x - turkey.x, k.y - turkey.y) < CONFIG.turkey.radius + 12) {
        hits.knife = true;
        k.life = 0; // the knife is spent on the hit
      }
    }
    this.knives = this.knives.filter(k => k.life > 0 &&
      k.x > -40 && k.x < CONFIG.world.width + 40 && k.y > -40 && k.y < CONFIG.world.height + 40);

    // Ovens: standing in the glow burns once a second.
    this.ovenBurnTimer -= dt;
    if (world.inOvenGlow(turkey.x, turkey.y) && turkey.invulnerable <= 0 && this.ovenBurnTimer <= 0) {
      hits.oven = true;
      this.ovenBurnTimer = CONFIG.hazards.ovenDamageTick;
    }
    return hits;
  }
}
