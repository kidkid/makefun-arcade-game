// Ember Harvest — all canvas drawing: night sky, entities, particles, HUD,
// title screen and game-over screen. The HUD is drawn on the canvas so it
// shows in every screenshot exactly as the player sees it.
import { CONFIG, COLOURS } from './config.js';

function heartPath(ctx, x, y, size) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.9);
  ctx.bezierCurveTo(x - size * 1.2, y + size * 0.1, x - size * 0.7, y - size * 0.9, x, y - size * 0.2);
  ctx.bezierCurveTo(x + size * 0.7, y - size * 0.9, x + size * 1.2, y + size * 0.1, x, y + size * 0.9);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(world) {
    const ctx = this.ctx;
    ctx.save();
    if (world.shake > 0) {
      ctx.translate(
        (Math.random() - 0.5) * world.shake,
        (Math.random() - 0.5) * world.shake,
      );
    }
    this.drawSky(ctx, world);
    this.drawEntities(ctx, world);
    this.drawPlayer(ctx, world);
    this.drawParticles(ctx, world);
    this.drawPopups(ctx, world);
    ctx.restore();
    this.drawHud(ctx, world);
    if (world.state === 'title') this.drawTitle(ctx, world);
    if (world.state === 'over') this.drawGameOver(ctx, world);
    if (world.state === 'paused') this.drawPaused(ctx, world);
    this.drawBanner(ctx, world);
  }

  // --- background ----------------------------------------------------------

  drawSky(ctx, world) {
    const grad = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
    grad.addColorStop(0, COLOURS.skyTop);
    grad.addColorStop(0.62, COLOURS.skyBottom);
    grad.addColorStop(1, COLOURS.horizonGlow);
    ctx.fillStyle = grad;
    ctx.fillRect(-20, -20, CONFIG.width + 40, CONFIG.height + 40);

    // Parallax starfield: three layers drifting at three speeds.
    for (const star of world.stars) {
      const speed = 6 + star.layer * 14;
      const y = (star.y + world.time * speed) % CONFIG.height;
      const alpha = 0.35 + 0.55 * Math.abs(Math.sin(star.twinkle));
      ctx.globalAlpha = alpha * (0.5 + star.layer * 0.25);
      ctx.fillStyle = star.layer === 2 ? '#cfe9ff' : '#8f86c9';
      ctx.beginPath();
      ctx.arc(star.x, y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // A low crescent moon for the night-sky signature.
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath();
    ctx.arc(1120, 108, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.skyTop;
    ctx.beginPath();
    ctx.arc(1136, 96, 38, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- entities ------------------------------------------------------------

  drawEntities(ctx, world) {
    for (const e of world.entities) {
      if (e.kind === 'ember') this.drawEmber(ctx, e);
      else if (e.kind === 'shard') this.drawShard(ctx, e);
      else this.drawCinder(ctx, e);
    }
  }

  drawEmber(ctx, e) {
    const flicker = 0.75 + 0.25 * Math.sin(e.phase * 3);
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.globalAlpha = flicker;
    ctx.shadowColor = COLOURS.ember;
    ctx.shadowBlur = 18;
    const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, e.radius);
    grad.addColorStop(0, COLOURS.emberCore);
    grad.addColorStop(0.55, COLOURS.ember);
    grad.addColorStop(1, 'rgba(255,140,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    // Flame tongue: a small teardrop above the glow.
    ctx.fillStyle = COLOURS.emberCore;
    ctx.beginPath();
    ctx.moveTo(0, -e.radius - 6);
    ctx.quadraticCurveTo(e.radius * 0.5, -e.radius * 0.4, 0, -e.radius * 0.2);
    ctx.quadraticCurveTo(-e.radius * 0.5, -e.radius * 0.4, 0, -e.radius - 6);
    ctx.fill();
    ctx.restore();
  }

  drawShard(ctx, e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.angle);
    ctx.shadowColor = COLOURS.shard;
    ctx.shadowBlur = 16;
    ctx.fillStyle = COLOURS.shard;
    ctx.beginPath();
    ctx.moveTo(0, -e.radius);
    ctx.lineTo(e.radius * 0.45, -e.radius * 0.25);
    ctx.lineTo(e.radius, 0);
    ctx.lineTo(e.radius * 0.45, e.radius * 0.25);
    ctx.lineTo(0, e.radius);
    ctx.lineTo(-e.radius * 0.45, e.radius * 0.25);
    ctx.lineTo(-e.radius, 0);
    ctx.lineTo(-e.radius * 0.45, -e.radius * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLOURS.shardCore;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawCinder(ctx, e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.angle * 0.4);
    ctx.shadowColor = COLOURS.cinderGlow;
    ctx.shadowBlur = 14;
    // Jagged black rock with a hot red rim: the threat reads at a glance.
    ctx.fillStyle = COLOURS.cinder;
    ctx.strokeStyle = COLOURS.cinderEdge;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const spikes = 8;
    for (let i = 0; i <= spikes; i++) {
      const angle = (i / spikes) * Math.PI * 2;
      const r = i % 2 === 0 ? e.radius : e.radius * 0.72;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glowing cracks.
    ctx.strokeStyle = COLOURS.cinderGlow;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-e.radius * 0.5, -e.radius * 0.2);
    ctx.lineTo(0, 0);
    ctx.lineTo(e.radius * 0.4, e.radius * 0.45);
    ctx.stroke();
    ctx.fillStyle = COLOURS.cinderGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // --- player --------------------------------------------------------------

  drawPlayer(ctx, world) {
    if (world.state === 'title') return;
    const p = world.player;
    const blink = world.invulnerable > 0 && world.dashTime <= 0
      ? (Math.floor(world.time * 12) % 2 === 0 ? 0.35 : 1)
      : 1;
    ctx.save();
    ctx.globalAlpha = blink;

    // Ember trail ribbon.
    for (let i = 0; i < p.trail.length; i++) {
      const t = p.trail[i];
      const a = Math.max(0, t.life / 0.35) * 0.45 * (i / p.trail.length);
      ctx.globalAlpha = a * blink;
      ctx.fillStyle = COLOURS.playerTrail;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 3 + (i / p.trail.length) * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = blink;

    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle + Math.PI / 2);
    ctx.shadowColor = COLOURS.playerHull;
    ctx.shadowBlur = world.dashTime > 0 ? 26 : 12;
    // The harvester skiff: a small dart with a scoop net at its nose.
    ctx.fillStyle = '#123a4d';
    ctx.strokeStyle = COLOURS.playerHull;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -CONFIG.playerRadius - 6);
    ctx.lineTo(CONFIG.playerRadius * 0.85, CONFIG.playerRadius * 0.7);
    ctx.lineTo(0, CONFIG.playerRadius * 0.35);
    ctx.lineTo(-CONFIG.playerRadius * 0.85, CONFIG.playerRadius * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Scoop net arc.
    ctx.strokeStyle = COLOURS.ember;
    ctx.beginPath();
    ctx.arc(0, -CONFIG.playerRadius - 2, 9, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    // Core light.
    ctx.fillStyle = COLOURS.playerCore;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Dash burst ring while dashing.
    if (world.dashTime > 0) {
      ctx.save();
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = COLOURS.playerTrail;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, CONFIG.playerRadius + 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawParticles(ctx, world) {
    for (const pt of world.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.colour;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPopups(ctx, world) {
    ctx.textAlign = 'center';
    for (const pop of world.popups) {
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.font = pop.big ? 'bold 26px sans-serif' : 'bold 17px sans-serif';
      ctx.fillStyle = pop.colour;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;
  }

  // --- HUD -----------------------------------------------------------------

  drawHud(ctx, world) {
    if (world.state === 'title') return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // SCORE, big at top-center.
    ctx.font = 'bold 44px sans-serif';
    ctx.fillStyle = COLOURS.text;
    ctx.shadowColor = COLOURS.ember;
    ctx.shadowBlur = 12;
    ctx.fillText(`${world.score}`, CONFIG.width / 2, 40);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = COLOURS.mutedText;
    ctx.fillText('S C O R E', CONFIG.width / 2, 72);

    // Combo meter + dash charge under the score.
    const barW = 220;
    const barX = CONFIG.width / 2 - barW / 2;
    const barY = 88;
    if (world.combo > 1) {
      ctx.textAlign = 'left';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = COLOURS.comboBar;
      ctx.fillText(`COMBO x${world.combo}`, barX, barY + 6);
      ctx.fillStyle = '#2c2652';
      ctx.fillRect(barX + 92, barY, barW - 92, 8);
      ctx.fillStyle = COLOURS.comboBar;
      ctx.fillRect(barX + 92, barY, ((barW - 92) * world.combo) / CONFIG.maxCombo, 8);
    }
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = COLOURS.mutedText;
    ctx.fillText('DASH', barX, barY + 26);
    ctx.fillStyle = '#2c2652';
    ctx.fillRect(barX + 52, barY + 20, barW - 52, 8);
    ctx.fillStyle = world.dashMeter >= CONFIG.dashCost ? COLOURS.dashBar : '#5b7d94';
    ctx.fillRect(barX + 52, barY + 20, ((barW - 52) * world.dashMeter) / 100, 8);

    // LIVES as hearts, top-left.
    ctx.textAlign = 'left';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = COLOURS.mutedText;
    ctx.fillText('LIVES', 28, 30);
    for (let i = 0; i < CONFIG.startLives; i++) {
      const x = 44 + i * 34;
      ctx.fillStyle = i < world.lives ? COLOURS.heart : COLOURS.heartEmpty;
      heartPath(ctx, x, 58, 11);
      ctx.fill();
    }

    // WAVE number, top-right.
    ctx.textAlign = 'right';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = COLOURS.mutedText;
    ctx.fillText('WAVE', CONFIG.width - 28, 30);
    ctx.font = 'bold 34px sans-serif';
    ctx.fillStyle = COLOURS.text;
    ctx.fillText(`${world.wave}`, CONFIG.width - 28, 62);

    // Mute hint, bottom-right, small.
    ctx.textAlign = 'right';
    ctx.font = '13px sans-serif';
    ctx.fillStyle = COLOURS.mutedText;
    ctx.fillText(world.sound.muted ? 'M: sound off' : 'M: mute   P: pause', CONFIG.width - 16, CONFIG.height - 16);
    ctx.restore();
  }

  drawBanner(ctx, world) {
    const age = world.time - world.bannerAt;
    if (!world.banner || age < 0 || age > 1.6) return;
    const alpha = age < 0.2 ? age / 0.2 : age > 1.2 ? (1.6 - age) / 0.4 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillStyle = COLOURS.goldText;
    ctx.shadowColor = COLOURS.ember;
    ctx.shadowBlur = 24;
    ctx.fillText(world.banner, CONFIG.width / 2, CONFIG.height / 2 - 120);
    ctx.restore();
  }

  // --- screens ---------------------------------------------------------------

  drawTitle(ctx, world) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 8, 28, 0.55)';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = COLOURS.ember;
    ctx.shadowBlur = 30;
    ctx.fillStyle = COLOURS.goldText;
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText('EMBER HARVEST', CONFIG.width / 2, 210);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLOURS.text;
    ctx.font = '26px sans-serif';
    ctx.fillText('Catch the falling embers. Dodge the black cinders.', CONFIG.width / 2, 300);
    ctx.fillStyle = COLOURS.shard;
    ctx.font = '20px sans-serif';
    ctx.fillText('Graze a cinder for a combo — shards charge your dash.', CONFIG.width / 2, 340);

    ctx.fillStyle = COLOURS.mutedText;
    ctx.font = '19px sans-serif';
    ctx.fillText('Move: Arrow keys / WASD or mouse      Dash: Space or click', CONFIG.width / 2, 430);
    ctx.fillText('Pause: P or Esc      Mute: M      Restart: R', CONFIG.width / 2, 464);

    const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = COLOURS.text;
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('Press ENTER or click to play', CONFIG.width / 2, 560);
    ctx.globalAlpha = 1;
    if (world.best > 0) {
      ctx.fillStyle = COLOURS.goldText;
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(`BEST  ${world.best}`, CONFIG.width / 2, 620);
    }
    ctx.restore();
  }

  drawGameOver(ctx, world) {
    ctx.save();
    ctx.fillStyle = 'rgba(12, 6, 18, 0.62)';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLOURS.dangerText;
    ctx.shadowColor = COLOURS.cinderGlow;
    ctx.shadowBlur = 24;
    ctx.font = 'bold 72px sans-serif';
    ctx.fillText('GAME OVER', CONFIG.width / 2, 210);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLOURS.mutedText;
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('FINAL SCORE', CONFIG.width / 2, 300);
    ctx.fillStyle = COLOURS.goldText;
    ctx.font = 'bold 96px sans-serif';
    ctx.shadowColor = COLOURS.ember;
    ctx.shadowBlur = 26;
    ctx.fillText(`${world.finalScore}`, CONFIG.width / 2, 380);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLOURS.text;
    ctx.font = '26px sans-serif';
    ctx.fillText(`Wave reached: ${world.finalWave}      Best: ${world.best}`, CONFIG.width / 2, 470);
    const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('Press R to play again', CONFIG.width / 2, 560);
    ctx.restore();
  }

  drawPaused(ctx, world) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 8, 28, 0.6)';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLOURS.text;
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('PAUSED', CONFIG.width / 2, CONFIG.height / 2 - 20);
    ctx.font = '22px sans-serif';
    ctx.fillStyle = COLOURS.mutedText;
    ctx.fillText('Press P or Esc to continue', CONFIG.width / 2, CONFIG.height / 2 + 40);
    ctx.restore();
  }
}
