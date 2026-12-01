// Neon Harvest — the things that fall and fly: the harvester drone, spores,
// meteors, hearts, particles and floating score popups. Plain data plus the
// small update steps each one needs; the Game owns the rules between them.
import { CONFIG, COLORS } from './config.js';
import { clamp, rangeRng } from './random.js';

export function makePlayer() {
  return {
    x: CONFIG.width / 2,
    y: 560,
    vx: 0,
    vy: 0,
    radius: CONFIG.player.radius,
    lives: CONFIG.player.startLives,
    dashTime: 0,
    dashCooldown: 0,
    invuln: 0,
    facing: 1,
    tilt: 0,
    trail: [],
  };
}

// A falling thing: kind 'spore' | 'gold' | 'heart' | 'meteor'.
export function spawnFall(rng, wave, kind, x, y) {
  const c = CONFIG;
  const meteor = kind === 'meteor';
  const base = meteor
    ? c.meteor.baseFall + wave * c.meteor.fallPerWave
    : c.spore.baseFall + wave * c.spore.fallPerWave;
  const fall = {
    kind,
    x: x ?? rangeRng(rng, 40, c.width - 40),
    y: y ?? -30,
    vx: rangeRng(rng, -18, 18),
    vy: base * rangeRng(rng, 0.85, 1.2),
    radius: kind === 'meteor' ? c.meteor.radius : kind === 'gold' ? 15 : c.spore.radius,
    rot: rangeRng(rng, 0, Math.PI * 2),
    rotSpeed: rangeRng(rng, -1.6, 1.6),
    wobble: rangeRng(rng, 0, Math.PI * 2),
    wobbleSpeed: rangeRng(rng, 1.2, 2.6),
    wobbleAmp: meteor ? rangeRng(rng, 8, 26) : rangeRng(rng, 4, 14),
    scored: false, // a meteor already paid its near-miss
    nearMissed: false,
    pulse: rangeRng(rng, 0, Math.PI * 2),
  };
  return fall;
}

export function updateFall(f, dt, wind) {
  f.wobble += f.wobbleSpeed * dt;
  f.pulse += dt * 5;
  f.x += (f.vx + Math.sin(f.wobble) * f.wobbleAmp + wind) * dt;
  f.y += f.vy * dt;
  f.rot += f.rotSpeed * dt;
  if (f.x < 24) f.x = 24;
  if (f.x > CONFIG.width - 24) f.x = CONFIG.width - 24;
}

export function makeParticle(x, y, color, speed, life, size) {
  const a = Math.random() * Math.PI * 2;
  const s = speed * (0.4 + Math.random() * 0.8);
  return {
    x, y,
    vx: Math.cos(a) * s,
    vy: Math.sin(a) * s - 40,
    color,
    life,
    maxLife: life,
    size: size ?? 3,
  };
}

export function burst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    particles.push(makeParticle(x, y, color, speed, 0.45 + Math.random() * 0.4));
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.vx *= 0.985;
  }
}

export function makePopup(x, y, text, color) {
  return { x, y, text, color, life: 0.9, maxLife: 0.9 };
}

export function updatePopups(popups, dt) {
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i];
    p.life -= dt;
    p.y -= 42 * dt;
    if (p.life <= 0) popups.splice(i, 1);
  }
}

// The starfield: three parallax layers of drifting stars, drawn behind play.
export function makeStars(rng) {
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = 46 - layer * 12;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * CONFIG.width,
        y: rng() * CONFIG.height,
        layer,
        size: 0.6 + layer * 0.7 + rng() * 0.8,
        twinkle: rng() * Math.PI * 2,
        speed: 6 + layer * 14,
      });
    }
  }
  return stars;
}

export function updateStars(stars, dt, t) {
  for (const s of stars) {
    s.y += s.speed * dt;
    s.twinkle += dt * 2;
    if (s.y > CONFIG.height + 4) {
      s.y = -4;
      s.x = Math.random() * CONFIG.width;
    }
  }
  void t;
}

export { COLORS, clamp };
