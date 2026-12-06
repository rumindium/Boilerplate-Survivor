import NeonButton from './NeonButton.js';
import { PALETTE, CSS, FONT } from './theme.js';

const PANEL_W = 460;
const PANEL_H = 360;

/**
 * In-run pause menu. Depth sits above the HUD, so it must clean itself up on
 * every exit path (`destroy()`), including the keyboard shortcuts.
 */
export default class PausePanel {
  constructor(scene, stats, handlers = {}) {
    this.scene = scene;
    this.handlers = handlers;
    this.closed = false;

    const cam = scene.cameras.main;
    this.cx = cam.width / 2;
    this.cy = cam.height / 2;

    this.root = scene.add.container(0, 0).setDepth(190).setScrollFactor(0);

    const shade = scene.add
      .rectangle(this.cx, this.cy, cam.width, cam.height, 0x02030a, 0.78)
      .setInteractive();
    this.root.add(shade);

    const hw = PANEL_W / 2;
    const hh = PANEL_H / 2;
    const cut = 16;
    const points = [
      new Phaser.Geom.Point(this.cx - hw + cut, this.cy - hh),
      new Phaser.Geom.Point(this.cx + hw - cut, this.cy - hh),
      new Phaser.Geom.Point(this.cx + hw, this.cy - hh + cut),
      new Phaser.Geom.Point(this.cx + hw, this.cy + hh - cut),
      new Phaser.Geom.Point(this.cx + hw - cut, this.cy + hh),
      new Phaser.Geom.Point(this.cx - hw + cut, this.cy + hh),
      new Phaser.Geom.Point(this.cx - hw, this.cy + hh - cut),
      new Phaser.Geom.Point(this.cx - hw, this.cy - hh + cut),
    ];

    const panel = scene.add.graphics();
    panel.fillStyle(PALETTE.panel, 0.97);
    panel.fillPoints(points, true);
    panel.lineStyle(2, PALETTE.cyan, 0.85);
    panel.strokePoints(points, true, true);
    this.root.add(panel);

    const title = scene.add
      .text(this.cx, this.cy - hh + 48, 'PAUSED', {
        fontFamily: FONT.mono,
        fontSize: '32px',
        fontStyle: 'bold',
        color: '#eafcff',
      })
      .setOrigin(0.5);
    title.setShadow(0, 0, '#38f8ff', 18, true, true);
    this.root.add(title);

    const summary = scene.add
      .text(
        this.cx,
        this.cy - hh + 94,
        `SURVIVED ${this.formatTime(stats.time)}   ·   KILLS ${stats.kills}   ·   LV ${stats.level}`,
        {
          fontFamily: FONT.mono,
          fontSize: '13px',
          color: CSS.muted,
        }
      )
      .setOrigin(0.5);
    this.root.add(summary);

    this.resumeButton = new NeonButton(scene, this.cx, this.cy - 12, {
      width: 280,
      height: 48,
      label: 'RESUME',
      accent: PALETTE.cyan,
      onActivate: () => this.resume(),
    });
    this.resumeButton.setFocused(true);

    this.restartButton = new NeonButton(scene, this.cx, this.cy + 56, {
      width: 280,
      height: 48,
      label: 'RESTART RUN',
      accent: PALETTE.amber,
      onActivate: () => this.restart(),
    });

    this.menuButton = new NeonButton(scene, this.cx, this.cy + 124, {
      width: 280,
      height: 48,
      label: 'MAIN MENU',
      accent: PALETTE.purple,
      onActivate: () => this.toMenu(),
    });

    const hint = scene.add
      .text(this.cx, this.cy + hh - 24, 'ESC  RESUME      R  RESTART', {
        fontFamily: FONT.mono,
        fontSize: '11px',
        color: CSS.dim,
      })
      .setOrigin(0.5);

    this.root.add([this.resumeButton, this.restartButton, this.menuButton, hint]);

    // Keyboard shortcuts are handled by GameScene, which owns the pause state.
    scene.tweens.add({ targets: this.root, alpha: { from: 0, to: 1 }, duration: 120 });
  }

  finish() {
    if (this.closed) return false;
    this.closed = true;
    this.root.destroy(true);

    return true;
  }

  resume() {
    if (this.finish()) this.handlers.onResume?.();
  }

  restart() {
    if (this.finish()) this.handlers.onRestart?.();
  }

  toMenu() {
    if (this.finish()) this.handlers.onMenu?.();
  }

  formatTime(ms) {
    const total = Math.floor(ms / 1000);
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
}
