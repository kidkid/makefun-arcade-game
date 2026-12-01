// Ember Harvest — deterministic staged states for screenshots.
// Each `?shot=` state is built through the game's own world and render code:
// the title screen, a mid-action wave, and the game-over screen are real
// game states, never a separate fake screen.
import { CONFIG, waveTable } from './config.js';
import { makeRng, range } from './random.js';

// Scatter entities across the sky with a seeded RNG so the shot is stable.
function stageEntities(world, rng, count, wave) {
  const table = waveTable(wave);
  world.entities = [];
  for (let i = 0; i < count; i++) {
    const roll = rng();
    const kind = roll < table.cinderChance ? 'cinder'
      : roll < table.cinderChance + table.shardChance ? 'shard'
      : 'ember';
    const y = range(rng, 90, CONFIG.height - 120);
    const x = range(rng, 40, CONFIG.width - 40);
    const speed = range(rng, table.fallSpeedMin, table.fallSpeedMax);
    world.entities.push({
      kind,
      x,
      y,
      speed,
      drift: range(rng, -table.drift, table.drift),
      phase: rng() * Math.PI * 2,
      driftSpeed: range(rng, 0.4, 1.1),
      radius: kind === 'ember' ? CONFIG.emberRadius : kind === 'shard' ? CONFIG.shardRadius : CONFIG.cinderRadius,
      grazed: false,
      spin: range(rng, -1.6, 1.6),
      angle: rng() * Math.PI * 2,
    });
  }
}

// A few glowing catch bursts and floating score popups, frozen mid-flight.
function stageJuice(world, rng) {
  world.particles = [];
  for (let i = 0; i < 26; i++) {
    world.particles.push({
      x: range(rng, 300, 980),
      y: range(rng, 300, 620),
      vx: range(rng, -120, 120),
      vy: range(rng, -120, 120),
      life: range(rng, 0.3, 0.8),
      maxLife: 0.8,
      size: range(rng, 2, 5),
      colour: rng() < 0.6 ? '#ffc93c' : '#37e6ff',
    });
  }
  world.popups = [
    { x: 620, y: 430, text: '+30', colour: '#ffe9a8', life: 0.7, maxLife: 0.9, big: true },
    { x: 830, y: 350, text: 'GRAZE +5', colour: '#37e6ff', life: 0.6, maxLife: 0.9, big: false },
  ];
}

// Build the requested staged state on a fresh world. Returns true when a
// shot was applied, false when the query names no shot (normal play).
export function applyShot(world, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') || '1') || 1;
  const rng = makeRng(seed * 2654435761);
  const wave = Math.max(1, Number(params.get('wave') || '3') || 3);

  if (shot === 'start') {
    world.state = 'title';
    world.best = 2840;
    world.time = 1.2;
    return true;
  }

  if (shot === 'play') {
    world.resetRun();
    world.state = 'playing';
    world.score = wave >= 5 ? 3120 : 1240;
    world.wave = wave;
    world.lives = 3;
    world.combo = wave >= 5 ? 4 : 3;
    world.catches = (wave - 1) * 25 + 12;
    world.dashMeter = wave >= 5 ? 68 : 82;
    world.player.x = 620;
    world.player.y = 560;
    world.player.angle = -Math.PI / 2;
    world.player.vx = 0;
    world.player.vy = 0;
    world.time = 42.5;
    stageEntities(world, rng, wave >= 5 ? 34 : 24, wave);
    stageJuice(world, rng);
    return true;
  }

  if (shot === 'end') {
    world.resetRun();
    world.state = 'over';
    world.finalScore = 1870;
    world.finalWave = 4;
    world.score = 1870;
    world.wave = 4;
    world.best = 2840;
    world.lives = 0;
    world.time = 2.4;
    stageEntities(world, rng, 10, 4);
    return true;
  }

  return false;
}
