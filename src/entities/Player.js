import { PLAYER, XP } from '../game/config.js';

/** The survivor: physics sprite plus run stats. Movement is driven by GameScene. */
export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'player');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(20);
    this.setScale(1.8);
    this.setCollideWorldBounds(true);
    this.body.setCircle(PLAYER.radius, 8 - PLAYER.radius, 8 - PLAYER.radius);

    this.maxHp = PLAYER.maxHp;
    this.hp = PLAYER.maxHp;
    this.speed = PLAYER.speed;
    this.magnetRadius = XP.magnetRadius;
    this.invulnUntil = 0;
    this.dead = false;
    this.facing = new Phaser.Math.Vector2(1, 0);
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);

    // Blink while recovering from a hit.
    const elapsed = this.scene.elapsed || 0;
    const blinking = elapsed < this.invulnUntil && Math.floor(elapsed / 90) % 2 === 0;
    this.setAlpha(blinking ? 0.35 : 1);
  }

  /** Returns false while the invulnerability window is still active. */
  takeDamage(amount, at) {
    if (this.dead || at < this.invulnUntil) return false;

    this.hp = Math.max(0, this.hp - amount);
    this.invulnUntil = at + PLAYER.invulnMs;
    if (this.hp <= 0) this.dead = true;

    return true;
  }
}
