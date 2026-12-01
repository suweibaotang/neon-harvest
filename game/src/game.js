// Neon Harvest — the game itself: state machine, scoring, collisions and
// the rules that make a catch worth more than a dodge. The renderer draws
// whatever state this holds; the loop in main.js just calls update + draw.
import { CONFIG } from './config.js';
import { makeRng, clamp } from './random.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import {
  makePlayer, spawnFall, updateFall, burst, updateParticles,
  makePopup, updatePopups, makeStars, updateStars,
} from './entities.js';
import { WaveDirector } from './waves.js';

export const STATES = {
  TITLE: 'title',
  PLAYING: 'playing',
  WAVE_CLEAR: 'waveclear',
  GAMEOVER: 'gameover',
  PAUSED: 'paused',
};

export class Game {
  constructor(canvas, opts) {
    this.canvas = canvas;
    this.opts = opts || {};
    this.rng = makeRng(this.opts.seed ?? ((Date.now() % 2147483647) + 1));
    this.input = new Input(canvas);
    this.sounds = new SoundBank();
    this.state = STATES.TITLE;
    this.prevState = STATES.TITLE;
    this.player = makePlayer();
    this.falls = [];
    this.particles = [];
    this.popups = [];
    this.stars = makeStars(this.rng);
    this.waves = new WaveDirector(this.rng);
    this.score = 0;
    this.best = 0;
    this.combo = 0;
    this.mult = 1;
    this.shake = 0;
    this.time = 0;
    this.elapsed = 0;
    this.deaths = 0;
    this.nearMisses = 0;
    this.shatters = 0;
    this.attractTimer = 0;
    this.flash = 0;
  }

  get multLabel() {
    return `x${this.mult}`;
  }

  startRun() {
    this.player = makePlayer();
    this.falls = [];
    this.particles = [];
    this.popups = [];
    this.waves.reset(1);
    this.score = 0;
    this.combo = 0;
    this.mult = 1;
    this.shake = 0;
    this.elapsed = 0;
    this.deaths = 0;
    this.nearMisses = 0;
    this.shatters = 0;
    this.state = STATES.PLAYING;
    this.sounds.ensure();
    this.sounds.start();
  }

  comboMult() {
    return Math.min(CONFIG.combo.maxMult, 1 + Math.floor(this.combo / CONFIG.combo.perLevel));
  }

  addScore(base, x, y, label) {
    const gained = base * this.mult;
    this.score += gained;
    this.popups.push(makePopup(x, y, `${label ? `${label} ` : ''}+${gained}`, label ? '#ffd94d' : '#eaf6ff'));
    return gained;
  }

  loseLife(x, y) {
    this.player.lives -= 1;
    this.deaths += 1;
    this.combo = 0;
    this.mult = 1;
    this.player.invuln = 1.4;
    this.shake = 14;
    this.flash = 0.5;
    burst(this.particles, x, y, '#ff4d5e', CONFIG.particles.hitBurst, 260);
    this.sounds.hurt();
    if (this.player.lives <= 0) {
      this.gameOver();
    }
  }

  gameOver() {
    this.state = STATES.GAMEOVER;
    if (this.score > this.best) this.best = this.score;
    this.sounds.gameOver();
    burst(this.particles, this.player.x, this.player.y, '#7ee7ff', 40, 320);
  }

  nextWave() {
    const bonus = CONFIG.wave.clearBonus * this.waves.wave;
    this.score += bonus;
    this.popups.push(makePopup(
      CONFIG.width / 2, 300, `WAVE BONUS +${bonus}`, '#ffd94d',
    ));
    this.sounds.waveClear();
    this.waves.reset(this.waves.wave + 1);
    this.waves.showBanner(`WAVE ${this.waves.wave}`, 2.0);
    this.state = STATES.WAVE_CLEAR;
    this.falls = this.falls.filter((f) => f.kind === 'meteor');
  }

  update(dt) {
    this.time += dt;
    updateStars(this.stars, dt, this.time);
    updateParticles(this.particles, dt);
    updatePopups(this.popups, dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 40);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.6);

    if (this.state === STATES.TITLE) {
      this.updateAttract(dt);
      if (this.input.wasPressed('Enter') || this.input.wasPressed('PointerDown')
        || this.input.wasPressed('Space')) {
        this.startRun();
      }
      this.input.endFrame();
      return;
    }

