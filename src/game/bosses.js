import { BOSS } from './config.js';

/**
 * Boss variants. Each one exposes stat multipliers plus a `think()` that gets
 * the boss instance, so shared helpers (telegraph, radial, aimed volley) stay
 * on Boss itself and the variant only decides *what to do next*.
 *
 * Variants rotate by spawn index, so run 1 gets RAM, run 2 TURRET, run 3 BROOD.
 */
export const BOSS_VARIANTS = [
  {
    id: 'ram',
    name: 'RAM',
    detail: 'Telegraphed charges plus radial volleys',
    hpMul: 1,
    speedMul: 1,
    think(boss, scene, player, time) {
      if (boss.state === 'telegraph') {
        boss.setVelocity(0, 0);
        if (time < boss.stateUntil) return;

        boss.setAlpha(1);
        boss.setVelocity(boss.chargeDir.x * BOSS.chargeSpeed, boss.chargeDir.y * BOSS.chargeSpeed);
        boss.state = 'charge';
        boss.stateUntil = time + BOSS.chargeMs;
        return;
      }

      if (boss.state === 'charge') {
        if (time < boss.stateUntil) return;
        boss.state = 'idle';
        boss.nextChargeAt = time + BOSS.chargeEveryMs;
        return;
      }

      scene.physics.moveTo(boss, player.x, player.y, boss.speed);

      if (time >= boss.nextChargeAt) {
        boss.beginTelegraph(player, BOSS.telegraphMs);
        return;
      }

      if (time >= boss.nextRadialAt) {
        boss.nextRadialAt = time + BOSS.radialEveryMs;
        boss.fireRadial(scene);
      }
    },
  },
  {
    id: 'turret',
    name: 'TURRET',
    detail: 'Keeps its distance and shoots aimed bursts',
    hpMul: 1.2,
    speedMul: 0.55,
    think(boss, scene, player, time) {
      const keep = 430;
      const distance = Phaser.Math.Distance.Between(boss.x, boss.y, player.x, player.y);

      if (distance > keep + 60) {
        scene.physics.moveTo(boss, player.x, player.y, boss.speed);
      } else if (distance < keep - 60) {
        scene.physics.moveTo(boss, boss.x * 2 - player.x, boss.y * 2 - player.y, boss.speed);
      } else {
        boss.setVelocity(0, 0);
      }

      if (time >= boss.nextAimedAt) {
        boss.nextAimedAt = time + BOSS.chargeEveryMs;
        boss.fireAimed(scene, player, 3, 0.18);
      }

      if (time >= boss.nextRadialAt) {
        boss.nextRadialAt = time + BOSS.radialEveryMs;
        boss.fireRadial(scene);
      }
    },
  },
  {
    id: 'brood',
    name: 'BROOD',
    detail: 'Spawns grunts and closes the gap',
    hpMul: 0.9,
    speedMul: 1.15,
    think(boss, scene, player, time) {
      scene.physics.moveTo(boss, player.x, player.y, boss.speed);

      if (time >= boss.nextSummonAt) {
        boss.nextSummonAt = time + BOSS.summonEveryMs;
        for (let i = 0; i < BOSS.summonCount; i += 1) {
          scene.spawnEnemy(scene.elapsed / 1000, 'grunt', {
            x: boss.x + Phaser.Math.Between(-60, 60),
            y: boss.y + Phaser.Math.Between(-60, 60),
          });
        }
      }

      if (time >= boss.nextRadialAt) {
        boss.nextRadialAt = time + BOSS.radialEveryMs;
        boss.fireRadial(scene);
      }
    },
  },
];

export function bossVariantFor(index) {
  return BOSS_VARIANTS[index % BOSS_VARIANTS.length];
}
