import { ELITE } from './config.js';

/**
 * Elite affixes: one extra modifier rolled onto an elite spawn. Keep them
 * stackable-free (one affix per elite) so a pack never becomes unreadable.
 *
 * Each `apply(enemy)` may touch anything on the Enemy instance: hp, speed,
 * shield, regen, xpValue. Add a visual hook in Enemy if you want icons.
 */
export const AFFIXES = [
  {
    id: 'swift',
    name: 'SWIFT',
    weight: 3,
    apply: (enemy) => {
      enemy.speed = Math.round(enemy.speed * 1.35);
    },
  },
  {
    id: 'armored',
    name: 'ARMORED',
    weight: 2,
    apply: (enemy) => {
      enemy.shield = 0.45;
    },
  },
  {
    id: 'regen',
    name: 'REGEN',
    weight: 2,
    apply: (enemy) => {
      enemy.regenPerSecond = 6;
    },
  },
  {
    id: 'frail',
    name: 'FRAIL',
    weight: 1,
    apply: (enemy) => {
      enemy.maxHp = Math.max(1, Math.round(enemy.maxHp * 0.6));
      enemy.hp = enemy.maxHp;
      enemy.xpValue += 2;
    },
  },
];

/** Weighted pick, independent of Phaser's RNG so runs can be seeded. */
export function rollAffix(rng) {
  if (!rng || typeof rng.weighted !== 'function') return null;
  return rng.weighted(AFFIXES);
}

/**
 * Rolls and applies an affix. Returns the applied affix, or null when this
 * elite rolled nothing.
 */
export function applyAffix(enemy, rng, chance = ELITE.affixChance) {
  if (!rng || !rng.chance(chance)) return null;

  const affix = rollAffix(rng);
  if (!affix) return null;

  affix.apply(enemy);
  enemy.affix = affix.id;

  return affix;
}

/** Label used by the debug overlay and any future icon pass. */
export function affixName(id) {
  const affix = AFFIXES.find((entry) => entry.id === id);
  return affix ? affix.name : '';
}
