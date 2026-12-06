/**
 * Playable survivors. Stats multiply the base PLAYER values *after* permanent
 * upgrades are applied, so all balance stays in config.js.
 */
export const CHARACTERS = [
  {
    id: 'scout',
    name: 'SCOUT',
    detail: 'Balanced baseline survivor',
    cost: 0,
    accent: 0x38f8ff,
    stats: { maxHpMul: 1, speedMul: 1, magnetMul: 1 },
  },
  {
    id: 'bruiser',
    name: 'BRUISER',
    detail: '+40% max HP, -10% speed',
    cost: 3,
    accent: 0xff3ea5,
    stats: { maxHpMul: 1.4, speedMul: 0.9, magnetMul: 1 },
  },
  {
    id: 'engineer',
    name: 'ENGINEER',
    detail: '+50% pickup radius, -20% max HP',
    cost: 3,
    accent: 0xa8ff3e,
    stats: { maxHpMul: 0.8, speedMul: 1.05, magnetMul: 1.5 },
  },
];

export function getCharacter(id) {
  return CHARACTERS.find((character) => character.id === id) || CHARACTERS[0];
}

/** Applies the selected survivor on top of permanent bonuses. */
export function applyCharacterStats(player, id) {
  const character = getCharacter(id);

  player.maxHp = Math.round(player.maxHp * character.stats.maxHpMul);
  player.hp = player.maxHp;
  player.speed = Math.round(player.speed * character.stats.speedMul);
  player.magnetRadius = Math.round(player.magnetRadius * character.stats.magnetMul);

  return character;
}
