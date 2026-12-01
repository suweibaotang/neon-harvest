// Neon Harvest — everything the eye sees, drawn on one canvas: the neon
// night sky, the falling things, the drone, and the HUD (score up top,
// lives in the corner, wave number, combo, banners, title and game over).
import { CONFIG, COLORS } from './config.js';
import { STATES } from './game.js';
import { clamp } from './random.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.skyline = this.buildSkyline();
  }

  buildSkyline() {
    // A quiet neon skyline along the floor, drawn once and reused.
    const off = document.createElement('canvas');
    off.width = CONFIG.width;
    off.height = 120;
    const g = off.getContext('2d');
    let x = 0;
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    while (x < CONFIG.width) {
      const w = 34 + rnd() * 70;
      const h = 22 + rnd() * 78;
      g.fillStyle = '#0d1233';
      g.fillRect(x, 120 - h, w, h);
      g.fillStyle = 'rgba(126, 231, 255, 0.10)';
      for (let wy = 120 - h + 8; wy < 112; wy += 14) {
        for (let wx = x + 6; wx < x + w - 6; wx += 12) {
          if (rnd() < 0.4) g.fillRect(wx, wy, 5, 7);
        }
      }
      x += w + 4;
    }
    return off;
  }

  draw(game) {
    const ctx = this.ctx;
    const W = CONFIG.width;
    const H = CONFIG.height;
    ctx.save();
    if (game.shake > 0) {
      ctx.translate(
        (Math.random() - 0.5) * game.shake,
        (Math.random() - 0.5) * game.shake,
      );
    }

    // Sky.
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, COLORS.skyTop);
    sky.addColorStop(1, COLORS.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, W + 40, H + 40);

    // Stars.
    for (const s of game.stars) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(s.twinkle));
      ctx.globalAlpha = tw * (0.35 + s.layer * 0.25);
      ctx.fillStyle = COLORS.star;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;

    // Moon, clear of the wave HUD: low on the right, above the skyline.
    ctx.save();
    ctx.shadowColor = '#ffe9a8';
    ctx.shadowBlur = 34;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(1140, 260, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Skyline + floor glow.
    ctx.drawImage(this.skyline, 0, H - 120);
    const floor = ctx.createLinearGradient(0, H - 26, 0, H);
    floor.addColorStop(0, 'rgba(61, 242, 200, 0.10)');
    floor.addColorStop(1, 'rgba(61, 242, 200, 0.02)');
    ctx.fillStyle = floor;
    ctx.fillRect(0, H - 26, W, 26);

    // Wind gust streaks: short diagonal dashes drifting across the whole
    // field, so the sideways push is visible, not mysterious.
    if (game.waves.wind !== 0) {
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.strokeStyle = '#7ee7ff';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      const dir = Math.sign(game.waves.wind);
      const span = W + 240;
      for (let i = 0; i < 12; i++) {
        const y = 130 + ((i * 53) % 480);
        const x = (((i * 173 + game.time * 160 * dir) % span) + span) % span - 120;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + dir * 46, y + 7);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const f of game.falls) this.drawFall(ctx, f);
    this.drawParticles(ctx, game);
    if (game.state !== STATES.TITLE) this.drawPlayer(ctx, game);
    this.drawPopups(ctx, game);
    this.drawHud(ctx, game);

    if (game.state === STATES.TITLE) this.drawTitle(ctx, game);
    if (game.state === STATES.WAVE_CLEAR) this.drawBanner(ctx, game);
    if (game.state === STATES.GAMEOVER) this.drawGameOver(ctx, game);
    if (game.state === STATES.PAUSED) this.drawPaused(ctx, game);

    // Red flash on taking a hit.
    if (game.flash > 0) {
      ctx.fillStyle = `rgba(255, 60, 80, ${game.flash * 0.22})`;
      ctx.fillRect(-20, -20, W + 40, H + 40);
    }
    ctx.restore();
  }

  drawFall(ctx, f) {
    ctx.save();
    ctx.translate(f.x, f.y);
    if (f.kind === 'meteor') {
      ctx.rotate(f.rot);
      ctx.shadowColor = COLORS.meteor;
      ctx.shadowBlur = 18;
      ctx.fillStyle = COLORS.meteor;
      ctx.beginPath();
      const r = f.radius;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const rr = r * (0.72 + ((i * 37) % 10) / 28);
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = COLORS.meteorCore;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const pulse = 1 + Math.sin(f.pulse) * 0.12;
      const color = f.kind === 'gold' ? COLORS.gold : f.kind === 'heart' ? COLORS.heart : COLORS.spore;
      const core = f.kind === 'gold' ? COLORS.goldCore : f.kind === 'heart' ? '#ffd6e4' : COLORS.sporeCore;
      ctx.shadowColor = color;
      ctx.shadowBlur = 20;
      ctx.fillStyle = color;
      if (f.kind === 'heart') {
        ctx.scale(pulse, pulse);
        ctx.beginPath();
        ctx.moveTo(0, 8);
        ctx.bezierCurveTo(-14, -4, -9, -14, 0, -6);
        ctx.bezierCurveTo(9, -14, 14, -4, 0, 8);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, f.radius * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(0, 0, f.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
        // Orbiting spark: the gold ones read as special at a glance.
        if (f.kind === 'gold') {
          ctx.fillStyle = '#fff7d6';
          const a = f.pulse * 1.4;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * (f.radius + 7), Math.sin(a) * (f.radius + 7), 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  drawParticles(ctx, game) {
    for (const p of game.particles) {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPlayer(ctx, game) {
    const p = game.player;
    ctx.save();
    // Trail.
    for (let i = p.trail.length - 1; i >= 1; i--) {
      const t = p.trail[i];
      ctx.globalAlpha = (1 - i / p.trail.length) * 0.25;
      ctx.fillStyle = COLORS.player;
      ctx.beginPath();
      ctx.arc(t.x, t.y, p.radius * (1 - i / p.trail.length) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.translate(p.x, p.y);
    // Blink while invulnerable after a hit.
    if (p.invuln > 0 && Math.floor(game.time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
    ctx.rotate(p.tilt);
    ctx.shadowColor = COLORS.player;
    ctx.shadowBlur = p.dashTime > 0 ? 34 : 20;
    // Twin prongs (the harvester's catchers).
    ctx.strokeStyle = COLORS.player;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, 6);
    ctx.lineTo(-24, 24);
    ctx.moveTo(14, 6);
    ctx.lineTo(24, 24);
    ctx.stroke();
    // Pod.
    ctx.fillStyle = '#123a5c';
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.player;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius - 5, 0, Math.PI * 2);
    ctx.fill();
    // Face: two eyes that look where it flies.
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0b1030';
    ctx.beginPath();
    ctx.arc(-7 + p.facing * 2, -4, 3.4, 0, Math.PI * 2);
    ctx.arc(7 + p.facing * 2, -4, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0b1030';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 6, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // Dash ring while dashing.
    if (p.dashTime > 0) {
      ctx.strokeStyle = 'rgba(126, 231, 255, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Dash cooldown pip under the drone.
    if (p.dashCooldown > 0) {
      const w = 44;
      const frac = 1 - p.dashCooldown / CONFIG.player.dashCooldown;
      ctx.fillStyle = 'rgba(143, 168, 200, 0.35)';
      ctx.fillRect(p.x - w / 2, p.y + p.radius + 10, w, 4);
      ctx.fillStyle = COLORS.player;
      ctx.fillRect(p.x - w / 2, p.y + p.radius + 10, w * frac, 4);
    }
  }

  drawPopups(ctx, game) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '700 17px "Trebuchet MS", Verdana, sans-serif';
    for (const p of game.popups) {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.restore();
  }

  drawHud(ctx, game) {
    const W = CONFIG.width;
    ctx.save();
    ctx.textAlign = 'center';
    // Score, top center, big.
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('S C O R E', W / 2, 26);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '800 40px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(String(game.score).padStart(6, '0'), W / 2, 64);
    // Best, under the score.
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '700 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`BEST ${Math.max(game.best, game.score)}`, W / 2, 82);

    // Lives, top left, as drone icons.
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('LIVES', 24, 26);
    for (let i = 0; i < CONFIG.player.maxLives; i++) {
      const x = 34 + i * 34;
      const y = 46;
      ctx.save();
      ctx.globalAlpha = i < game.player.lives ? 1 : 0.22;
      ctx.fillStyle = COLORS.player;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0b1030';
      ctx.beginPath();
      ctx.arc(x - 4, y - 2, 2, 0, Math.PI * 2);
      ctx.arc(x + 4, y - 2, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Wave, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('WAVE', W - 24, 26);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '800 34px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(String(game.waves.wave), W - 24, 62);
    // Harvest quota progress under the wave number.
    const q = game.waves.quota;
    const c = Math.min(game.waves.caught, q);
    ctx.fillStyle = 'rgba(143, 168, 200, 0.35)';
    ctx.fillRect(W - 144, 70, 120, 6);
    ctx.fillStyle = COLORS.spore;
    ctx.fillRect(W - 144, 70, 120 * (c / q), 6);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '700 11px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${c}/${q} HARVESTED`, W - 24, 94);

    // Combo, under the score when it matters.
    if (game.combo >= 2) {
      ctx.textAlign = 'center';
      ctx.fillStyle = game.mult > 1 ? COLORS.banner : COLORS.hudText;
      ctx.font = '800 22px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(`${game.combo} COMBO  ${game.multLabel}`, W / 2, 116);
      const frac = (game.combo % CONFIG.combo.perLevel) / CONFIG.combo.perLevel;
      ctx.fillStyle = 'rgba(143, 168, 200, 0.35)';
      ctx.fillRect(W / 2 - 60, 124, 120, 5);
      ctx.fillStyle = COLORS.banner;
      ctx.fillRect(W / 2 - 60, 124, 120 * frac, 5);
    }

    // Wind warning.
    if (game.waves.wind !== 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#7ee7ff';
      ctx.font = '700 14px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(game.waves.wind > 0 ? 'WIND >>>' : '<<< WIND', W / 2, 150);
    }
    ctx.restore();
  }

  drawTitle(ctx, game) {
    const W = CONFIG.width;
    const H = CONFIG.height;
    ctx.save();
    ctx.fillStyle = 'rgba(7, 10, 32, 0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.shadowColor = '#3df2c8';
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#eafff8';
    ctx.font = '800 84px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('NEON HARVEST', W / 2, 250);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '700 21px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Catch the star-spores. Dodge the meteors. Ride the wind.', W / 2, 292);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '700 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('MOUSE or WASD / ARROWS — fly   •   SPACE or CLICK — dash through meteors', W / 2, 348);
    ctx.fillText('Gold spores are worth 50. A dash that shatters a meteor is worth 25.', W / 2, 378);
    ctx.fillText('Don’t let a spore hit the ground — it breaks your combo.', W / 2, 408);
    const blink = Math.floor(game.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = COLORS.banner;
      ctx.font = '800 26px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('CLICK OR PRESS ENTER TO START', W / 2, 480);
    }
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '700 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('P pause   •   M mute   •   R restart after game over', W / 2, 540);
    ctx.restore();
  }

  drawBanner(ctx, game) {
    const W = CONFIG.width;
    ctx.save();
    ctx.textAlign = 'center';
    const alpha = clamp(game.waves.banner, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.shadowColor = COLORS.banner;
    ctx.shadowBlur = 30;
    ctx.fillStyle = COLORS.banner;
    ctx.font = '800 64px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(game.waves.bannerText, W / 2, 330);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '700 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('The field gets faster. The wind picks up.', W / 2, 372);
    ctx.restore();
  }

  drawGameOver(ctx, game) {
    const W = CONFIG.width;
    ctx.save();
    ctx.fillStyle = 'rgba(7, 10, 32, 0.72)';
    ctx.fillRect(0, 0, W, CONFIG.height);
    ctx.textAlign = 'center';
    ctx.shadowColor = COLORS.danger;
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#ffe9ec';
    ctx.font = '800 72px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('GAME OVER', W / 2, 250);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '700 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('F I N A L   S C O R E', W / 2, 300);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '800 64px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(String(game.score), W / 2, 372);
    ctx.fillStyle = game.score >= game.best && game.score > 0 ? COLORS.banner : COLORS.hudDim;
    ctx.font = '800 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(
      game.score >= game.best && game.score > 0 ? '★ NEW BEST ★' : `BEST  ${game.best}`,
      W / 2, 414,
    );
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '700 19px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(
      `Reached WAVE ${game.waves.wave}  •  ${game.shatters} meteors shattered  •  ${game.nearMisses} close calls`,
      W / 2, 462,
    );
    const blink = Math.floor(game.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = COLORS.banner;
      ctx.font = '800 24px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', W / 2, 530);
    }
    ctx.restore();
  }

  drawPaused(ctx) {
    const W = CONFIG.width;
    ctx.save();
    ctx.fillStyle = 'rgba(7, 10, 32, 0.6)';
    ctx.fillRect(0, 0, W, CONFIG.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '800 56px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PAUSED', W / 2, 340);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '700 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Press P to keep harvesting', W / 2, 382);
    ctx.restore();
  }
}
