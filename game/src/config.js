// Ember Harvest — tuning constants: sizes, speeds, colours and the wave table.
// One place for every number the rest of the game balances against.
export const CONFIG = {
  width: 1280,
  height: 800,
  playerRadius: 18,
  playerSpeed: 470,
  playerAccel: 3400,
  dashSpeed: 1320,
  dashTime: 0.22,
  dashCooldown: 1.2,
  dashCost: 34,
  dashRegen: 5,
  shardCharge: 34,
  emberScore: 10,
  shardScore: 25,
  grazeScore: 5,
  maxCombo: 5,
  grazeRadius: 54,
  touchRadius: 30,
  startLives: 3,
  catchesPerWave: 25,
  hitInvulnerable: 1.6,
  emberRadius: 11,
  shardRadius: 12,
  cinderRadius: 16,
  maxEntities: 90,
};

// Night-sky neon palette: deep indigo field, gold embers, cyan shards, black-red cinders.
export const COLOURS = {
  skyTop: '#0b1030',
  skyBottom: '#1b1445',
  horizonGlow: '#3a2a6e',
  ember: '#ffc93c',
  emberCore: '#fff3c4',
  shard: '#37e6ff',
  shardCore: '#d8fbff',
  cinder: '#1a1214',
  cinderEdge: '#ff4d3d',
  cinderGlow: '#ff2e1f',
  playerHull: '#8ef0ff',
  playerCore: '#ffffff',
  playerTrail: '#37e6ff',
  text: '#f5f1ff',
  mutedText: '#b9b3d9',
  goldText: '#ffc93c',
  dangerText: '#ff6b5e',
  heart: '#ff5d7a',
  heartEmpty: '#4a4468',
  dashBar: '#37e6ff',
  comboBar: '#ffc93c',
};

// Wave N: how fast things fall, how often they spawn, how many cinders sneak in.
// Difficulty escalates in a readable way: more cinders, faster falls, tighter spawns.
export function waveTable(wave) {
  const w = Math.max(1, wave);
  return {
    spawnInterval: Math.max(0.28, 0.85 - (w - 1) * 0.07),
    fallSpeedMin: 120 + (w - 1) * 22,
    fallSpeedMax: 210 + (w - 1) * 30,
    cinderChance: Math.min(0.42, 0.14 + (w - 1) * 0.035),
    shardChance: 0.09,
    drift: 26 + (w - 1) * 6,
  };
}
