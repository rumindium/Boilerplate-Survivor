import { SAMPLE_WEAPON } from '../game/config.js';

/**
 * One bullet in the sample weapon's pool.
 *
 * Projectiles are recycled by a physics group, so this class only deals with
 * "reset me and fly" plus the lifetime check. Damage and pierce are read back
 * by SampleBlaster when the overlap fires.
 */
export default class Projectile extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y) {
    super(scene, x, y, 'plasma');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(16);
    this.setScale(1.4);
    this.setBlendMode(Phaser.BlendModes.ADD);

    this.damage = 0;
    this.pierce = 1;
    this.bornAt = 0;
  }

  /** Activates the body and sends it along `angle`. */
  fire(x, y, angle, stats = SAMPLE_WEAPON) {
    this.enableBody(true, x, y, true, true);

    this.setRotation(angle);
    this.setScale(1.4);
    this.damage = stats.damage;
    this.pierce = stats.pierce;
    this.bornAt = this.scene.elapsed || 0;

    if (this.body) this.body.setSize(16, 6, true);

    this.setVelocity(Math.cos(angle) * stats.bulletSpeed, Math.sin(angle) * stats.bulletSpeed);
  }

  expired(now = this.scene.elapsed || 0) {
    return now - this.bornAt > SAMPLE_WEAPON.bulletLifeMs;
  }

  kill() {
    this.disableBody(true, true);
  }

  /** Returns true when there is no pierce left. */
  consumePierce() {
    this.pierce -= 1;
    return this.pierce <= 0;
  }
}