    if (this.state === STATES.GAMEOVER) {
      if (this.input.wasPressed('KeyR') || this.input.wasPressed('Enter')
        || this.input.wasPressed('PointerDown')) {
        this.startRun();
      }
      this.input.endFrame();
      return;
    }

    if (this.state === STATES.PAUSED) {
      if (this.input.wasPressed('KeyP') || this.input.wasPressed('Escape')) {
        this.state = this.prevState;
      }
      this.input.endFrame();
      return;
    }

    // Playing or the wave-clear breather.
    if (this.input.wasPressed('KeyP') || this.input.wasPressed('Escape')) {
      this.prevState = this.state;
      this.state = STATES.PAUSED;
      this.input.endFrame();
      return;
    }
    if (this.input.wasPressed('KeyM')) {
      this.sounds.toggleMute();
    }

    this.elapsed += dt;
    this.sounds.musicTick(dt, this.state === STATES.PLAYING);
    if (this.state === STATES.WAVE_CLEAR) {
      // The banner countdown lives in WaveDirector.update (called from
      // updateFalls below); it is not decremented here too.
      if (this.waves.banner <= 0) this.state = STATES.PLAYING;
    }
    this.updatePlayer(dt);
    this.updateFalls(dt);
    this.input.endFrame();
  }

  updateAttract(dt) {
    // The title screen plays itself: spores drift down behind the title.
    this.attractTimer -= dt;
    if (this.attractTimer <= 0) {
      this.attractTimer = 0.7;
      const roll = this.rng();
      const kind = roll < 0.2 ? 'meteor' : roll < 0.3 ? 'gold' : 'spore';
      this.falls.push(spawnFall(this.rng, 1, kind));
    }
    for (let i = this.falls.length - 1; i >= 0; i--) {
      const f = this.falls[i];
      updateFall(f, dt, 0);
      if (f.y > CONFIG.height + 40) this.falls.splice(i, 1);
    }
  }

  updatePlayer(dt) {
    const p = this.player;
    const c = CONFIG.player;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.invuln > 0) p.invuln -= dt;

    const axis = this.input.axis();
    const hasKeys = axis.x !== 0 || axis.y !== 0;
    if (hasKeys) {
      p.vx += axis.x * c.accel * dt;
      p.vy += axis.y * c.accel * dt;
    } else if (this.input.mouse.active || this.input.mouse.down) {
      // Mouse steering: glide toward the pointer, same-frame response.
      const dx = this.input.mouse.x - p.x;
      const dy = this.input.mouse.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const speed = Math.min(c.maxSpeed, dist * 9);
        p.vx = (dx / dist) * speed;
        p.vy = (dy / dist) * speed;
      } else {
        p.vx *= 0.8;
        p.vy *= 0.8;
      }
    } else {
      p.vx *= Math.pow(c.friction, dt * 60);
      p.vy *= Math.pow(c.friction, dt * 60);
    }

    const speed = Math.hypot(p.vx, p.vy);
    const cap = p.dashTime > 0 ? c.dashSpeed : c.maxSpeed;
    if (speed > cap) {
      p.vx = (p.vx / speed) * cap;
      p.vy = (p.vy / speed) * cap;
    }
    if (Math.abs(p.vx) > 20) p.facing = p.vx > 0 ? 1 : -1;

    // Dash: Space or click. During the dash the drone is invulnerable and
    // shatters meteors it touches instead of dying to them.
    if ((this.input.wasPressed('Space') || this.input.wasPressed('PointerDown'))
      && p.dashCooldown <= 0 && p.dashTime <= 0) {
      p.dashTime = c.dashTime;
      p.dashCooldown = c.dashCooldown;
      p.invuln = Math.max(p.invuln, c.dashInvuln);
      const dx = hasKeys ? axis.x : (this.input.mouse.x - p.x);
      const dy = hasKeys ? axis.y : (this.input.mouse.y - p.y);
      const len = Math.hypot(dx, dy) || 1;
      p.vx = (dx / len) * c.dashSpeed;
      p.vy = (dy / len) * c.dashSpeed;
      this.sounds.dash();
      burst(this.particles, p.x, p.y, '#7ee7ff', 8, 160);
    }
    if (p.dashTime > 0) p.dashTime -= dt;

    p.x = clamp(p.x + p.vx * dt, 28, CONFIG.width - 28);
    p.y = clamp(p.y + p.vy * dt, CONFIG.hudHeight + 30, CONFIG.floorY - 14);
    p.tilt = clamp(p.vx / c.maxSpeed, -1, 1) * 0.28;

    p.trail.unshift({ x: p.x, y: p.y });
    if (p.trail.length > 10) p.trail.pop();
  }

  updateFalls(dt) {
    const spawn = this.waves.update(dt);
    if (spawn && this.state === STATES.PLAYING) {
      // Golden spores drift down near a meteor when one is on screen: the
      // 50 points sit next to the danger, so the risk pays.
      let x;
      if (spawn.kind === 'gold') {
        const meteors = this.falls.filter((f) => f.kind === 'meteor');
        if (meteors.length > 0) {
          const m = meteors[Math.floor(this.rng() * meteors.length)];
          x = clamp(m.x + (this.rng() * 180 - 90), 40, CONFIG.width - 40);
        }
      }
      this.falls.push(spawnFall(this.rng, this.waves.wave, spawn.kind, x));
    }
    const p = this.player;
    const wind = this.waves.wind;
    for (let i = this.falls.length - 1; i >= 0; i--) {
      const f = this.falls[i];
      updateFall(f, dt, wind);
      const dx = f.x - p.x;
      const dy = f.y - p.y;
      const dist = Math.hypot(dx, dy);
      const touch = dist < f.radius + p.radius - 6;

      if (f.kind === 'meteor') {
        // Near miss: a meteor that whistles past pays for the risk.
        if (!f.nearMissed && !touch && dist < f.radius + p.radius + CONFIG.meteor.nearMissRadius
          && f.y > p.y && f.y < p.y + 90) {
          f.nearMissed = true;
          this.nearMisses += 1;
          this.score += CONFIG.meteor.nearMissScore;
          this.popups.push(makePopup(f.x, f.y, `CLOSE! +${CONFIG.meteor.nearMissScore}`, '#8fa8c8'));
          this.sounds.nearMiss();
        }
        if (touch) {
          if (p.dashTime > 0) {
            // Dashing through a meteor shatters it: risk pays.
            this.shatters += 1;
            this.addScore(CONFIG.meteor.shatterScore, f.x, f.y, 'SHATTER');
            burst(this.particles, f.x, f.y, '#ff9a3d', CONFIG.particles.shatterBurst, 300);
            this.sounds.shatter();
            this.falls.splice(i, 1);
            continue;
          }
          if (p.invuln <= 0) {
            this.falls.splice(i, 1);
            this.loseLife(f.x, f.y);
            if (this.state === STATES.GAMEOVER) return;
            continue;
          }
        }
      } else if (touch) {
        if (f.kind === 'spore' || f.kind === 'gold') {
          this.combo += 1;
          this.mult = this.comboMult();
          const base = f.kind === 'gold' ? CONFIG.spore.goldScore : CONFIG.spore.score;
          this.addScore(base, f.x, f.y, f.kind === 'gold' ? 'GOLD' : '');
          burst(this.particles, f.x, f.y, f.kind === 'gold' ? '#ffd94d' : '#3df2c8', CONFIG.particles.catchBurst, 200);
          if (f.kind === 'gold') this.sounds.gold();
          else this.sounds.catch(this.combo);
          this.waves.caught += 1;
          if (this.waves.caught >= this.waves.quota) {
            this.falls.splice(i, 1);
            this.nextWave();
            return;
          }
        } else if (f.kind === 'heart') {
          if (p.lives < CONFIG.player.maxLives) {
            p.lives += 1;
            this.popups.push(makePopup(f.x, f.y, '+1 LIFE', '#ff5d8f'));
          } else {
            this.addScore(30, f.x, f.y, 'FULL');
          }
          burst(this.particles, f.x, f.y, '#ff5d8f', 12, 180);
          this.sounds.heart();
        }
        this.falls.splice(i, 1);
        continue;
      }

      // A spore that hits the ground breaks the combo: the streak matters.
      if (f.y > CONFIG.height + 30) {
        if (f.kind === 'spore' || f.kind === 'gold') {
          if (this.combo >= 8) {
            this.popups.push(makePopup(f.x, CONFIG.height - 60, 'COMBO LOST', '#ff5d6c'));
          }
          this.combo = 0;
          this.mult = 1;
        }
        this.falls.splice(i, 1);
      }
    }
  }
}
