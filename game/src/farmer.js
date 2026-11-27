// Gobble Run — the farmer: a visible state machine the player can read.
// patrol -> suspicious ("?") -> chase ("!") -> cornering, and search when the
// trail goes cold. The state word and alert marker are drawn above his hat.
import { CONFIG } from './config.js';

export const FARMER_STATES = {
  PATROL: 'patrol',
  SUSPICIOUS: 'suspicious',
  SEARCH: 'search',
  CHASE: 'chase',
  CORNER: 'corner',
};

export class Farmer {
  constructor(x, y, seedOffset) {
    this.homeX = x; this.homeY = y;
    this.x = x; this.y = y;
    this.state = FARMER_STATES.PATROL;
    this.facing = Math.PI / 2;
    this.stateTime = 0;
    this.patrolTarget = { x, y };
    this.patrolAngle = seedOffset * 1.7;
    this.lastSeen = null;      // last place the turkey was spotted
    this.suspicion = 0;        // 0..1, builds while the turkey is in sight
    this.throwTimer = 1.5 + seedOffset;
    this.throwing = null;      // active telegraphed throw {tx, ty, warn}
    this.walkPhase = 0;
    this.alertFlash = 0;
  }

  _seesTurkey(turkey, world) {
    if (turkey.hidden || turkey.invulnerable > 0) return false;
    const d = Math.hypot(turkey.x - this.x, turkey.y - this.y);
    if (d > CONFIG.farmer.sightRange) return false;
    const ang = Math.atan2(turkey.y - this.y, turkey.x - this.x);
    let diff = Math.abs(ang - this.facing);
    if (diff > Math.PI) diff = 2 * Math.PI - diff;
    if (diff > CONFIG.farmer.sightCone + 0.5 && d > 120) return false; // close = felt, not just seen
    return !this._blockedByObstacle(turkey, world);
  }

  _blockedByObstacle(turkey, world) {
    // A fence or crate between farmer and turkey breaks line of sight.
    for (const o of world.obstacles) {
      if (this._segmentHitsRect(this.x, this.y, turkey.x, turkey.y, o)) return true;
    }
    return false;
  }

  _segmentHitsRect(x1, y1, x2, y2, r) {
    // Liang-Barsky clip: does the sight line cross this rectangle?
    const dx = x2 - x1, dy = y2 - y1;
    let t0 = 0, t1 = 1;
    const p = [-dx, dx, -dy, dy], q = [x1 - r.x, r.x + r.w - x1, y1 - r.y, r.y + r.h - y1];
    for (let i = 0; i < 4; i++) {
      if (p[i] === 0) { if (q[i] < 0) return false; }
      else {
        const t = q[i] / p[i];
        if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
        else { if (t < t0) return false; if (t < t1) t1 = t; }
      }
    }
    return true;
  }

