// Ember Harvest — the world: entities, spawning, collisions, scoring, waves,
// lives and the game states (title / playing / paused / over). No drawing here.
import { CONFIG, waveTable } from './config.js';
import { makeRng, range } from './random.js';

// An entity falling through the night sky.
function makeEntity(kind, x, y, speed, drift, rng) {
  return {
    kind, // 'ember' | 'shard' | 'cinder'
    x,
    y,
    speed,
    drift,
    phase: rng() * Math.PI * 2,
    driftSpeed: range(rng, 0.4, 1.1),
    radius:
      kind === 'ember' ? CONFIG.emberRadius
      : kind === 'shard' ? CONFIG.shardRadius
      : CONFIG.cinderRadius,
    grazed: false,
    spin: range(rng, -1.6, 1.6),
    angle: rng() * Math.PI * 2,
  };
}

export class World {
  constructor(sound) {
    this.sound = sound;
    this.rng = makeRng((Math.random() * 0xffffffff) >>> 0);
    this.state = 'title'; // 'title' | 'playing' | 'paused' | 'over'
    this.best = 0;
    this.resetRun();
    this.stars = this.buildStars();
    this.time = 0;
    this.shake = 0;
    this.banner = '';
    this.bannerAt = -Infinity;
  }

  resetRun() {
    this.score = 0;
    this.lives = CONFIG.startLives;
    this.wave = 1;
    this.combo = 1;
    this.catches = 0;
    this.entities = [];
    this.particles = [];
    this.popups = [];
    this.player = {
      x: CONFIG.width / 2,
      y: CONFIG.height - 150,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      trail: [],
    };
    this.dashMeter = 100;
    this.dashCooldown = 0;
    this.dashTime = 0;
    this.dashDir = { x: 0, y: -1 };
    this.invulnerable = 0;
    this.spawnTimer = 0.4;
    this.waveFlash = 0;
    this.finalScore = 0;
    this.finalWave = 1;
  }

  buildStars() {
    const rng = makeRng(20261202);
    const stars = [];
    for (let layer = 0; layer < 3; layer++) {
      for (let i = 0; i < 46 - layer * 10; i++) {
        stars.push({
          x: rng() * CONFIG.width,
          y: rng() * CONFIG.height,
          layer,
          size: 0.6 + layer * 0.7 + rng() * 0.8,
          twinkle: rng() * Math.PI * 2,
        });
      }
    }
    return stars;
  }

  startGame() {
    this.resetRun();
    this.state = 'playing';
    this.showBanner('WAVE 1');
    this.sound.ensure();
  }

  showBanner(text) {
    this.banner = text;
    this.bannerAt = this.time;
  }

  // --- spawning -----------------------------------------------------------

  spawnOne() {
    const table = waveTable(this.wave);
    const roll = this.rng();
    const kind = roll < table.cinderChance ? 'cinder'
      : roll < table.cinderChance + table.shardChance ? 'shard'
      : 'ember';
    const x = range(this.rng, 30, CONFIG.width - 30);
    const speed = range(this.rng, table.fallSpeedMin, table.fallSpeedMax)
      * (kind === 'cinder' ? 0.85 : 1);
    const drift = range(this.rng, -table.drift, table.drift);
    this.entities.push(makeEntity(kind, x, -30, speed, drift, this.rng));
  }

  // --- particles and popups ----------------------------------------------

