import { CSS, FONT } from './theme.js';

const POOL_SIZE = 24;

/**
 * Floating damage numbers. Kept deliberately tiny: a fixed pool of text
 * objects, reused oldest-first, so a busy fight does not allocate forever.
 */
export default class FloatingText {
  constructor(scene) {
    this.scene = scene;
    this.pool = [];
    this.cursor = 0;

    for (let i = 0; i < POOL_SIZE; i += 1) {
      const text = scene.add
        .text(0, 0, '', {
          fontFamily: FONT.mono,
          fontSize: '13px',
          color: CSS.text,
        })
        .setOrigin(0.5)
        .setDepth(30)
        .setVisible(false);

      this.pool.push(text);
    }
  }

  spawn(x, y, value, color = '#eafcff') {
    const text = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % POOL_SIZE;

    this.scene.tweens.killTweensOf(text);

    text
      .setPosition(x + Phaser.Math.Between(-6, 6), y - 10)
      .setText(String(Math.round(value)))
      .setColor(color)
      .setAlpha(1)
      .setVisible(true);

    this.scene.tweens.add({
      targets: text,
      y: y - 34,
      alpha: 0,
      duration: 520,
      ease: 'Sine.easeOut',
      onComplete: () => text.setVisible(false),
    });
  }

  destroy() {
    this.pool.forEach((text) => text.destroy());
    this.pool = [];
  }
}
