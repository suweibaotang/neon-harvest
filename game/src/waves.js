// Neon Harvest — the wave director. It decides when things fall, how fast
// the field gets, and when a wave is cleared. Wind gusts arrive from wave 3
// and push everything sideways for a few seconds at a time.
import { CONFIG } from './config.js';
import { clamp, rangeRng } from './random.js';

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.wave = 1;
    this.quota = this.quotaFor(1);
    this.caught = 0;
    this.spawnTimer = 0.4;
    this.wind = 0;
    this.windTimer = 0;
    this.gustTimer = 4;
    this.banner = 0;
    this.bannerText = '';
  }

  quotaFor(wave) {
    return CONFIG.wave.baseQuota + (wave - 1) * CONFIG.wave.quotaPerWave;
  }

  spawnInterval() {
    const w = CONFIG.wave;
    return Math.max(
      w.minInterval,
      w.baseInterval - (this.wave - 1) * w.intervalPerWave,
    );
  }

  meteorShare() {
    const w = CONFIG.wave;
    return Math.min(
      w.maxMeteorShare,
      w.baseMeteorShare + (this.wave - 1) * w.meteorPerWave,
    );
  }

  reset(wave) {
    this.wave = wave;
    this.quota = this.quotaFor(wave);
    this.caught = 0;
    this.spawnTimer = 0.5;
    this.wind = 0;
    this.windTimer = 0;
    this.gustTimer = 3 + this.rng() * 3;
  }

  // Returns a spawn request { kind } or null. The Game turns it into an entity.
  update(dt) {
    if (this.banner > 0) {
      this.banner -= dt;
      return null;
    }
    // Wind gusts: a few seconds of sideways push, then calm.
    if (this.wave >= CONFIG.wave.windFromWave) {
      this.gustTimer -= dt;
      if (this.gustTimer <= 0) {
        this.wind = rangeRng(this.rng, -70, 70);
        this.windTimer = rangeRng(this.rng, 2.2, 3.6);
        this.gustTimer = rangeRng(this.rng, 4, 7);
      }
      if (this.windTimer > 0) {
        this.windTimer -= dt;
        if (this.windTimer <= 0) this.wind = 0;
      }
    }
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return null;
    this.spawnTimer = this.spawnInterval() * rangeRng(this.rng, 0.75, 1.25);
    const roll = this.rng();
    if (roll < this.meteorShare()) return { kind: 'meteor' };
    if (roll < this.meteorShare() + CONFIG.spore.heartChance) return { kind: 'heart' };
    if (roll < this.meteorShare() + CONFIG.spore.heartChance + CONFIG.spore.goldChance) {
      return { kind: 'gold' };
    }
    return { kind: 'spore' };
  }

  showBanner(text, seconds) {
    this.bannerText = text;
    this.banner = seconds;
  }
}

export { clamp };
