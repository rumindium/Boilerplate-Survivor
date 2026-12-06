import Projectile from './Projectile.js';
import { SAMPLE_WEAPON } from '../game/config.js';
import { PALETTE } from '../ui/theme.js';

const MUZZLE_OFFSET = 26;

/**
 * EXAMPLE WEAPON — disabled by default (`SAMPLE_WEAPON.enabled` in config.js).
 *
 * It exists to show the whole loop a real weapon needs:
 *   aim → fire pooled projectiles → overlap with the enemy group →
 *   `scene.damageEnemy(enemy, damage)` → XP / kills / level-ups for free.
 *
 * Copy this folder, rename the class, and tune `SAMPLE_WEAPON`; delete the
 * folder if you want the weapon-less skeleton back.
 */
export default class SampleBlaster {
  constructor(scene, owner) {
    this.scene = scene;
    this.owner = owner;
    this.stats = { ...SAMPLE_WEAPON };
    this.nextFireAt = 0;

    this.bullets = scene.physics.add.group({
      classType: Projectile,
      maxSize: 96,
    });

    this.onHit = (bullet, enemy) => this.handleHit(bullet, enemy);
    scene.physics.add.overlap(this.bullets, scene.enemies, this.onHit, undefined, this);
  }

  update(time) {
    if (!this.owner.active || this.scene.isOver || this.scene.paused) return;

    this.ageBullets();

    if (time < this.nextFireAt) return;

    const target = this.scene.nearestEnemy();
    if (!target) return;

    const distance = Phaser.Math.Distance.Between(
      this.owner.x,
      this.owner.y,
      target.x,
      target.y
    );
    if (distance > this.stats.range) return;

    this.nextFireAt = time + this.stats.fireDelayMs;
    this.fireAt(target);
  }

  fireAt(target) {
    const angle = Phaser.Math.Angle.Between(this.owner.x, this.owner.y, target.x, target.y);
    const count = Math.max(1, this.stats.projectiles);
    const offset = -(count - 1) / 2;

    for (let i = 0; i < count; i += 1) {
      const spreadAngle = angle + (offset + i) * this.stats.spreadStep;
      const x = this.owner.x + Math.cos(spreadAngle) * MUZZLE_OFFSET;
      const y = this.owner.y + Math.sin(spreadAngle) * MUZZLE_OFFSET;

      const bullet = this.bullets.get(x, y);
      if (!bullet) continue;

      bullet.fire(x, y, spreadAngle, this.stats);
    }

    this.muzzleFlash(angle);
  }

  muzzleFlash(angle) {
    if (!this.scene.settings.particles) return;

    const flash = this.scene.add
      .image(
        this.owner.x + Math.cos(angle) * MUZZLE_OFFSET,
        this.owner.y + Math.sin(angle) * MUZZLE_OFFSET,
        'glow'
      )
      .setDisplaySize(70, 70)
      .setTint(PALETTE.cyan)
      .setAlpha(0.45)
      .setDepth(17)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      scale: 0.6,
      duration: 110,
      onComplete: () => flash.destroy(),
    });
  }

  handleHit(bullet, enemy) {
    if (!bullet.active || !enemy.active) return;

    this.scene.damageEnemy(enemy, bullet.damage);

    if (bullet.consumePierce()) bullet.kill();
  }

  ageBullets() {
    const now = this.scene.elapsed || 0;

    this.bullets.children.each((bullet) => {
      if (!bullet.active) return;
      if (bullet.expired(now)) bullet.kill();
    });
  }

  destroy() {
    if (this.onHit) this.scene.physics.world.removeCollider?.(this.onHit);
    this.bullets.clear(true, true);
  }
}
