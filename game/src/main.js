// Gobble Run — main: the conductor. States (title / stage card / playing /
// paused / caught / escaped), the HUD numbers, the game loop, the ?shot=
// staging hooks the screenshots use, and the window.__game handle.
import { CONFIG } from './config.js';
import { makeRng } from './random.js';
import { Input } from './input.js';
import { World } from './world.js';
import { Turkey } from './turkey.js';
import { Farmer, FARMER_STATES } from './farmer.js';
import { Hazards } from './hazards.js';
import { Renderer } from './render.js';
import { AudioEngine } from './audio.js';
import { stageScene } from './shots.js';

export const STATES = {
  TITLE: 'title',
  CARD: 'card',
  PLAYING: 'playing',
  PAUSED: 'paused',
  CAUGHT: 'caught',
  ESCAPED: 'escaped',
};

const params = new URLSearchParams(window.location.search);
const SEED = Number(params.get('seed') || '20261127');
const SHOT = params.get('shot') || '';

window.__errors = [];
window.addEventListener('error', (e) => window.__errors.push(String(e.message || e.error)));

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const renderer = new Renderer(canvas);
const input = new Input(canvas);
const audio = new AudioEngine();
input.onFirstGesture = () => audio.unlock();

function fitCanvas() {
  renderer.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

class Game {
  constructor() {
    this.state = STATES.TITLE;
    this.stateTime = 0;
    this.score = 0;
    this.cornTotal = 0;
    this.lives = CONFIG.lives;
    this.distance = 0;
    this.totalTime = 0;
    this.stageTime = 0;
    this.stageIndex = 0;
    this.world = new World(SEED);
    this.turkey = new Turkey(this.world);
    this.farmers = this.world.farmerSpawns.map((s, i) => new Farmer(s.x, s.y, i));
    this.hazards = new Hazards();
    this.chased = false;
    this.rng = makeRng(SEED);
    this._stepAcc = 0;
    this._shotApplied = false;
    this.endStats = null;
  }

  startRun() {
    this.score = 0; this.cornTotal = 0;
    this.lives = CONFIG.lives;
    this.distance = 0; this.totalTime = 0;
    this.stageIndex = 0;
    this.world = new World(SEED);
    this.turkey = new Turkey(this.world);
    this.farmers = this.world.farmerSpawns.map((s, i) => new Farmer(s.x, s.y, i));
    this.hazards = new Hazards();
    this._showCard();
  }

  _showCard() {
    this.state = STATES.CARD;
    this.stateTime = 0;
    this.stageTime = 0;
    const stage = CONFIG.stages[this.stageIndex];
    statusEl.textContent = `${stage.name}: ${stage.sub}`;
  }

  _startStage() {
    this.state = STATES.PLAYING;
    this.stateTime = 0;
  }

  _endRun(kind) {
    this.state = kind === 'escaped' ? STATES.ESCAPED : STATES.CAUGHT;
    this.stateTime = 0;
    this.endStats = {
      score: this.score,
      corn: this.cornTotal,
      distance: this.distance,
      time: Math.floor(this.totalTime),
      lives: this.lives,
      stageName: CONFIG.stages[this.stageIndex].name,
    };
    if (kind === 'escaped') audio.escape();
    statusEl.textContent = kind === 'escaped'
      ? `Escaped! Score ${this.score}.`
      : `Caught! Score ${this.score}. Press Enter to run again.`;
  }

  _nextStage() {
    this.score += CONFIG.scoring.stageBonus;
    audio.stageClear();
    this.stageIndex++;
    if (this.stageIndex >= CONFIG.stages.length) {
      this.score += CONFIG.scoring.escapeBonus;
      this._endRun('escaped');
      return;
    }
    this.world.buildStage(this.stageIndex);
    this.turkey.reset(this.world);
    this.farmers = this.world.farmerSpawns.map((s, i) => new Farmer(s.x, s.y, i));
    this.hazards.reset();
    this._showCard();
  }

  _onCaught() {
    audio.caught();
    this.lives--;
    if (this.lives <= 0) {
      this._endRun('caught');
      return;
    }
    this.turkey.caught(this.world);
    for (const f of this.farmers) { f.suspicion = 0; f._enter(FARMER_STATES.PATROL); }
    this.hazards.reset();
    statusEl.textContent = `Caught! ${this.lives} ${this.lives === 1 ? 'life' : 'lives'} left — run!`;
  }

  update(dt) {
    this.stateTime += dt;
    if (this.state === STATES.TITLE) {
      if (input.confirmPressed() || input.consumeClick()) this.startRun();
      return;
    }
    if (this.state === STATES.CARD) {
      if (this.stateTime > 1.6 || input.confirmPressed()) this._startStage();
      return;
    }
    if (this.state === STATES.PAUSED) {
      if (input.pressed.has('KeyP') || input.confirmPressed()) this.state = STATES.PLAYING;
      return;
    }
    if (this.state === STATES.CAUGHT || this.state === STATES.ESCAPED) {
      if (this.stateTime > 0.8 && input.confirmPressed()) this.startRun();
      return;
    }
    if (this.state !== STATES.PLAYING) return;

    // Playing.
    if (input.pressed.has('KeyP')) { this.state = STATES.PAUSED; this.stateTime = 0; return; }
    this.totalTime += dt;
    this.stageTime += dt;

    const prevX = this.turkey.x, prevY = this.turkey.y;
    const collected = this.turkey.update(dt, input, this.world);
    if (collected > 0) {
      this.score += collected * CONFIG.scoring.corn;
      this.cornTotal += collected;
      audio.gobble();
    }
    this.distance += Math.hypot(this.turkey.x - prevX, this.turkey.y - prevY) / 40; // metres, roughly
    if (this.turkey.moving) {
      this._stepAcc += dt;
      if (this._stepAcc > 0.28) { this._stepAcc = 0; audio.step(); }
    }
    if (this.turkey.dashing && this.turkey.dashTime > CONFIG.turkey.dashTime - 0.02) audio.dash();

    // Farmer AI; knives fly out through the hazards module.
    const canThrow = CONFIG.stages[this.stageIndex].knives > 0;
    let throwCount = 0;
    for (const f of this.farmers) {
      const wasChase = f.state === FARMER_STATES.CHASE || f.state === FARMER_STATES.CORNER;
      f.update(dt, this.turkey, this.world, (shot) => {
        if (canThrow && throwCount < CONFIG.stages[this.stageIndex].knives) {
          throwCount++;
          this.hazards.throwKnife({ x: shot.x, y: shot.y }, { x: shot.tx, y: shot.ty });
          audio.whoosh();
        }
      });
      const nowChase = f.state === FARMER_STATES.CHASE || f.state === FARMER_STATES.CORNER;
      if (nowChase && !wasChase) audio.alert();
      if (f.catches(this.turkey)) { this._onCaught(); return; }
    }
    this.chased = this.farmers.some(f => f.state === FARMER_STATES.CHASE || f.state === FARMER_STATES.CORNER);

    // Ovens and knives.
    const hits = this.hazards.update(dt, this.turkey, this.world);
    if (hits.knife || hits.oven) { this._onCaught(); return; }

    // Stage timer: dawdling makes the farmer impatient (he starts searching).
    if (this.stageTime > CONFIG.stageTimeLimit) {
      for (const f of this.farmers) {
        if (f.state === FARMER_STATES.PATROL) { f.lastSeen = { x: this.turkey.x, y: this.turkey.y }; f.suspicion = 1; }
      }
      this.stageTime = 0;
    }

    // Reached the exit?
    if (this.world.atExit(this.turkey.x, this.turkey.y)) this._nextStage();
  }

  render() {
    renderer.time += 1 / 60;
    if (this.state === STATES.TITLE) {
      renderer.drawTitle(this.turkey, renderer.time);
      return;
    }
    renderer.follow(this.turkey.x, this.turkey.y);
    renderer.drawWorld(this.world, this.turkey, this.farmers, this.hazards, this.stageTime);
    if (this.state === STATES.PLAYING || this.state === STATES.PAUSED) {
      renderer.drawHUD(this._hud());
    }
    if (this.state === STATES.CARD) {
      const s = CONFIG.stages[this.stageIndex];
      renderer.drawStageCard(s.name, s.sub);
    }
    if (this.state === STATES.PAUSED) renderer.drawPaused();
    if ((this.state === STATES.CAUGHT || this.state === STATES.ESCAPED) && this.endStats) {
      renderer.drawEnd(this.state === STATES.ESCAPED ? 'escaped' : 'caught', this.endStats);
    }
  }

  _hud() {
    const stage = CONFIG.stages[this.stageIndex];
    return {
      score: this.score,
      corn: this.cornTotal,
      distance: this.distance,
      lives: this.lives,
      stage: this.stageIndex,
      stageName: stage.name,
      stageSub: stage.sub,
      stageTimeLeft: Math.max(0, Math.ceil(CONFIG.stageTimeLimit - this.stageTime)),
      dashReady: 1 - Math.max(0, this.turkey.dashCooldown) / CONFIG.turkey.dashCooldown,
      progress: (this.stageIndex + this._stageProgress()) / CONFIG.stages.length,
      chased: this.chased,
    };
  }

  _stageProgress() {
    // Fraction of the way from spawn to exit, for the progress bar.
    const e = this.world.exit;
    const d0 = Math.hypot(e.x - this.world.spawn.x, e.y - this.world.spawn.y);
    const d = Math.hypot(e.x - this.turkey.x, e.y - this.turkey.y);
    return Math.max(0, Math.min(1, 1 - d / Math.max(1, d0)));
  }

  // Handle for the screenshot tooling and the play-test.
  stateName() {
    return this.state;
  }
}

const game = new Game();
game.input = input; // handle for play-testing: read keys / movement live
window.__game = game;

function applyShot() {
  if (!SHOT || game._shotApplied) return;
  game._shotApplied = true;
  stageScene(game, SHOT);
  // A staged scene is a posed render of the game's own state: freeze the
  // simulation so the chase, the knife and the dash hold still for the
  // shutter (the live game, without ?shot=, always runs). Animation time
  // still advances, so ovens flicker and the alert pulse beats.
  game.shotFrozen = true;
  window.__shotReady = true;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  applyShot();
  try {
    if (!game.shotFrozen) game.update(dt);
    game.render();
  } catch (e) {
    window.__errors.push(String(e && e.message || e));
  }
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
