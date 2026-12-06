import { BOSS } from '../game/config.js';
import { bossVariantFor } from '../game/bosses.js';

/**
 * Boss shell: stats, timers, telegraph and volley helpers. The attack pattern
 * itself lives in game/bosses.js so variants stay short.
 */
export default class Boss extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, spawnIndex = 0) {
    super(scene, x, y, BOSS.texture);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.isBoss = true;
    this.spawnIndex = spawnIndex;
    this.variant = bossVariantFor(spawnIndex);
    this.name = this.variant.name;
    this.type = { name: this.variant.name };
    this.behavior = 'boss';
    this.xpValue = BOSS.xp;
    this.contactDamage = BOSS.contactDamage;

    this.maxHp = Math.round((BOSS.hp + spawnIndex * BOSS.hpPerSpawn) * this.variant.hpMul);
    this.hp = this.maxHp;
    this.speed = Math.round(BOSS.speed * this.variant.speedMul);

    this.state = 'idle';
    this.stateUntil = 0;
    this.chargeDir = new Phaser.Math.Vector2(1, 0);
    this.nextChargeAt = BOSS.chargeEveryMs;
    this.nextRadialAt = BOSS.radialEveryMs;
    this.nextAimedAt = BOSS.chargeEveryMs;
    this.nextSummonAt = BOSS.summonEveryMs;

    this.setDepth(13);
    this.setScale(BOSS.scale);
    this.body.setCircle(7, 3, 3);
  }

  think(scene, player, time) {
    this.variant.think(this, scene, player, time);
  }

  /** Stops, dims, then the variant turns `state` into a dash on its next tick. */
  beginTelegraph(player, durationMs) {
    this.chargeDir = new Phaser.Math.Vector2(player.x - this.x, player.y - this.y).normalize();
    this.setVelocity(0, 0);
    this.setAlpha(0.55);
    this.state = 'telegraph';
    // GameScene passes run time (elapsed) into think(), so stay on that clock.
    this.stateUntil = (this.scene.elapsed || 0) + durationMs;
  }

  fireRadial(scene) {
    for (let i = 0; i < BOSS.radialCount; i += 1) {
      const angle = (Math.PI * 2 * i) / BOSS.radialCount;
      scene.spawnEnemyShot(this.x, this.y, angle, BOSS.projectileSpeed, BOSS.projectileDamage);
    }
  }

  /** A fan of shots aimed at the player; also used by non-rotating variants. */
  fireAimed(scene, player, count = 3, spread = 0.16) {
    const base = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    const offset = -(count - 1) / 2;

    for (let i = 0; i < count; i += 1) {
      const angle = base + (offset + i) * spread;
      scene.spawnEnemyShot(this.x, this.y, angle, BOSS.projectileSpeed, BOSS.projectileDamage);
    }
  }

  /** Hit feedback that works on the Canvas renderer (tints do not). */
  flash() {
    this.setAlpha(0.45);
    this.scene.time.delayedCall(80, () => {
      if (this.active && this.state !== 'telegraph') this.setAlpha(1);
    });
  }

  applyDamage(amount) {
    this.hp -= Math.max(0, amount);
    return this.hp <= 0;
  }
}
