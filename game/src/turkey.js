// Gobble Run — the turkey: walk, dash (Space, short cooldown, loud enough
// the farmer hears it), corn collecting, and the caught / invulnerable beats.
import { CONFIG } from './config.js';

export class Turkey {
  constructor(world) {
    this.reset(world);
  }

  reset(world) {
    this.x = world.spawn.x;
    this.y = world.spawn.y;
    this.vx = 0; this.vy = 0;
    this.facing = 0; // radians the turkey looks toward
    this.dashTime = 0;
    this.dashCooldown = 0;
    this.invulnerable = 0;
    this.hidden = false; // inside a haystack
    this.stepPhase = 0; // waddle animation
    this.moving = false;
    this.dashing = false;
  }

  update(dt, input, world) {
    const t = CONFIG.turkey;
    const mv = input.moveVector();
    this.moving = mv.x !== 0 || mv.y !== 0;
    if (this.moving) this.facing = Math.atan2(mv.y, mv.x);

    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.invulnerable = Math.max(0, this.invulnerable - dt);

    if (input.dashPressed() && this.dashCooldown <= 0 && this.dashTime <= 0) {
      this.dashTime = t.dashTime;
      this.dashCooldown = t.dashCooldown;
      this.dashing = true;
    }

    const speed = this.dashTime > 0 ? t.dashSpeed : t.walkSpeed;
    if (this.dashTime > 0) this.dashTime -= dt;
    this.dashing = this.dashTime > 0;

    // Ease toward the wanted velocity; friction stops the waddle fast.
    const tx = mv.x * speed, ty = mv.y * speed;
    this.vx += (tx - this.vx) * Math.min(1, 14 * dt);
    this.vy += (ty - this.vy) * Math.min(1, 14 * dt);

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const fixed = world.collideCircle(this.x, this.y, t.radius);
    this.x = fixed.x; this.y = fixed.y;

    if (this.moving) this.stepPhase += dt * (this.dashing ? 26 : 13);
    this.hidden = world.inHaystack(this.x, this.y);

    // Corn: walk over a cob to collect it.
    let collected = 0;
    for (const c of world.corn) {
      if (!c.taken && Math.hypot(c.x - this.x, c.y - this.y) < t.radius + 20) {
        c.taken = true; collected++;
      }
    }
    return collected;
  }

  // Caught by the farmer: lose a life, respawn at the stage spawn.
  caught(world) {
    this.reset(world);
    this.invulnerable = CONFIG.invulnerableTime;
  }
}
