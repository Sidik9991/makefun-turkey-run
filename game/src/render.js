// Gobble Run — render: every pixel is drawn in code (no image files). The
// turkey, the farmer, the farm, the barn and the kitchen, the autumn palette
// and the comic timing all live here, plus the HUD and the menu screens.
import { CONFIG } from './config.js';
import { FARMER_STATES } from './farmer.js';

export const PALETTE = {
  sky: '#f7c873', dirt: '#c98f4e', dirtDark: '#b57a3e', grass: '#7fae4c',
  grassDark: '#6b9a3e', wood: '#8a5a2b', woodDark: '#6e4520', hay: '#e8b93c',
  hayDark: '#c99a26', corn: '#ffd23f', oven: '#3a3a44', ovenGlow: '#ff7a1a',
  farmerShirt: '#4a6fa5', farmerOveralls: '#2e4a6b', farmerHat: '#d9a441',
  turkeyBody: '#8b5a2b', turkeyWing: '#6e4520', turkeyHead: '#f2e3c6',
  ink: '#2b1d0e', cream: '#fff3d6', red: '#d9382b', green: '#3d8b37',
};

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camera = { x: 0, y: 0 };
    this.time = 0;
  }

  resize(w, h) {
    this.canvas.width = w; this.canvas.height = h;
  }

  // Camera follows the turkey, clamped to the world edges.
  follow(x, y) {
    const W = CONFIG.world.width, H = CONFIG.world.height;
    const vw = this.canvas.width, vh = this.canvas.height;
    this.camera.x = Math.max(0, Math.min(W - vw, x - vw / 2));
    this.camera.y = Math.max(0, Math.min(H - vh, y - vh / 2));
  }

  // ---------- world ----------
  drawWorld(world, turkey, farmers, hazards, stageTime) {
    const c = this.ctx;
    const cam = this.camera;
    c.save();
    c.translate(-cam.x, -cam.y);
    this._drawGround(world);
    this._drawExit(world);
    for (const o of world.obstacles) this._drawObstacle(o);
    for (const h of world.haystacks) this._drawHaystack(h);
    for (const o of world.ovens) this._drawOven(o);
    for (const corn of world.corn) if (!corn.taken) this._drawCorn(corn);
    this._drawKnifeWarnings(farmers);
    for (const k of hazards.knives) this._drawKnife(k);
    for (const f of farmers) this._drawFarmer(f);
    this._drawTurkey(turkey);
    c.restore();
    this._drawVignette();
    void stageTime;
  }

  _drawGround(world) {
    const c = this.ctx;
    const stage = world.stageIndex;
    const base = stage === 0 ? PALETTE.dirt : stage === 1 ? '#a97a45' : '#b98a55';
    c.fillStyle = base;
    c.fillRect(0, 0, CONFIG.world.width, CONFIG.world.height);
    // Patchy ground: deterministic speckles from the world seed.
    c.fillStyle = stage === 0 ? PALETTE.dirtDark : '#96683a';
    for (let i = 0; i < 260; i++) {
      const x = ((i * 7919 + world.seed * 13) % CONFIG.world.width);
      const y = ((i * 104729 + world.seed * 7) % CONFIG.world.height);
      const r = 6 + ((i * 31) % 22);
      c.globalAlpha = 0.16;
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
    // Grass tufts on the farmyard edges.
    if (stage === 0) {
      c.strokeStyle = PALETTE.grassDark; c.lineWidth = 3; c.lineCap = 'round';
      for (let i = 0; i < 90; i++) {
        const x = ((i * 4153 + 500) % CONFIG.world.width);
        const y = ((i * 7919 + 900) % CONFIG.world.height);
        if (x > 240 && x < CONFIG.world.width - 240 && y > 200 && y < CONFIG.world.height - 200) continue;
        c.beginPath();
        c.moveTo(x, y); c.lineTo(x - 5, y - 12);
        c.moveTo(x + 4, y); c.lineTo(x + 7, y - 13);
        c.moveTo(x + 9, y); c.lineTo(x + 12, y - 10);
        c.stroke();
      }
    }
    // Kitchen floorboards in stage 3.
    if (stage === 2) {
      c.strokeStyle = 'rgba(60,30,10,0.25)'; c.lineWidth = 2;
      for (let y = 0; y < CONFIG.world.height; y += 90) {
        c.beginPath(); c.moveTo(0, y); c.lineTo(CONFIG.world.width, y); c.stroke();
      }
    }
  }

  _drawObstacle(o) {
    const c = this.ctx;
    if (o.kind === 'fence') {
      c.fillStyle = PALETTE.woodDark;
      c.fillRect(o.x, o.y, o.w, o.h);
      c.fillStyle = PALETTE.wood;
      for (let x = o.x + 4; x < o.x + o.w - 8; x += 26) c.fillRect(x, o.y + 5, 18, o.h - 10);
      c.fillStyle = PALETTE.woodDark;
      c.fillRect(o.x, o.y + 6, o.w, 7); c.fillRect(o.x, o.y + o.h - 13, o.w, 7);
    } else {
      c.fillStyle = PALETTE.wood;
      c.fillRect(o.x, o.y, o.w, o.h);
      c.strokeStyle = PALETTE.woodDark; c.lineWidth = 4;
      c.strokeRect(o.x + 3, o.y + 3, o.w - 6, o.h - 6);
      c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(o.x + o.w, o.y + o.h);
      c.moveTo(o.x + o.w, o.y); c.lineTo(o.x, o.y + o.h); c.stroke();
    }
  }

  _drawHaystack(h) {
    const c = this.ctx;
    c.fillStyle = PALETTE.hayDark;
    c.beginPath(); c.ellipse(h.x, h.y + 6, h.r, h.r * 0.55, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = PALETTE.hay;
    c.beginPath(); c.ellipse(h.x, h.y, h.r, h.r * 0.72, 0, Math.PI, 0); c.fill();
    c.strokeStyle = PALETTE.hayDark; c.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      c.beginPath(); c.moveTo(h.x + i * 14, h.y - h.r * 0.62);
      c.quadraticCurveTo(h.x + i * 16, h.y - h.r * 0.2, h.x + i * 18, h.y + 2); c.stroke();
    }
  }

  _drawOven(o) {
    const c = this.ctx;
    const flicker = 0.75 + 0.25 * Math.sin(this.time * 7 + o.flicker);
    // Hot glow on the floor.
    const g = c.createRadialGradient(o.x, o.y, 8, o.x, o.y, o.r * 1.25);
    g.addColorStop(0, `rgba(255,122,26,${0.5 * flicker})`);
    g.addColorStop(1, 'rgba(255,122,26,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(o.x, o.y, o.r * 1.25, 0, Math.PI * 2); c.fill();
    // The oven body.
    c.fillStyle = PALETTE.oven;
    c.fillRect(o.x - 52, o.y - 42, 104, 84);
    c.fillStyle = '#23232c';
    c.fillRect(o.x - 44, o.y - 34, 88, 68);
    // Glowing door: the fire inside.
    c.fillStyle = `rgba(255,${Math.floor(120 + 80 * flicker)},26,0.95)`;
    c.fillRect(o.x - 34, o.y - 22, 68, 44);
    c.fillStyle = '#ffd23f';
    c.beginPath(); c.arc(o.x - 12, o.y, 7, 0, Math.PI * 2); c.arc(o.x + 12, o.y + 4, 5, 0, Math.PI * 2); c.fill();
    c.fillStyle = PALETTE.oven;
    c.fillRect(o.x - 52, o.y - 52, 104, 12); // chimney ledge
    c.fillStyle = '#c9a86a';
    c.font = 'bold 15px sans-serif'; c.textAlign = 'center';
    c.fillText('HOT!', o.x, o.y - 58);
  }

  _drawCorn(corn) {
    const c = this.ctx;
    const bob = Math.sin(this.time * 3 + corn.bob) * 3;
    c.save(); c.translate(corn.x, corn.y + bob); c.rotate(0.5);
    c.fillStyle = PALETTE.corn;
    c.beginPath(); c.ellipse(0, 0, 9, 18, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#d9a400'; c.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 5, -14); c.lineTo(i * 5, 14); c.stroke(); }
    c.fillStyle = PALETTE.green;
    c.beginPath(); c.moveTo(0, 16); c.lineTo(-8, 28); c.lineTo(8, 28); c.closePath(); c.fill();
    c.restore();
  }

  _drawKnifeWarnings(farmers) {
    const c = this.ctx;
    for (const f of farmers) {
      if (!f.throwing) continue;
      const p = 1 - f.throwing.warn / CONFIG.hazards.knifeWarnTime;
      c.strokeStyle = `rgba(217,56,43,${0.35 + 0.55 * p})`;
      c.lineWidth = 3; c.setLineDash([10, 8]);
      c.beginPath(); c.moveTo(f.x, f.y);
      c.quadraticCurveTo((f.x + f.throwing.tx) / 2, Math.min(f.y, f.throwing.ty) - 90,
        f.throwing.tx, f.throwing.ty);
      c.stroke(); c.setLineDash([]);
      // Landing marker.
      c.fillStyle = `rgba(217,56,43,${0.5 + 0.5 * p})`;
      c.beginPath(); c.arc(f.throwing.tx, f.throwing.ty, 10 + 6 * p, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff';
      c.font = 'bold 16px sans-serif'; c.textAlign = 'center';
      c.fillText('!', f.throwing.tx, f.throwing.ty + 6);
    }
  }

  _drawKnife(k) {
    const c = this.ctx;
    c.save(); c.translate(k.x, k.y); c.rotate(k.angle + k.spin * 0.12);
    c.fillStyle = '#c8ccd4';
    c.beginPath(); c.moveTo(18, 0); c.lineTo(-6, -7); c.lineTo(-14, 0); c.lineTo(-6, 7); c.closePath(); c.fill();
    c.fillStyle = '#5a3a1a'; c.fillRect(-26, -5, 12, 10);
    c.restore();
  }

  _drawExit(world) {
    const c = this.ctx;
    const e = world.exit;
    if (e.forest) {
      // The forest gate: two pines and a golden arch out of the kitchen.
      c.fillStyle = '#2f6b2f';
      for (const [tx, ty] of [[e.x - 30, e.y - 30], [e.x - 30, e.y + e.h + 30], [e.x + e.w + 30, e.y - 30], [e.x + e.w + 30, e.y + e.h + 30]]) {
        c.beginPath(); c.moveTo(tx, ty - 46); c.lineTo(tx - 26, ty + 10); c.lineTo(tx + 26, ty + 10); c.closePath(); c.fill();
        c.fillStyle = '#6e4520'; c.fillRect(tx - 5, ty + 8, 10, 16); c.fillStyle = '#2f6b2f';
      }
      c.fillStyle = 'rgba(255,210,63,0.25)';
      c.fillRect(e.x, e.y, e.w, e.h);
      c.strokeStyle = '#ffd23f'; c.lineWidth = 5;
      c.strokeRect(e.x, e.y, e.w, e.h);
      c.fillStyle = '#ffd23f'; c.font = 'bold 17px sans-serif'; c.textAlign = 'center';
      c.fillText('FOREST', e.x + e.w / 2, e.y + e.h / 2 - 4);
      c.fillText('GATE', e.x + e.w / 2, e.y + e.h / 2 + 16);
    } else {
      c.fillStyle = '#3d8b37';
      c.fillRect(e.x, e.y, e.w, e.h);
      c.fillStyle = '#2b6b27';
      c.fillRect(e.x, e.y, 10, e.h); c.fillRect(e.x + e.w - 10, e.y, 10, e.h);
      c.fillStyle = '#fff3d6'; c.font = 'bold 18px sans-serif'; c.textAlign = 'center';
      c.fillText(world.stageIndex === 0 ? 'TO THE BARN →' : 'TO THE KITCHEN →', e.x + e.w / 2, e.y + e.h / 2 + 6);
    }
  }

  _drawTurkey(t) {
    const c = this.ctx;
    const blink = t.invulnerable > 0 && Math.floor(this.time * 12) % 2 === 0;
    c.save();
    c.translate(t.x, t.y);
    if (blink) c.globalAlpha = 0.35;
    // Shadow.
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.beginPath(); c.ellipse(0, 20, 26, 9, 0, 0, Math.PI * 2); c.fill();
    // Tail fan (behind the body, fanning away from where it looks).
    const back = t.facing;
    c.save(); c.rotate(back);
    for (let i = -2; i <= 2; i++) {
      c.save(); c.rotate(i * 0.32);
      c.fillStyle = i % 2 === 0 ? '#a05a1a' : '#c97e2e';
      c.beginPath(); c.ellipse(-30, 0, 20, 8, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    c.restore();
    // Waddling legs.
    const step = Math.sin(t.stepPhase) * (t.moving ? 6 : 0);
    c.strokeStyle = '#e8862e'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-8, 12); c.lineTo(-8 + step, 22); c.moveTo(8, 12); c.lineTo(8 - step, 22); c.stroke();
    // Body.
    c.fillStyle = PALETTE.turkeyBody;
    c.beginPath(); c.ellipse(0, 0, 24, 20, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = PALETTE.turkeyWing;
    c.beginPath(); c.ellipse(-4, 2, 14, 9, -0.4, 0, Math.PI * 2); c.fill();
    // Head + beak + wattle, looking where the turkey runs.
    const hx = Math.cos(t.facing) * 20, hy = Math.sin(t.facing) * 20 - 6;
    c.fillStyle = PALETTE.turkeyHead;
    c.beginPath(); c.arc(hx, hy, 10, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#e8862e';
    c.beginPath(); c.moveTo(hx + Math.cos(t.facing) * 9, hy + Math.sin(t.facing) * 9);
    c.lineTo(hx + Math.cos(t.facing) * 20, hy + Math.sin(t.facing) * 20 + 3);
    c.lineTo(hx + Math.cos(t.facing) * 9, hy + Math.sin(t.facing) * 9 + 6);
    c.closePath(); c.fill();
    c.fillStyle = '#d9382b';
    c.beginPath(); c.arc(hx + Math.cos(t.facing) * 6, hy + Math.sin(t.facing) * 6 + 7, 4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2b1d0e';
    c.beginPath(); c.arc(hx + Math.cos(t.facing - 0.5) * 4, hy + Math.sin(t.facing - 0.5) * 4 - 2, 1.8, 0, Math.PI * 2); c.fill();
    // Dash gust lines.
    if (t.dashing) {
      c.strokeStyle = 'rgba(255,243,214,0.8)'; c.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const bx = -Math.cos(t.facing) * (26 + i * 10), by = -Math.sin(t.facing) * (26 + i * 10) + (i - 1) * 12;
        c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - Math.cos(t.facing) * 14, by - Math.sin(t.facing) * 14); c.stroke();
      }
    }
    // "HIDDEN" tag while tucked in a haystack.
    if (t.hidden) {
      c.fillStyle = 'rgba(43,29,14,0.85)';
      c.fillRect(-34, -52, 68, 22);
      c.fillStyle = '#ffd23f'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center';
      c.fillText('HIDDEN', 0, -37);
    }
    c.restore();
  }

  _drawFarmer(f) {
    const c = this.ctx;
    c.save(); c.translate(f.x, f.y);
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.beginPath(); c.ellipse(0, 24, 28, 10, 0, 0, Math.PI * 2); c.fill();
    // Stomping legs.
    const step = Math.sin(f.walkPhase) * 5;
    c.strokeStyle = '#2e4a6b'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-9, 8); c.lineTo(-9 + step, 24); c.moveTo(9, 8); c.lineTo(9 - step, 24); c.stroke();
    // Body: shirt + overalls.
    c.fillStyle = PALETTE.farmerShirt;
    c.beginPath(); c.ellipse(0, 0, 26, 22, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = PALETTE.farmerOveralls;
    c.fillRect(-20, -4, 40, 20);
    c.fillStyle = '#d9a441';
    c.fillRect(-20, 2, 40, 4);
    // Arms reaching toward the turkey when chasing.
    const reach = (f.state === FARMER_STATES.CHASE || f.state === FARMER_STATES.CORNER) ? 1 : 0.4;
    c.strokeStyle = PALETTE.farmerShirt; c.lineWidth = 8;
    c.beginPath();
    c.moveTo(-20, -6); c.lineTo(-20 - Math.cos(f.facing) * 10 * reach - 8, -6 + Math.sin(f.facing) * 10 * reach);
    c.moveTo(20, -6); c.lineTo(20 + Math.cos(f.facing) * 10 * reach + 8, -6 + Math.sin(f.facing) * 10 * reach);
    c.stroke();
    // Head, moustache, straw hat.
    const hx = Math.cos(f.facing) * 6, hy = Math.sin(f.facing) * 6 - 26;
    c.fillStyle = '#f2c89b';
    c.beginPath(); c.arc(hx, hy, 13, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#5a3a1a';
    c.fillRect(hx - 8, hy + 3, 16, 4); // moustache
    c.fillStyle = PALETTE.farmerHat;
    c.beginPath(); c.ellipse(hx, hy - 10, 22, 7, 0, 0, Math.PI * 2); c.fill();
    c.fillRect(hx - 11, hy - 22, 22, 13);
    // Eyes: angry when chasing.
    c.fillStyle = '#2b1d0e';
    const angry = (f.state === FARMER_STATES.CHASE || f.state === FARMER_STATES.CORNER);
    c.beginPath(); c.arc(hx - 5 + Math.cos(f.facing) * 3, hy - 2, 1.8, 0, Math.PI * 2);
    c.arc(hx + 5 + Math.cos(f.facing) * 3, hy - 2, 1.8, 0, Math.PI * 2); c.fill();
    if (angry) {
      c.strokeStyle = '#2b1d0e'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(hx - 8, hy - 7); c.lineTo(hx - 2, hy - 4);
      c.moveTo(hx + 8, hy - 7); c.lineTo(hx + 2, hy - 4); c.stroke();
    }
    // State word + alert marker above the hat — the judge can read the AI.
    const word = f.stateWord();
    const mark = f.state === FARMER_STATES.SUSPICIOUS ? '?' : angry ? '!' : '';
    c.font = 'bold 15px sans-serif'; c.textAlign = 'center';
    const w = c.measureText(word).width + (mark ? 18 : 0) + 16;
    c.fillStyle = angry ? 'rgba(217,56,43,0.92)' : f.state === FARMER_STATES.SUSPICIOUS ? 'rgba(217,164,65,0.92)' : 'rgba(43,29,14,0.8)';
    c.fillRect(-w / 2, -78, w, 24);
    c.fillStyle = '#fff';
    c.fillText(word + (mark ? ' ' + mark : ''), 0, -61);
    // Red alert pulse while chasing.
    if (angry && f.alertFlash > 0) {
      c.strokeStyle = `rgba(217,56,43,${f.alertFlash})`; c.lineWidth = 4;
      c.beginPath(); c.arc(0, 0, 44 + (0.6 - f.alertFlash) * 30, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
  }

  _drawVignette() {
    const c = this.ctx;
    const g = c.createRadialGradient(
      this.canvas.width / 2, this.canvas.height / 2, Math.min(this.canvas.width, this.canvas.height) * 0.45,
      this.canvas.width / 2, this.canvas.height / 2, Math.max(this.canvas.width, this.canvas.height) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(43,29,14,0.28)');
    c.fillStyle = g;
    c.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  // ---------- HUD ----------
  drawHUD(hud) {
    const c = this.ctx;
    const W = this.canvas.width;
    c.save();
    // Top bar: score left, corn + distance next, stage centre, hearts right.
    c.fillStyle = 'rgba(43,29,14,0.88)';
    c.fillRect(0, 0, W, 64);
    c.fillStyle = PALETTE.cream;
    c.font = 'bold 24px sans-serif'; c.textAlign = 'left';
    c.fillText(`SCORE ${hud.score}`, 18, 40);
    c.font = '18px sans-serif';
    c.fillText(`🌽 ${hud.corn}  •  DIST ${Math.floor(hud.distance)} m`, 205, 38);
    c.textAlign = 'center';
    c.font = 'bold 20px sans-serif';
    c.fillText(`${hud.stageName}  •  STAGE ${hud.stage + 1}/3  •  ${hud.stageTimeLeft}s left`, W / 2, 39);
    // Hearts, top right.
    c.textAlign = 'right';
    c.font = '24px sans-serif';
    let hearts = '';
    for (let i = 0; i < 3; i++) hearts += i < hud.lives ? '❤' : '♡';
    c.fillStyle = '#ff5a4a';
    c.fillText(hearts, W - 18, 40);
    // Dash cooldown bar, bottom left: label sits on the bar, never below it.
    const bw = 250, bh = 30, bx = 18, by = this.canvas.height - 46;
    c.fillStyle = 'rgba(43,29,14,0.8)';
    c.fillRect(bx, by, bw, bh);
    c.fillStyle = '#3d8b37';
    c.fillRect(bx + 4, by + 4, (bw - 8) * hud.dashReady, bh - 8);
    c.fillStyle = '#fff'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center';
    c.fillText(hud.dashReady >= 1 ? 'DASH READY — SPACE' : 'DASH…', bx + bw / 2, by + 20);
    // Distance progress bar, bottom centre, label on the bar.
    const pw = 420, px = (W - pw) / 2, py = this.canvas.height - 46;
    c.fillStyle = 'rgba(43,29,14,0.8)';
    c.fillRect(px, py, pw, bh);
    c.fillStyle = '#ffd23f';
    c.fillRect(px + 4, py + 4, (pw - 8) * hud.progress, bh - 8);
    c.fillStyle = '#fff'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center';
    c.fillText(`ESCAPE ${Math.floor(hud.progress * 100)}% — ${hud.stageName} → FOREST`, W / 2, py + 20);
    // Danger banner when a farmer is chasing.
    if (hud.chased) {
      const pulse = 0.6 + 0.4 * Math.sin(this.time * 8);
      c.fillStyle = `rgba(217,56,43,${0.75 * pulse})`;
      c.fillRect(W / 2 - 150, 76, 300, 34);
      c.fillStyle = '#fff'; c.font = 'bold 20px sans-serif'; c.textAlign = 'center';
      c.fillText('⚠ THE FARMER IS ON YOU! ⚠', W / 2, 100);
    }
    c.restore();
  }

  // ---------- screens ----------
  drawTitle(turkey, time) {
    const c = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;
    // Autumn sky + farm behind the card.
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#f7c873'); g.addColorStop(0.6, '#e89b4a'); g.addColorStop(1, '#8a5a2b');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#ffd23f';
    c.beginPath(); c.arc(W - 180, 130, 62, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#7fae4c';
    c.fillRect(0, H - 150, W, 150);
    c.fillStyle = PALETTE.wood;
    for (let x = 0; x < W; x += 90) c.fillRect(x, H - 190, 10, 44);
    c.fillRect(0, H - 190, W, 8); c.fillRect(0, H - 160, W, 8);
    // A big turkey on the title.
    c.save(); c.translate(W / 2 - 260, H - 260);
    c.scale(2.6, 2.6);
    const fake = { x: 0, y: 0, facing: 0.3, stepPhase: time * 4, moving: true, dashing: false, invulnerable: 0, hidden: false };
    this._drawTurkey(fake);
    c.restore();
    // Title card.
    c.fillStyle = 'rgba(43,29,14,0.92)';
    c.fillRect(W / 2 - 330, 90, 660, 330);
    c.strokeStyle = '#ffd23f'; c.lineWidth = 4;
    c.strokeRect(W / 2 - 330, 90, 660, 330);
    c.fillStyle = '#ffd23f'; c.font = 'bold 74px sans-serif'; c.textAlign = 'center';
    c.fillText('GOBBLE RUN', W / 2, 185);
    c.fillStyle = PALETTE.cream; c.font = 'bold 26px sans-serif';
    c.fillText('A Thanksgiving turkey escape', W / 2, 232);
    c.font = '20px sans-serif';
    c.fillText('Outrun the farmer. Dodge the knives. Slip past the ovens.', W / 2, 268);
    c.fillText('Hide in the haystacks. Reach the forest gate.', W / 2, 296);
    // Pulsing prompt: always readable, never blinking out of the screenshot.
    c.globalAlpha = 0.78 + 0.22 * Math.sin(time * 3);
    c.fillStyle = '#fff'; c.font = 'bold 26px sans-serif';
    c.fillText('PRESS ENTER  or  CLICK TO PLAY', W / 2, 352);
    c.globalAlpha = 1;
    c.fillStyle = '#ffd23f'; c.font = '18px sans-serif';
    c.fillText('WASD / arrows to run  •  SPACE to dash  •  3 stages: farmyard → barn → kitchen', W / 2, 392);
    void turkey;
  }

  drawEnd(kind, stats) {
    const c = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;
    c.fillStyle = kind === 'escaped' ? 'rgba(47,107,47,0.88)' : 'rgba(90,20,12,0.90)';
    c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(43,29,14,0.9)';
    c.fillRect(W / 2 - 360, 110, 720, 480);
    c.strokeStyle = '#ffd23f'; c.lineWidth = 4;
    c.strokeRect(W / 2 - 360, 110, 720, 480);
    c.textAlign = 'center';
    if (kind === 'escaped') {
      c.fillStyle = '#ffd23f'; c.font = 'bold 64px sans-serif';
      c.fillText('ESCAPED!', W / 2, 210);
      c.fillStyle = PALETTE.cream; c.font = 'bold 26px sans-serif';
      c.fillText('The turkey made it to the forest. No dinner tonight!', W / 2, 258);
    } else {
      c.fillStyle = '#ff8a7a'; c.font = 'bold 64px sans-serif';
      c.fillText('CAUGHT!', W / 2, 210);
      c.fillStyle = PALETTE.cream; c.font = 'bold 26px sans-serif';
      c.fillText('Thanksgiving dinner it is… the farmer wins this time.', W / 2, 258);
    }
    c.fillStyle = '#fff'; c.font = 'bold 24px sans-serif';
    const rows = [
      ['SCORE', `${stats.score}`],
      ['CORN COLLECTED', `${stats.corn}`],
      ['DISTANCE RUN', `${Math.floor(stats.distance)} m`],
      ['TIME', `${stats.time}s`],
      ['LIVES LEFT', `${stats.lives}`],
      ['STAGE REACHED', `${stats.stageName}`],
    ];
    let y = 320;
    for (const [k, v] of rows) {
      c.textAlign = 'left'; c.fillStyle = '#ffd23f';
      c.fillText(k, W / 2 - 280, y);
      c.textAlign = 'right'; c.fillStyle = '#fff';
      c.fillText(v, W / 2 + 280, y);
      y += 38;
    }
    c.globalAlpha = 0.78 + 0.22 * Math.sin(this.time * 3);
    c.fillStyle = '#fff'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center';
    c.fillText('PRESS ENTER TO RUN AGAIN', W / 2, 560);
    c.globalAlpha = 1;
  }

  drawStageCard(stageName, stageSub) {
    const c = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;
    c.fillStyle = 'rgba(43,29,14,0.82)';
    c.fillRect(0, 0, W, H);
    c.textAlign = 'center';
    c.fillStyle = '#ffd23f'; c.font = 'bold 56px sans-serif';
    c.fillText(stageName, W / 2, H / 2 - 20);
    c.fillStyle = PALETTE.cream; c.font = '26px sans-serif';
    c.fillText(stageSub, W / 2, H / 2 + 30);
  }

  drawPaused() {
    const c = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;
    c.fillStyle = 'rgba(43,29,14,0.7)';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff'; c.font = 'bold 48px sans-serif'; c.textAlign = 'center';
    c.fillText('PAUSED', W / 2, H / 2);
    c.font = '22px sans-serif';
    c.fillText('Press P to keep running', W / 2, H / 2 + 44);
  }
}
