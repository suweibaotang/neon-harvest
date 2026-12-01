// Neon Harvest — screenshot presets. `?shot=<name>&seed=<n>` stages a real,
// running game state (the same code paths as live play) so the screenshots
// in screenshots/ are true renders of the game: a mid-action cover, an
// early wave, a late-wave frenzy, and the game-over screen. shots.json
// records which preset produced each image.
import { CONFIG } from './config.js';
import { STATES } from './game.js';
import { spawnFall, burst } from './entities.js';

function scatter(game, spec) {
  // spec: [kind, count, yMin, yMax]
  for (const [kind, count, yMin, yMax] of spec) {
    for (let i = 0; i < count; i++) {
      const f = spawnFall(game.rng, game.waves.wave, kind);
      f.y = yMin + game.rng() * (yMax - yMin);
      f.x = 60 + game.rng() * (CONFIG.width - 120);
      // Stage it high enough that it cannot hit the ground (and reset the
      // combo with a COMBO LOST popup) before the screenshot is taken.
      const latestY = CONFIG.height - 10 - f.vy * 2.4;
      if (f.y > latestY) f.y = Math.max(-20, latestY);
      game.falls.push(f);
    }
  }
}

export function applyShotPreset(game, name) {
  game.sounds.ensure();
  game.state = STATES.PLAYING;
  game.player.lives = 3;
  game.waves.reset(1);
  game.falls = [];
  game.particles = [];
  game.popups = [];
  game.player.x = CONFIG.width / 2;
  game.player.y = 520;
  game.player.vx = 120;
  game.player.vy = 0;

  if (name === 'cover') {
    game.waves.reset(2);
    game.waves.caught = 5;
    game.score = 1240;
    game.combo = 12;
    game.mult = game.comboMult();
    game.player.x = 620;
    game.player.y = 500;
    scatter(game, [
      ['spore', 9, 120, 480],
      ['gold', 2, 180, 380],
      ['meteor', 4, 130, 420],
    ]);
    burst(game.particles, 560, 470, '#3df2c8', 16, 220);
    game.popups.push({ x: 560, y: 430, text: '+20', color: '#eaf6ff', life: 0.9, maxLife: 0.9 });
  } else if (name === 'play') {
    game.waves.reset(1);
    game.waves.caught = 3;
    game.score = 320;
    game.combo = 4;
    game.mult = game.comboMult();
    game.player.x = 480;
    game.player.y = 540;
    scatter(game, [
      ['spore', 6, 140, 420],
      ['meteor', 2, 150, 350],
    ]);
    burst(game.particles, 430, 500, '#3df2c8', 10, 180);
  } else if (name === 'frenzy') {
    game.waves.reset(4);
    game.waves.caught = 9;
    game.score = 4860;
    game.combo = 25;
    game.mult = game.comboMult();
    game.player.x = 700;
    game.player.y = 480;
    game.player.dashTime = 0.1;
    game.player.invuln = 0.3;
    game.waves.wind = 55;
    scatter(game, [
      ['spore', 10, 110, 460],
      ['gold', 3, 140, 360],
      ['meteor', 7, 120, 440],
      ['heart', 1, 200, 300],
    ]);
    burst(game.particles, 700, 450, '#7ee7ff', 14, 240);
    burst(game.particles, 620, 380, '#ff9a3d', 18, 260);
    game.popups.push({ x: 620, y: 350, text: 'SHATTER +25', color: '#ffd94d', life: 0.9, maxLife: 0.9 });
    game.popups.push({ x: 780, y: 420, text: 'CLOSE! +5', color: '#8fa8c8', life: 0.9, maxLife: 0.9 });
  } else if (name === 'end') {
    game.waves.reset(5);
    game.waves.caught = 2;
    game.score = 5320;
    game.best = 5320;
    game.combo = 0;
    game.mult = 1;
    game.shatters = 11;
    game.nearMisses = 23;
    game.player.lives = 0;
    game.player.x = 640;
    game.player.y = 520;
    scatter(game, [
      ['spore', 5, 130, 400],
      ['meteor', 3, 150, 380],
    ]);
    burst(game.particles, 640, 520, '#7ee7ff', 30, 300);
    game.state = STATES.GAMEOVER;
  } else {
    return false;
  }
  return true;
}
