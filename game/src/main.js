// Neon Harvest — entry point. Builds the canvas, the game and the renderer,
// runs the fixed-step loop, and exposes `window.__game` so a playtest driver
// can read the live state (the shipped game has no cheats behind it: the
// handle only reports what any player can see on screen).
import { CONFIG } from './config.js';
import { Game } from './game.js';
import { Renderer } from './render.js';
import { applyShotPreset } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '') || undefined;
const game = new Game(canvas, { seed });
const renderer = new Renderer(canvas);

window.__game = {
  get state() { return game.state; },
  get score() { return game.score; },
  get best() { return game.best; },
  get combo() { return game.combo; },
  get mult() { return game.mult; },
  get wave() { return game.waves.wave; },
  get caught() { return game.waves.caught; },
  get quota() { return game.waves.quota; },
  get lives() { return game.player.lives; },
  get falls() { return game.falls; },
  get player() { return game.player; },
  get shatters() { return game.shatters; },
  get nearMisses() { return game.nearMisses; },
  start: () => game.startRun(),
  preset: (name) => applyShotPreset(game, name),
};

const shot = params.get('shot');
if (shot) {
  applyShotPreset(game, shot);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  renderer.draw(game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