  update(dt, turkey, world, onThrow) {
    const f = CONFIG.farmer;
    this.stateTime += dt;
    this.alertFlash = Math.max(0, this.alertFlash - dt);

    const sees = this._seesTurkey(turkey, world);
    const hearsDash = turkey.dashing && Math.hypot(turkey.x - this.x, turkey.y - this.y) < f.hearingRange;
    if (sees || hearsDash) {
      this.lastSeen = { x: turkey.x, y: turkey.y };
      this.suspicion = Math.min(1, this.suspicion + dt * (sees ? 1.6 : 0.8));
    } else {
      this.suspicion = Math.max(0, this.suspicion - dt * 0.5);
    }

    let speed = f.patrolSpeed;
    let target = null;

    switch (this.state) {
      case FARMER_STATES.PATROL: {
        speed = f.patrolSpeed;
        if (this.suspicion >= 1) { this._enter(FARMER_STATES.SUSPICIOUS); break; }
        if (Math.hypot(this.patrolTarget.x - this.x, this.patrolTarget.y - this.y) < 30 || this.stateTime > 6) {
          this.patrolAngle += 1.1 + Math.random() * 0.8;
          const r = 160 + Math.random() * 120;
          this.patrolTarget = {
            x: Math.max(80, Math.min(CONFIG.world.width - 80, this.homeX + Math.cos(this.patrolAngle) * r)),
            y: Math.max(80, Math.min(CONFIG.world.height - 80, this.homeY + Math.sin(this.patrolAngle) * r)),
          };
          this.stateTime = 0;
        }
        target = this.patrolTarget;
        break;
      }
      case FARMER_STATES.SUSPICIOUS: {
        speed = 0;
        this.facing = Math.atan2(this.lastSeen.y - this.y, this.lastSeen.x - this.x);
        if (this.stateTime > f.suspiciousTime) {
          this._enter(this.lastSeen && Math.hypot(this.lastSeen.x - this.x, this.lastSeen.y - this.y) < 200
            ? FARMER_STATES.CORNER : FARMER_STATES.CHASE);
        }
        if (this.suspicion <= 0.2) this._enter(FARMER_STATES.PATROL);
        break;
      }
      case FARMER_STATES.CHASE: {
        speed = f.chaseSpeed;
        if (sees || hearsDash) target = { x: turkey.x, y: turkey.y };
        else if (this.lastSeen) target = this.lastSeen;
        if (!sees && this.stateTime > 1.2) this._enter(FARMER_STATES.SEARCH);
        // Close in and the farmer switches to cornering: faster, cutting off.
        if (sees && Math.hypot(turkey.x - this.x, turkey.y - this.y) < 190) this._enter(FARMER_STATES.CORNER);
        break;
      }
      case FARMER_STATES.CORNER: {
        speed = f.cornerSpeed;
        if (sees) {
          // Aim ahead of the turkey to cut it off, not just behind it.
          target = { x: turkey.x + turkey.vx * 0.35, y: turkey.y + turkey.vy * 0.35 };
        } else if (this.lastSeen) target = this.lastSeen;
        if (!sees && this.stateTime > 1.0) this._enter(FARMER_STATES.SEARCH);
        break;
      }
      case FARMER_STATES.SEARCH: {
        speed = f.searchSpeed;
        target = this.lastSeen || this.patrolTarget;
        if (sees) { this._enter(FARMER_STATES.SUSPICIOUS); break; }
        if (this.stateTime > f.searchTime) { this.suspicion = 0; this._enter(FARMER_STATES.PATROL); }
        break;
      }
    }

    if (target) {
      const dx = target.x - this.x, dy = target.y - this.y;
      const d = Math.hypot(dx, dy);
      if (d > 4) {
        this.facing = Math.atan2(dy, dx);
        this.x += (dx / d) * speed * dt;
        this.y += (dy / d) * speed * dt;
        this.walkPhase += dt * speed * 0.06;
      }
    }
    const fixed = world.collideCircle(this.x, this.y, CONFIG.farmer.radius);
    this.x = fixed.x; this.y = fixed.y;

    // Throw a carving knife on a telegraphed arc when the turkey is in range
    // and visible (stage 2+ farmers only — the caller decides the count).
    this.throwTimer -= dt;
    if (this.throwing) {
      this.throwing.warn -= dt;
      if (this.throwing.warn <= 0) {
        onThrow({ x: this.x, y: this.y, tx: this.throwing.tx, ty: this.throwing.ty });
        this.throwing = null;
        this.throwTimer = f.throwCooldown;
      }
    } else if (this.throwTimer <= 0 && sees &&
        Math.hypot(turkey.x - this.x, turkey.y - this.y) < f.throwRange &&
        (this.state === FARMER_STATES.CHASE || this.state === FARMER_STATES.CORNER)) {
      this.throwing = { tx: turkey.x, ty: turkey.y, warn: CONFIG.hazards.knifeWarnTime };
    }
  }

  _enter(state) {
    if (this.state !== state) { this.state = state; this.stateTime = 0; if (state === FARMER_STATES.CHASE || state === FARMER_STATES.CORNER) this.alertFlash = 0.6; }
  }

  // Caught the turkey? Only a real chase counts — a patrolling farmer
  // bumping into the turkey is a scare, not a catch.
  catches(turkey) {
    if (turkey.invulnerable > 0) return false;
    if (this.state !== FARMER_STATES.CHASE && this.state !== FARMER_STATES.CORNER) return false;
    return Math.hypot(turkey.x - this.x, turkey.y - this.y) < CONFIG.farmer.catchRange;
  }

  stateWord() {
    return { patrol: 'PATROL', suspicious: 'SUSPICIOUS ?', search: 'SEARCHING…', chase: 'CHASE!', corner: 'CORNERING!' }[this.state];
  }
}
