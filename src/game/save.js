/**
 * Progress persistence via localStorage.
 * Falls back to in-memory state when storage is unavailable (private mode,
 * blocked storage), so the game still runs for the session.
 *
 * Schema v2 adds characters, achievements, cleared arenas and settings.
 * Older saves are upgraded field by field in `normalize()`.
 */

import { evaluateAchievements } from './achievements.js';
import { CHARACTERS, getCharacter } from './characters.js';
import { appendRun, normalizeHistory } from './runHistory.js';

const STORAGE_KEY = 'boilerplate-survivor.save.v1';
const SAVE_VERSION = 2;

const DEFAULT_SAVE = {
  version: SAVE_VERSION,
  bestTimeMs: 0,
  totalKills: 0,
  runs: 0,
  cores: 0,
  upgrades: {
    vitality: 0,
    magnet: 0,
    thrusters: 0,
  },
  characters: {},
  selectedCharacter: 'scout',
  achievements: {},
  arenasCleared: {},
  history: [],
  settings: {
    sfx: true,
    shake: true,
    particles: true,
  },
};

/** Simple permanent upgrades bought with cores between runs. */
export const UPGRADE_DEFS = [
  {
    id: 'vitality',
    name: 'VITALITY',
    detail: '+10 starting max HP',
    maxLevel: 5,
    baseCost: 1,
    accent: 0x38f8ff,
  },
  {
    id: 'magnet',
    name: 'MAGNET',
    detail: '+12% XP pickup radius',
    maxLevel: 5,
    baseCost: 1,
    accent: 0xff3ea5,
  },
  {
    id: 'thrusters',
    name: 'THRUSTERS',
    detail: '+4% move speed',
    maxLevel: 5,
    baseCost: 1,
    accent: 0xa8ff3e,
  },
];

let storage = null;
let cached = null;

function getStorage() {
  if (storage !== null) return storage;

  try {
    const probe = '__bs_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    storage = window.localStorage;
  } catch {
    storage = false;
  }

  return storage;
}

function freshSave() {
  return {
    ...DEFAULT_SAVE,
    upgrades: { ...DEFAULT_SAVE.upgrades },
    characters: {},
    achievements: {},
    arenasCleared: {},
    history: [],
    settings: { ...DEFAULT_SAVE.settings },
  };
}

function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : fallback;
}

function normalize(raw) {
  const save = freshSave();
  if (!raw || typeof raw !== 'object') {
    CHARACTERS.forEach((character) => {
      save.characters[character.id] = character.cost === 0 ? 1 : 0;
    });
    return save;
  }

  save.bestTimeMs = toNumber(raw.bestTimeMs);
  save.totalKills = Math.floor(toNumber(raw.totalKills));
  save.runs = Math.floor(toNumber(raw.runs));
  save.cores = Math.floor(toNumber(raw.cores));

  const upgrades = raw.upgrades && typeof raw.upgrades === 'object' ? raw.upgrades : {};
  UPGRADE_DEFS.forEach((def) => {
    save.upgrades[def.id] = Math.min(def.maxLevel, Math.floor(toNumber(upgrades[def.id])));
  });

  // Free survivors are always owned; paid ones only when the save says so.
  const owned = raw.characters && typeof raw.characters === 'object' ? raw.characters : {};
  CHARACTERS.forEach((character) => {
    save.characters[character.id] = character.cost === 0 || owned[character.id] ? 1 : 0;
  });

  if (typeof raw.selectedCharacter === 'string' && save.characters[raw.selectedCharacter]) {
    save.selectedCharacter = raw.selectedCharacter;
  }

  if (raw.achievements && typeof raw.achievements === 'object') {
    Object.keys(raw.achievements).forEach((id) => {
      if (raw.achievements[id]) save.achievements[id] = true;
    });
  }

  if (raw.arenasCleared && typeof raw.arenasCleared === 'object') {
    Object.keys(raw.arenasCleared).forEach((id) => {
      if (raw.arenasCleared[id]) save.arenasCleared[id] = true;
    });
  }

  save.history = normalizeHistory(raw.history);

  const settings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  Object.keys(save.settings).forEach((key) => {
    if (typeof settings[key] === 'boolean') save.settings[key] = settings[key];
  });

  return save;
}

function persist(save) {
  const store = getStorage();
  if (!store) return;

  try {
    store.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Storage full or blocked: keep the in-memory copy.
  }
}

export function loadSave() {
  if (cached) return cached;

  const store = getStorage();
  if (!store) {
    cached = normalize(null);
    return cached;
  }

  try {
    const raw = store.getItem(STORAGE_KEY);
    cached = normalize(raw ? JSON.parse(raw) : null);
  } catch {
    cached = normalize(null);
  }

  return cached;
}

export function upgradeCost(def, level) {
  return def.baseCost + level;
}

