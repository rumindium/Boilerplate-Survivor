import { ENEMY, ELITE, ENEMY_TYPES } from '../game/config.js';
import { CSS, FONT } from '../ui/theme.js';

const BODY_RADIUS = 7;
const BODY_OFFSET = 3;

/**
 * One enemy archetype instance. `think()` is called every frame by GameScene;
 * the behaviour switch below is the place to add new movement patterns.
 */
export default class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, options = {}) {
    const requested = ENEMY_TYPES[options.type] ? options.type : 'grunt';
    super(scene, x, y, options.elite ? ELITE.texture : ENEMY_TYPES[requested].texture);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const typeId = requested;
    const type = ENEMY_TYPES[typeId];

    this.isBoss = false;
    this.typeId = typeId;
    this.type = type;
    this.elite = !!options.elite;
    this.behavior = type.behavior;
    this.xpValue = type.xp ?? 1;
    this.nextShotAt = 0;

    // Filled in by game/affixes.js for elites.
    this.affix = null;
    this.affixLabel = null;
    this.shield = 0;
    this.regenPerSecond = 0;

    const contactMul = (type.contactMul ?? 1) * (this.elite ? ELITE.contactMul : 1);
    this.contactDamage = options.contactDamage ?? ENEMY.contactDamage * contactMul;

    this.maxHp = options.hp ?? ENEMY.baseHp;
    this.hp = this.maxHp;
    this.speed = options.speed ?? ENEMY.baseSpeed;

    this.setDepth(12);
    this.setScale(type.scale * (this.elite ? ELITE.scaleMul : 1));
    this.body.setCircle(BODY_RADIUS, BODY_OFFSET, BODY_OFFSET);
  }

  /** Small floating tag so an affixed elite explains itself at a glance. */
  showAffixLabel(name) {
    if (!name || this.affixLabel) return;

    this.affixLabel = this.scene.add
      .text(this.x, this.y - 26, name, {
        fontFamily: FONT.mono,
        fontSize: '9px',
        color: CSS.text,
      })
      .setOrigin(0.5)
      .setDepth(14)
      .setAlpha(0.8);
  }

  destroy(fromScene) {
    if (this.affixLabel) {
      this.affixLabel.destroy();
      this.affixLabel = null;
    }
    super.destroy(fromScene);
  }

  /** Hit feedback that works on the Canvas renderer (tints do not). */
  flash() {
    this.setAlpha(0.45);
    this.scene.time.delayedCall(80, () => {
      if (this.active) this.setAlpha(1);
    });
  }

  think(scene, player, time) {
    this.regenerate(scene);
    if (this.affixLabel) this.affixLabel.setPosition(this.x, this.y - 26);

    const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);

    if (this.behavior === 'ranged') {
      this.thinkRanged(scene, player, time, distance);
      return;
    }

    const hurry = this.behavior === 'charge' ? 1.25 : 1;
    scene.physics.moveTo(this, player.x, player.y, this.speed * hurry);
  }

  /** Keeps its distance and fires single shots. */
  thinkRanged(scene, player, time, distance) {
    const keep = this.type.keepDistance;

    if (distance > keep + 40) {
      scene.physics.moveTo(this, player.x, player.y, this.speed);
    } else if (distance < keep - 40) {
      const awayX = this.x * 2 - player.x;
      const awayY = this.y * 2 - player.y;
      scene.physics.moveTo(this, awayX, awayY, this.speed);
    } else {
      this.setVelocity(0, 0);
    }

    if (distance > keep + 220 || time < this.nextShotAt) return;

    this.nextShotAt = time + this.type.fireDelayMs;
    const angle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    scene.spawnEnemyShot(this.x, this.y, angle, this.type.projectileSpeed, this.type.projectileDamage);
  }

  /** Affix: heal over time. No-op unless an affix set regenPerSecond. */
  regenerate(scene) {
    if (this.regenPerSecond <= 0 || this.hp >= this.maxHp) return;

    const delta = scene.game.loop.delta || 16;
    this.hp = Math.min(this.maxHp, this.hp + (this.regenPerSecond * delta) / 1000);
  }

  /** Returns true when this hit was lethal. `shield` is a 0..1 damage cut. */
  applyDamage(amount) {
    const mitigated = Math.max(0, amount) * (1 - this.shield);
    this.hp -= mitigated;
    return this.hp <= 0;
  }
}
