/**
 * Recent run log: a capped list stored in the save file, newest first.
 * Pure helpers so the UI never mutates the save directly.
 */
export const HISTORY_LIMIT = 10;

const toCount = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.floor(number) : fallback;
};

export function appendRun(history, run) {
  const list = Array.isArray(history) ? history.slice() : [];
  list.unshift(run);
  return list.slice(0, HISTORY_LIMIT);
}

export function normalizeHistory(raw) {
  if (!Array.isArray(raw)) return [];

  return raw.slice(0, HISTORY_LIMIT).map((entry) => {
    const record = entry && typeof entry === 'object' ? entry : {};

    return {
      timeMs: toCount(record.timeMs),
      kills: toCount(record.kills),
      level: Math.max(1, toCount(record.level, 1)),
      bossKills: toCount(record.bossKills),
      cores: toCount(record.cores),
      arenaId: typeof record.arenaId === 'string' ? record.arenaId : 'unknown',
      at: toCount(record.at),
    };
  });
}

/** Aggregate numbers for the history header. */
export function historyStats(history) {
  const list = Array.isArray(history) ? history : [];
  if (list.length === 0) {
    return { count: 0, bestTimeMs: 0, averageTimeMs: 0, totalKills: 0 };
  }

  const totalTime = list.reduce((sum, run) => sum + (run.timeMs || 0), 0);
  const totalKills = list.reduce((sum, run) => sum + (run.kills || 0), 0);

  return {
    count: list.length,
    bestTimeMs: Math.max(...list.map((run) => run.timeMs || 0)),
    averageTimeMs: Math.round(totalTime / list.length),
    totalKills,
  };
}
