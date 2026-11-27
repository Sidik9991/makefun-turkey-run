// Gobble Run — staged scenes: the ?shot= hooks the screenshot sheet uses.
// Each scene sets a fixed, lively state through the game's own paths (no
// mock-ups): a real chase, a real kitchen, a real escape.
import { CONFIG } from './config.js';
import { STATES } from './main.js';
import { Farmer, FARMER_STATES } from './farmer.js';

// Shared helper: put the game into a playing stage with a set scene.
function playStage(game, stageIndex, setup) {
  game.stageIndex = stageIndex;
  game.world.buildStage(stageIndex);
  game.turkey.reset(game.world);
  game.farmers = game.world.farmerSpawns.map((s, i) => new Farmer(s.x, s.y, i));
  game.hazards.reset();
  game.state = STATES.PLAYING;
  game.stateTime = 1;
  setup(game);
}

export function stageScene(game, shot) {
  const W = CONFIG.world.width, H = CONFIG.world.height;
  switch (shot) {
    case 'title': {
      game.state = STATES.TITLE;
      game.stateTime = 0.5;
      break;
    }
    case 'play-farmyard': {
      // Cover: mid-dash in the farmyard, farmer right behind, a knife in
      // flight, an oven glow nearby, corn half-collected, HUD live.
      playStage(game, 0, (g) => {
        g.turkey.x = 980; g.turkey.y = 760;
        g.turkey.facing = -0.5;
        g.turkey.dashing = true; g.turkey.dashTime = 0.18; g.turkey.dashCooldown = 0.4;
        g.turkey.vx = 500; g.turkey.vy = -260;
        g.score = 340; g.cornTotal = 6; g.distance = 412; g.totalTime = 38;
        g.stageTime = 24;
        const f = g.farmers[0];
        f.x = 860; f.y = 880; f.facing = -0.5;
        f.state = FARMER_STATES.CHASE; f.stateTime = 1.4; f.alertFlash = 0.5;
        f.lastSeen = { x: g.turkey.x, y: g.turkey.y };
        // A knife already in the air on a telegraphed arc toward the turkey.
        g.hazards.throwKnife({ x: 820, y: 700 }, { x: g.turkey.x + 40, y: g.turkey.y - 20 });
        const k = g.hazards.knives[0];
        k.x = 920; k.y = 730;
        // The farmyard's outdoor oven, glowing in the top of the frame.
        g.world.ovens[0] = { x: 1250, y: 560, r: CONFIG.hazards.ovenRadius, flicker: 1 };
        // A haystack and corn near the action so the scene reads as a farm.
        g.world.haystacks[0] = { x: 1150, y: 980, r: 52 };
        g.world.corn[0] = { x: 1080, y: 700, taken: false, bob: 0 };
        g.world.corn[1] = { x: 880, y: 640, taken: false, bob: 1 };
      });
      break;
    }
    case 'play-kitchen': {
      // Kitchen: two farmers cornering, knives flying, ovens glowing.
      playStage(game, 2, (g) => {
        g.turkey.x = 1180; g.turkey.y = 780;
        g.turkey.facing = 0.6;
        g.turkey.dashing = false;
        g.score = 1120; g.cornTotal = 19; g.distance = 1240; g.totalTime = 132;
        g.stageTime = 41;
        const [f1, f2] = g.farmers;
        f1.x = 1000; f1.y = 640; f1.facing = 0.6;
        f1.state = FARMER_STATES.CORNER; f1.stateTime = 0.8; f1.alertFlash = 0.55;
        f1.lastSeen = { x: g.turkey.x, y: g.turkey.y };
        f2.x = 1360; f2.y = 960; f2.facing = Math.PI - 0.5;
        f2.state = FARMER_STATES.CHASE; f2.stateTime = 2.1; f2.alertFlash = 0.4;
        f2.lastSeen = { x: g.turkey.x, y: g.turkey.y };
        g.hazards.throwKnife({ x: 960, y: 600 }, { x: g.turkey.x, y: g.turkey.y });
        g.hazards.knives[0].x = 1080; g.hazards.knives[0].y = 700;
        g.hazards.throwKnife({ x: 1400, y: 900 }, { x: g.turkey.x + 30, y: g.turkey.y + 40 });
        g.hazards.knives[1].x = 1300; g.hazards.knives[1].y = 850;
        // Ovens front and centre of the frame.
        g.world.ovens[0] = { x: 900, y: 900, r: CONFIG.hazards.ovenRadius, flicker: 0 };
        g.world.ovens[1] = { x: 1450, y: 620, r: CONFIG.hazards.ovenRadius, flicker: 3 };
        g.world.corn[0] = { x: 1120, y: 900, taken: false, bob: 0 };
      });
      break;
    }
    case 'escaped': {
      // End screen: the turkey reached the forest gate with stats to show.
      game.stageIndex = 2;
      game.world.buildStage(2);
      game.turkey.reset(game.world);
      game.turkey.x = CONFIG.world.width - 160; game.turkey.y = H / 2;
      game.score = 1870; game.cornTotal = 24; game.distance = 1684; game.totalTime = 214;
      game.lives = 2;
      game.endStats = {
        score: 1870, corn: 24, distance: 1684, time: 214, lives: 2, stageName: 'KITCHEN',
      };
      game.state = STATES.ESCAPED;
      game.stateTime = 1.2;
      break;
    }
    case 'caught': {
      game.endStats = {
        score: 640, corn: 11, distance: 720, time: 96, lives: 0, stageName: 'BARN',
      };
      game.state = STATES.CAUGHT;
      game.stateTime = 1.2;
      break;
    }
    default: {
      // Unknown ?shot=: leave the title up rather than crashing.
      game.state = STATES.TITLE;
    }
  }
  void W; void H;
}