/** Wipes every saved value back to defaults. */
export function resetSave() {
  cached = normalize(null);

  const store = getStorage();
  if (store) {
    try {
      store.removeItem(STORAGE_KEY);
    } catch {
      // Ignore blocked storage; the in-memory reset still applies.
    }
  }

  return cached;
}

/**
 * Records a finished run, awards cores and unlocks achievements.
 * Cores scale with kills, time survived and bosses killed.
 */
export function recordRun({ timeMs, kills = 0, level = 1, bossKills = 0, arenaId = null }) {
  const save = loadSave();
  const seconds = Math.floor(Math.max(0, timeMs) / 1000);
  const coresEarned = 1 + Math.floor(kills / 10) + Math.floor(seconds / 60) + bossKills * 2;
  const isNewBest = Math.round(timeMs) > save.bestTimeMs;

  save.runs += 1;
  save.totalKills += Math.max(0, Math.floor(kills));
  save.cores += coresEarned;
  if (isNewBest) save.bestTimeMs = Math.round(timeMs);
  if (arenaId) save.arenasCleared[arenaId] = true;

  const unlocked = evaluateAchievements(save, {
    timeMs,
    kills,
    level,
    bossKills,
    arenaId,
  });
  const bonusCores = unlocked.reduce((sum, achievement) => sum + achievement.reward, 0);
  save.cores += bonusCores;

  save.history = appendRun(save.history, {
    timeMs: Math.round(Math.max(0, timeMs)),
    kills: Math.max(0, Math.floor(kills)),
    level,
    bossKills,
    arenaId: arenaId || 'unknown',
    cores: coresEarned + bonusCores,
    at: Date.now(),
  });

  persist(save);

  return {
    coresEarned,
    bonusCores,
    unlocked,
    isNewBest,
    bestTimeMs: save.bestTimeMs,
    totalKills: save.totalKills,
    runs: save.runs,
    cores: save.cores,
  };
}

export function buyUpgrade(id) {
  const save = loadSave();
  const def = UPGRADE_DEFS.find((entry) => entry.id === id);
  if (!def) return { ok: false, reason: 'unknown' };

  const level = save.upgrades[id] || 0;
  if (level >= def.maxLevel) return { ok: false, reason: 'maxed' };

  const cost = upgradeCost(def, level);
  if (save.cores < cost) return { ok: false, reason: 'cores' };

  save.cores -= cost;
  save.upgrades[id] = level + 1;
  persist(save);

  return { ok: true, level: level + 1, cost, cores: save.cores };
}

/** Buys a survivor with cores. Free survivors are owned from the start. */
export function unlockCharacter(id) {
  const save = loadSave();
  const character = getCharacter(id);

  if (save.characters[id]) return { ok: false, reason: 'owned' };
  if (save.cores < character.cost) return { ok: false, reason: 'cores' };

  save.cores -= character.cost;
  save.characters[id] = 1;
  persist(save);

  return { ok: true, cores: save.cores, cost: character.cost };
}

export function selectCharacter(id) {
  const save = loadSave();
  if (!save.characters[id]) return { ok: false, reason: 'locked' };

  save.selectedCharacter = id;
  persist(save);

  return { ok: true, id };
}

/** True when a save blob exists in storage (useful for onboarding flows). */
export function hasSavedProgress() {
  const store = getStorage();
  if (!store) return false;

  try {
    return !!store.getItem(STORAGE_KEY);
  } catch {
    return false;
  }
}

/** Pretty-printed save blob, for an export/backup button. */
export function exportSave() {
  return JSON.stringify(loadSave(), null, 2);
}

/**
 * Replaces the save with an exported blob. The payload is normalised, so an
 * older or partially hand-edited file still loads.
 */
export function importSave(json) {
  let parsed;

  try {
    parsed = typeof json === 'string' ? JSON.parse(json) : json;
  } catch {
    return { ok: false, reason: 'json' };
  }

  if (!parsed || typeof parsed !== 'object') return { ok: false, reason: 'shape' };

  cached = normalize(parsed);
  persist(cached);

  return { ok: true, save: cached };
}

/** Settings are boolean switches; unknown keys are ignored. */
export function setSetting(key, value) {
  const save = loadSave();
  if (!(key in save.settings)) return save.settings;

  save.settings[key] = !!value;
  persist(save);

  return save.settings;
}

/** Applies permanent upgrade levels to a fresh player. */
export function applyPermanentBonuses(player) {
  const { vitality, magnet, thrusters } = loadSave().upgrades;

  player.maxHp += 10 * vitality;
  player.hp = player.maxHp;
  player.magnetRadius = Math.round(player.magnetRadius * (1 + 0.12 * magnet));
  player.speed = Math.round(player.speed * (1 + 0.04 * thrusters));
}

export function formatDuration(ms) {
  const total = Math.floor(Math.max(0, ms) / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