  burst(x, y, colour, count, speed) {
    for (let i = 0; i < count; i++) {
      const angle = this.rng() * Math.PI * 2;
      const v = range(this.rng, speed * 0.3, speed);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: range(this.rng, 0.35, 0.8),
        maxLife: 0.8,
        size: range(this.rng, 2, 5),
        colour,
      });
    }
    if (this.particles.length > 320) this.particles.splice(0, this.particles.length - 320);
  }

  popup(x, y, text, colour, big = false) {
    this.popups.push({ x, y, text, colour, life: 0.9, maxLife: 0.9, big });
    if (this.popups.length > 24) this.popups.shift();
  }

  // --- scoring ------------------------------------------------------------

  addScore(base, x, y, label) {
    const gained = base * this.combo;
    this.score += gained;
    this.popup(x, y, `${label}+${gained}`, '#ffe9a8', this.combo >= 3);
    return gained;
  }

  // --- per-frame update ----------------------------------------------------

  update(dt, input) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);

    if (this.state === 'title' || this.state === 'over') {
      this.updateAmbient(dt);
      return;
    }
    if (this.state === 'paused') return;

    // Pause toggle.
    if (input.wasPressed('p') || input.wasPressed('Escape')) {
      this.state = 'paused';
      return;
    }
    if (input.wasPressed('m')) this.sound.toggleMute();

    this.updatePlayer(dt, input);
    this.updateSpawning(dt);
    this.updateEntities(dt);
    this.updateParticles(dt);
    this.updatePopups(dt);
    this.checkCollisions(input);
  }

  updateAmbient(dt) {
    // The title and game-over screens keep the sky alive behind the text.
    for (const star of this.stars) {
      star.twinkle += dt * 1.4;
    }
    this.updateParticles(dt);
    this.updatePopups(dt);
  }

  updatePlayer(dt, input) {
    const p = this.player;
    const dir = input.moveDirection();

    if (this.dashTime > 0) {
      this.dashTime -= dt;
      p.vx = this.dashDir.x * CONFIG.dashSpeed;
      p.vy = this.dashDir.y * CONFIG.dashSpeed;
    } else if (dir.x !== 0 || dir.y !== 0) {
      // Keyboard: same-frame response, accelerate hard toward full speed.
      p.vx += dir.x * CONFIG.playerAccel * dt;
      p.vy += dir.y * CONFIG.playerAccel * dt;
      const speed = Math.hypot(p.vx, p.vy);
      const max = CONFIG.playerSpeed;
      if (speed > max) {
        p.vx = (p.vx / speed) * max;
        p.vy = (p.vy / speed) * max;
      }
      p.angle = Math.atan2(p.vy, p.vx);
    } else if (input.mouseSteering() && input.mouseSeen) {
      // Mouse: chase the pointer, easing in as it gets close.
      const dx = input.mouseX - p.x;
      const dy = input.mouseY - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const speed = Math.min(CONFIG.playerSpeed, dist * 6);
        p.vx = (dx / dist) * speed;
        p.vy = (dy / dist) * speed;
        p.angle = Math.atan2(p.vy, p.vx);
      } else {
        p.vx *= 0.8;
        p.vy *= 0.8;
      }
    } else {
      p.vx *= 0.86;
      p.vy *= 0.86;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const r = CONFIG.playerRadius;
    p.x = Math.max(r, Math.min(CONFIG.width - r, p.x));
    p.y = Math.max(90, Math.min(CONFIG.height - r, p.y));

    // Ember trail: a fading ribbon behind the skiff.
    p.trail.push({ x: p.x, y: p.y, life: 0.35 });
    if (p.trail.length > 26) p.trail.shift();
    for (const t of p.trail) t.life -= dt;

    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.invulnerable > 0) this.invulnerable -= dt;
    this.dashMeter = Math.min(100, this.dashMeter + CONFIG.dashRegen * dt);

    // Dash: brief invulnerable burst in the current move direction.
    if (input.takeDash() && this.dashCooldown <= 0 && this.dashMeter >= CONFIG.dashCost) {
      this.dashMeter -= CONFIG.dashCost;
      this.dashCooldown = CONFIG.dashCooldown;
      this.dashTime = CONFIG.dashTime;
      const moving = dir.x !== 0 || dir.y !== 0;
      this.dashDir = moving ? dir : { x: Math.cos(p.angle), y: Math.sin(p.angle) };
      this.sound.dash();
      this.burst(p.x, p.y, '#37e6ff', 10, 160);
    }
  }

  updateSpawning(dt) {
    const table = waveTable(this.wave);
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.entities.length < CONFIG.maxEntities) {
      this.spawnOne();
      // Higher waves sometimes drop a pair at once.
      if (this.wave >= 3 && this.rng() < 0.35) this.spawnOne();
      if (this.wave >= 5 && this.rng() < 0.25) this.spawnOne();
      this.spawnTimer = table.spawnInterval * range(this.rng, 0.7, 1.3);
    }
  }

  updateEntities(dt) {
    for (const e of this.entities) {
      e.phase += dt * e.driftSpeed;
      e.y += e.speed * dt;
      e.x += Math.sin(e.phase) * e.drift * dt;
      e.angle += e.spin * dt;
    }
    this.entities = this.entities.filter((e) => e.y < CONFIG.height + 40);
  }

  updateParticles(dt) {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 60 * dt;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  updatePopups(dt) {
    for (const pop of this.popups) {
      pop.y -= 42 * dt;
      pop.life -= dt;
    }
    this.popups = this.popups.filter((pop) => pop.life > 0);
  }

  checkCollisions() {
    const p = this.player;
    const dashing = this.dashTime > 0;
    for (const e of this.entities) {
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const dist = Math.hypot(dx, dy);
      const touch = e.radius + CONFIG.playerRadius;

      if (e.kind === 'cinder') {
        if (dist < touch) {
          if (this.invulnerable > 0 || dashing) {
            // Dash through a cinder: smash it apart for no penalty.
            if (dashing) {
              this.burst(e.x, e.y, '#ff4d3d', 14, 260);
              e.y = CONFIG.height + 100;
            }
            continue;
          }
          this.hitCinder(e);
          continue;
        }
        // Near miss: graze within a small ring, once per cinder.
        if (!e.grazed && dist < CONFIG.grazeRadius + CONFIG.playerRadius) {
          e.grazed = true;
          this.score += CONFIG.grazeScore;
          this.popup(p.x, p.y - 34, `GRAZE +${CONFIG.grazeScore}`, '#37e6ff');
          if (this.combo < CONFIG.maxCombo) {
            this.combo += 1;
            this.popup(p.x, p.y - 58, `COMBO x${this.combo}`, '#ffc93c');
          }
          this.sound.graze();
          this.burst(e.x, e.y, '#37e6ff', 4, 90);
        }
        continue;
      }

      if (dist < touch) {
        e.y = CONFIG.height + 100; // collect it
        if (e.kind === 'ember') {
          this.catches += 1;
          this.addScore(CONFIG.emberScore, e.x, e.y - 10, '');
          this.burst(e.x, e.y, '#ffc93c', 12, 220);
          this.sound.catch(this.combo);
          this.checkWaveAdvance();
        } else if (e.kind === 'shard') {
          this.addScore(CONFIG.shardScore, e.x, e.y - 10, '');
          this.dashMeter = Math.min(100, this.dashMeter + CONFIG.shardCharge);
          this.popup(e.x, e.y - 34, 'DASH +', '#37e6ff');
          this.burst(e.x, e.y, '#37e6ff', 16, 260);
          this.sound.shard();
        }
      }
    }
    this.entities = this.entities.filter((e) => e.y < CONFIG.height + 40);
  }

  checkWaveAdvance() {
    if (this.catches > 0 && this.catches % CONFIG.catchesPerWave === 0) {
      this.wave += 1;
      this.showBanner(`WAVE ${this.wave}`);
      this.sound.wave();
      this.burst(this.player.x, this.player.y, '#ffc93c', 24, 300);
    }
  }

  hitCinder(e) {
    e.y = CONFIG.height + 100;
    this.lives -= 1;
    this.combo = 1;
    this.invulnerable = CONFIG.hitInvulnerable;
    this.shake = 14;
    this.burst(this.player.x, this.player.y, '#ff4d3d', 22, 320);
    this.popup(this.player.x, this.player.y - 40, 'HIT!', '#ff6b5e', true);
    this.sound.hit();
    if (this.lives <= 0) {
      this.finalScore = this.score;
      this.finalWave = this.wave;
      if (this.score > this.best) this.best = this.score;
      this.state = 'over';
      this.sound.gameOver();
    }
  }
}
