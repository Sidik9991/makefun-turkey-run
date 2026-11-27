// Gobble Run — tuning: every number that shapes how the escape feels.
// One place to tune speed, danger and fairness; the game reads these, never
// hard-codes them elsewhere.
export const CONFIG = {
  view: { width: 1280, height: 800 },
  world: { width: 2200, height: 1500 },

  turkey: {
    radius: 22,
    walkSpeed: 300,          // px per second
    dashSpeed: 760,          // px per second while dashing
    dashTime: 0.22,          // seconds of burst
    dashCooldown: 1.2,       // seconds before the next dash
    accel: 2600,
    friction: 2200,
  },

  farmer: {
    radius: 26,
    patrolSpeed: 130,
    searchSpeed: 175,
    chaseSpeed: 268,         // just under the turkey's walk speed: escape is fair
    cornerSpeed: 295,        // cornering is the scare moment, still dashable
    sightRange: 330,         // how far the farmer spots the turkey
    sightCone: 0.62,         // half-angle of the view cone (radians)
    hearingRange: 190,       // dashing is loud: the farmer hears it
    catchRange: 40,          // closer than this and the turkey is caught
    suspiciousTime: 0.9,     // seconds of "?" before the chase starts
    searchTime: 3.2,         // seconds hunting the last seen spot
    throwCooldown: 2.6,      // seconds between thrown carving knives
    throwRange: 420,
  },

  hazards: {
    ovenRadius: 74,          // glowing hot zone around each oven
    ovenDamageTick: 1.0,     // seconds between oven burns (costs a heart on touch)
    knifeSpeed: 520,
    knifeWarnTime: 0.55,     // telegraph arc shown before the knife flies
  },

  stages: [
    { name: 'FARMYARD', sub: 'Stage 1 — slip past the farmer', ovens: 1, knives: 1, corn: 8, haystacks: 4, farmerCount: 1 },
    { name: 'BARN', sub: 'Stage 2 — the barn is watching', ovens: 1, knives: 1, corn: 10, haystacks: 5, farmerCount: 1 },
    { name: 'KITCHEN', sub: 'Stage 3 — past the ovens, out the gate', ovens: 3, knives: 2, corn: 12, haystacks: 3, farmerCount: 2 },
  ],

  scoring: { corn: 10, stageBonus: 250, escapeBonus: 500, caughtPenalty: 0 },
  lives: 3,
  invulnerableTime: 2.0,     // seconds of safety after being caught
  stageTimeLimit: 90,        // seconds before the farmer's patience runs out
};
