import { ARENAS } from './config.js';

/**
 * Milestone checks, evaluated once when a run ends.
 * `test(save, run)` receives the persisted save plus the finished run summary.
 */
export const ACHIEVEMENTS = [
  {
    id: 'first_run',
    name: 'FIRST STEPS',
    detail: 'Finish a run',
    reward: 1,
    test: (save, run) => run.timeMs > 0,
  },
  {
    id: 'survive_180',
    name: 'THREE MINUTES',
    detail: 'Survive 3:00 in one run',
    reward: 2,
    test: (save, run) => run.timeMs >= 180000,
  },
  {
    id: 'kills_100',
    name: 'CENTURION',
    detail: '100 kills in one run',
    reward: 2,
    test: (save, run) => run.kills >= 100,
  },
  {
    id: 'level_10',
    name: 'TEN DEEP',
    detail: 'Reach level 10 in one run',
    reward: 2,
    test: (save, run) => run.level >= 10,
  },
  {
    id: 'boss_slayer',
    name: 'GIANT SLAYER',
    detail: 'Defeat a boss',
    reward: 3,
    test: (save, run) => run.bossKills >= 1,
  },
  {
    id: 'world_tour',
    name: 'WORLD TOUR',
    detail: 'Finish a run in every arena',
    reward: 3,
    test: (save) => Object.keys(save.arenasCleared || {}).length >= ARENAS.length,
  },
];

/**
 * Marks newly earned achievements on the save and returns them so the caller
 * can award cores and show a summary. Does not persist by itself.
 */
export function evaluateAchievements(save, run) {
  const unlocked = [];

  ACHIEVEMENTS.forEach((achievement) => {
    if (save.achievements[achievement.id]) return;
    if (!achievement.test(save, run)) return;

    save.achievements[achievement.id] = true;
    unlocked.push(achievement);
  });

  return unlocked;
}

/** Rows for the achievements panel: everything, with earned state. */
export function achievementRows(save) {
  return ACHIEVEMENTS.map((achievement) => ({
    ...achievement,
    earned: !!save.achievements[achievement.id],
  }));
}
