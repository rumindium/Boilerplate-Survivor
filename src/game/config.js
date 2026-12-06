/** Tunable balance values for the survival skeleton. */

export const ARENA = {
  width: 3200,
  height: 3200,
  tileSize: 128,
};

export const PLAYER = {
  maxHp: 100,
  speed: 235,
  radius: 7,
  invulnMs: 750,
};

export const ENEMY = {
  baseHp: 10,
  hpGrowthPerSecond: 0.45,
  baseSpeed: 60,
  speedGrowthPerSecond: 0.8,
  maxSpeed: 145,
  maxAlive: 80,
  contactDamage: 7,
};

export const SPAWN = {
  baseDelayMs: 1100,
  minDelayMs: 320,
  delayDecayPerSecond: 12,
  ringRadius: 740,
  ringJitter: 140,
};

export const XP = {
  base: 4,
  growth: 2.6,
  magnetRadius: 300,
};

/** Optional active ability: a short burst of speed with invulnerability. */
export const DASH = {
  cooldownMs: 2400,
  durationMs: 170,
  speedMul: 3.1,
  invulnMs: 280,
};

/** Ground pickups dropped by elites and bosses. */
export const PICKUPS = {
  healChance: 0.22,
  bombChance: 0.07,
  healAmount: 25,
  bombDamage: 45,
  bombRadius: 280,
  magnetRadius: 240,
  lifeMs: 20000,
};

/**
 * Enemy archetypes. `behavior` is what Enemy.think() switches on; add a case
 * there to make a new one. `tint` keeps the placeholders readable while the
 * art is still the default generated sprite.
 */
export const ENEMY_TYPES = {
  grunt: {
    name: 'GRUNT',
    behavior: 'chase',
    scale: 1.5,
    hpMul: 1,
    speedMul: 1,
    contactMul: 1,
    xp: 1,
    texture: 'enemy',
  },
  ranged: {
    name: 'SPITTER',
    behavior: 'ranged',
    scale: 1.45,
    hpMul: 0.9,
    speedMul: 0.85,
    contactMul: 0.6,
    xp: 2,
    texture: 'enemy_ranged',
    keepDistance: 300,
    fireDelayMs: 1700,
    projectileSpeed: 250,
    projectileDamage: 5,
  },
  exploder: {
    name: 'BLOATER',
    behavior: 'charge',
    scale: 1.7,
    hpMul: 1.4,
    speedMul: 1.3,
    contactMul: 1,
    xp: 2,
    texture: 'enemy_exploder',
    blastRadius: 96,
    blastDamage: 10,
  },
  splitter: {
    name: 'SPLITTER',
    behavior: 'chase',
    scale: 1.6,
    hpMul: 1.1,
    speedMul: 0.95,
    contactMul: 1,
    xp: 2,
    texture: 'enemy_splitter',
    splitCount: 2,
    splitType: 'grunt',
  },
};

/** Weighted spawn table. Higher weight = more common. */
export const SPAWN_MIX = [
  { type: 'grunt', weight: 58 },
  { type: 'ranged', weight: 16 },
  { type: 'exploder', weight: 13 },
  { type: 'splitter', weight: 13 },
];

export const ELITE = {
  chance: 0.08,
  affixChance: 0.6,
  hpMul: 5,
  speedMul: 0.9,
  contactMul: 1.4,
  scaleMul: 1.5,
  xp: 5,
  texture: 'enemy_elite',
};

export const BOSS = {
  firstAtMs: 120000,
  everyMs: 150000,
  hp: 900,
  hpPerSpawn: 350,
  speed: 55,
  contactDamage: 14,
  scale: 4,
  texture: 'enemy_boss',
  xp: 25,
  telegraphMs: 620,
  chargeMs: 420,
  chargeSpeed: 520,
  chargeEveryMs: 4200,
  radialEveryMs: 6000,
  radialCount: 12,
  summonEveryMs: 5200,
  summonCount: 4,
  projectileSpeed: 220,
  projectileDamage: 9,
};

export const ENEMY_SHOT = {
  speed: 250,
  lifeMs: 2600,
  scale: 1.4,
  texture: 'shot',
};

/**
 * EXAMPLE WEAPON — ships disabled so the skeleton stays weapon-less.
 * Flip `enabled` to true (and reload) to spawn SampleBlaster in GameScene:
 * it aims at the nearest enemy, fires pooled projectiles and routes damage
 * through `GameScene.damageEnemy`, so XP, kills and level-ups work unchanged.
 */
export const SAMPLE_WEAPON = {
  enabled: false,
  damage: 9,
  fireDelayMs: 380,
  range: 520,
  bulletSpeed: 760,
  bulletLifeMs: 1200,
  spreadStep: 0.14,
  projectiles: 1,
  pierce: 1,
};

/**
 * Arena presets. `spawn` overrides the SPAWN defaults, `overlayAlpha` dims the
 * screen (placeholder for real fog-of-war), `bossEveryMul` scales the boss
 * interval.
 */
export const ARENAS = [
  {
    id: 'neon-drift',
    name: 'NEON DRIFT',
    detail: 'Balanced open floor',
    floorTint: null,
    overlayAlpha: 0,
    eliteChanceMul: 1,
    bossEveryMul: 1,
    spawn: { ...SPAWN },
  },
  {
    id: 'waste-press',
    name: 'WASTE PRESS',
    detail: 'Tighter ring, more elites',
    floorTint: 0x2a0a16,
    overlayAlpha: 0,
    eliteChanceMul: 2.2,
    bossEveryMul: 0.9,
    spawn: { ...SPAWN, baseDelayMs: 900, minDelayMs: 260, delayDecayPerSecond: 14, ringRadius: 560 },
  },
  {
    id: 'blackout',
    name: 'BLACKOUT',
    detail: 'Dim floor, short sight',
    floorTint: 0x05060f,
    overlayAlpha: 0.45,
    eliteChanceMul: 1.2,
    bossEveryMul: 1.1,
    spawn: { ...SPAWN, baseDelayMs: 1000, minDelayMs: 300, delayDecayPerSecond: 13, ringRadius: 680 },
  },
];

/**
 * Level-up pool. Every entry mutates the player, never a weapon, so the pool
 * keeps working no matter what kind of weapon you add later.
 */
export const UPGRADES = [
  {
    id: 'speed',
    name: 'SERVO LEGS',
    detail: '+12% move speed',
    accent: 0xa8ff3e,
    apply: (player) => {
      player.speed = Math.round(player.speed * 1.12);
    },
  },
  {
    id: 'maxhp',
    name: 'NANO PATCH',
    detail: '+25 max HP and heal 25',
    accent: 0x8ef7d1,
    apply: (player) => {
      player.maxHp += 25;
      player.hp = Math.min(player.maxHp, player.hp + 25);
    },
  },
  {
    id: 'regen',
    name: 'FIELD REPAIR',
    detail: 'Heal 40% of max HP',
    accent: 0xffd23e,
    apply: (player) => {
      player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.4));
    },
  },
  {
    id: 'magnet',
    name: 'MAGNET COIL',
    detail: '+60 XP pickup radius',
    accent: 0x7b5cff,
    apply: (player) => {
      player.magnetRadius += 60;
    },
  },
];
