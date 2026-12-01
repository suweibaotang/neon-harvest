// Neon Harvest — tuning constants. One place for every number the
// designer touches: speeds, spawn rates, scoring and wave growth.
export const CONFIG = {
  width: 1280,
  height: 720,
  // The drone flies in the lower two thirds; the top strip is the HUD.
  hudHeight: 84,
  floorY: 700,

  player: {
    radius: 22,
    accel: 2600,
    maxSpeed: 560,
    friction: 0.86,
    dashSpeed: 1150,
    dashTime: 0.16,
    dashCooldown: 1.4,
    dashInvuln: 0.38,
    startLives: 3,
    maxLives: 3,
  },

  // Falling things. Spores are the harvest, meteors are the threat.
  spore: {
    radius: 13,
    baseFall: 120,
    fallPerWave: 16,
    score: 10,
    goldScore: 50,
    goldChance: 0.09,
    heartChance: 0.02,
  },
  meteor: {
    radius: 20,
    baseFall: 170,
    fallPerWave: 24,
    shatterScore: 25,
    nearMissRadius: 34,
    nearMissScore: 5,
  },

  combo: {
    perLevel: 8, // catches needed per multiplier level
    maxMult: 5,
  },

  // A wave ends when the harvest quota is met; the next wave is faster.
  wave: {
    baseQuota: 8,
    quotaPerWave: 4,
    baseInterval: 0.95, // seconds between spawns at wave 1
    minInterval: 0.34,
    intervalPerWave: 0.06,
    baseMeteorShare: 0.16, // share of spawns that are meteors
    meteorPerWave: 0.045,
    maxMeteorShare: 0.48,
    windFromWave: 3, // sideways gusts start here
    clearBonus: 100, // times the wave number
  },

  particles: {
    catchBurst: 14,
    shatterBurst: 22,
    hitBurst: 30,
  },
};

export const COLORS = {
  skyTop: '#0b1030',
  skyBottom: '#1b0f3a',
  star: '#cfe6ff',
  spore: '#3df2c8',
  sporeCore: '#eafff8',
  gold: '#ffd94d',
  goldCore: '#fff7d6',
  heart: '#ff5d8f',
  meteor: '#ff4d5e',
  meteorCore: '#ff9a3d',
  player: '#7ee7ff',
  playerCore: '#ffffff',
  hudText: '#eaf6ff',
  hudDim: '#8fa8c8',
  danger: '#ff5d6c',
  banner: '#ffd94d',
};
