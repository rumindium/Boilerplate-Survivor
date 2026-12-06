import { CSS, FONT } from './theme.js';

const DEFAULT_LINE = 'WASD MOVE   ·   SPACE DASH   ·   ESC PAUSE   ·   1 2 3 PICK';

/**
 * Onboarding hint for the first seconds of a run. Fades itself out so it never
 * competes with the HUD, and costs one text object.
 */
export default class ControlsHint {
  constructor(scene, options = {}) {
    const { line = DEFAULT_LINE, y = 700, holdMs = 6000 } = options;

    this.scene = scene;
    this.text = scene.add
      .text(scene.cameras.main.width / 2, y, line, {
        fontFamily: FONT.mono,
        fontSize: '12px',
        color: CSS.dim,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(122)
      .setAlpha(0.85);

    scene.tweens.add({
      targets: this.text,
      alpha: 0,
      delay: holdMs,
      duration: 900,
      onComplete: () => this.text.setVisible(false),
    });
  }

  show() {
    this.text.setVisible(true).setAlpha(0.85);
  }

  hide() {
    this.text.setVisible(false);
  }

  destroy() {
    this.text.destroy();
  }
}
