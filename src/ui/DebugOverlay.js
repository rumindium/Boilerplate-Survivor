import { CSS, FONT } from './theme.js';

/**
 * F1 overlay: frame rate, entity counts and run clocks. Handy while building
 * weapons and tuning spawn pressure; costs nothing while hidden.
 */
export default class DebugOverlay {
  constructor(scene) {
    this.scene = scene;
    this.visible = false;

    this.text = scene.add
      .text(30, 96, '', {
        fontFamily: FONT.mono,
        fontSize: '12px',
        color: CSS.muted,
        lineSpacing: 4,
      })
      .setScrollFactor(0)
      .setDepth(200)
      .setVisible(false);

    this.onKey = (event) => {
      if (event.key !== 'F1' && event.key !== '`') return;
      event.preventDefault?.();
      this.toggle();
    };

    if (scene.input.keyboard) scene.input.keyboard.on('keydown', this.onKey);
  }

  toggle() {
    this.visible = !this.visible;
    this.text.setVisible(this.visible);
  }

  update(stats = {}) {
    if (!this.visible) return;

    const fps = Math.round(this.scene.game.loop.actualFps || 0);
    const lines = [
      `FPS   ${fps}`,
      `TIME  ${(stats.elapsed / 1000 || 0).toFixed(1)}s`,
      `HP    ${Math.ceil(stats.hp ?? 0)} / ${stats.maxHp ?? 0}`,
      `ENEMY ${stats.enemies ?? 0}`,
      `SHOTS ${stats.shots ?? 0}`,
      `ORBS  ${stats.orbs ?? 0}`,
      `LV    ${stats.level ?? 0}   XP ${Math.floor(stats.xp ?? 0)} / ${stats.xpToNext ?? 0}`,
      `DPS   ${(stats.dps ?? 0).toFixed ? stats.dps.toFixed(1) : stats.dps ?? 0}`,
    ];

    this.text.setText(lines.join('\n'));
  }

  destroy() {
    if (this.scene.input.keyboard && this.onKey) {
      this.scene.input.keyboard.off('keydown', this.onKey);
    }
    this.text.destroy();
  }
}
