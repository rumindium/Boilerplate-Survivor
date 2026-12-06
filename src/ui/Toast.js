import { CSS, FONT } from './theme.js';

/**
 * One-shot floating message (boss warnings, run events). Re-using the same
 * instance replaces the previous text instead of stacking.
 */
export default class Toast {
  constructor(scene, options = {}) {
    const { y = 660, color = CSS.lime, glow = '#a8ff3e', size = '15px', hold = 1900 } = options;

    this.scene = scene;
    this.y = y;
    this.color = color;
    this.glow = glow;
    this.size = size;
    this.hold = hold;
    this.text = null;
  }

  show(message) {
    if (this.text) {
      this.scene.tweens.killTweensOf(this.text);
      this.text.destroy();
    }

    this.text = this.scene.add
      .text(this.scene.cameras.main.width / 2, this.y, message, {
        fontFamily: FONT.mono,
        fontSize: this.size,
        color: this.color,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(210)
      .setAlpha(0);
    this.text.setShadow(0, 0, this.glow, 14, true, true);

    this.scene.tweens.add({
      targets: this.text,
      alpha: 1,
      y: this.y - 8,
      duration: 200,
      ease: 'Sine.easeOut',
    });

    this.scene.tweens.add({
      targets: this.text,
      alpha: 0,
      delay: this.hold,
      duration: 600,
      onComplete: () => {
        if (this.text) this.text.destroy();
        this.text = null;
      },
    });
  }

  destroy() {
    if (this.text) this.text.destroy();
    this.text = null;
  }
}
