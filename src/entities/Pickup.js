import { PICKUPS } from '../game/config.js';

const TEXTURES = {
  heal: 'pickup_heal',
  bomb: 'pickup_bomb',
};

/**
 * Ground pickup: heals or detonates a small area. Spawned by elites and
 * bosses, magnetised by the player's pickup radius, expires on a timer.
 */
export default class Pickup extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y, kind = 'heal') {
    super(scene, x, y, TEXTURES[kind] || TEXTURES.heal);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.kind = TEXTURES[kind] ? kind : 'heal';
    this.bornAt = scene.elapsed || 0;

    this.setDepth(10);
    this.setScale(1.6);
    this.body.setCircle(6, 0, 0);
    this.setVelocity(Phaser.Math.Between(-70, 70), Phaser.Math.Between(-70, 70));
    this.setDrag(220, 220);
    this.setBlendMode(Phaser.BlendModes.ADD);
  }

  expired(now) {
    return now - this.bornAt > PICKUPS.lifeMs;
  }

  /** Pulls the pickup toward the player when inside the magnet radius. */
  magnetize(player) {
    const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
    if (distance > PICKUPS.magnetRadius) return;

    const speed = Phaser.Math.Clamp(620 - distance * 1.6, 220, 560);
    this.scene.physics.moveTo(this, player.x, player.y, speed);
  }
}
