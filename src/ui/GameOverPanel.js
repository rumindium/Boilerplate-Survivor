import NeonButton from './NeonButton.js';
import { PALETTE, CSS, FONT } from './theme.js';

/** End-of-run summary with restart and main-menu actions. */
export default class GameOverPanel {
  constructor(scene, stats, handlers) {
    this.scene = scene;
    this.handlers = handlers;
    this.done = false;

    const cam = scene.cameras.main;
    const cx = cam.width / 2;
    const cy = cam.height / 2;

    this.root = scene.add.container(0, 0).setDepth(220).setScrollFactor(0);

    const shade = scene.add
      .rectangle(cx, cy, cam.width, cam.height, 0x08010a, 0.88)
      .setInteractive();

    const w = 640;
    const h = 460;
    const hw = w / 2;
    const hh = h / 2;
    const cut = 22;

    const panel = scene.add.graphics();
    const points = [
      new Phaser.Geom.Point(cx - hw + cut, cy - hh),
      new Phaser.Geom.Point(cx + hw - cut, cy - hh),
      new Phaser.Geom.Point(cx + hw, cy - hh + cut),
      new Phaser.Geom.Point(cx + hw, cy + hh - cut),
      new Phaser.Geom.Point(cx + hw - cut, cy + hh),
      new Phaser.Geom.Point(cx - hw + cut, cy + hh),
      new Phaser.Geom.Point(cx - hw, cy + hh - cut),
      new Phaser.Geom.Point(cx - hw, cy - hh + cut),
    ];
    panel.fillStyle(PALETTE.panel, 0.97);
    panel.fillPoints(points, true);
    panel.lineStyle(2, PALETTE.magenta, 0.9);
    panel.strokePoints(points, true, true);
    panel.lineStyle(1, PALETTE.cyan, 0.16);
    panel.strokeRect(cx - hw + 10, cy - hh + 10, w - 20, h - 20);

    const title = scene.add
      .text(cx, cy - 138, 'RUN OVER', {
        fontFamily: FONT.mono,
        fontSize: '46px',
        fontStyle: 'bold',
        color: '#ffe9f7',
      })
      .setOrigin(0.5);
    title.setShadow(0, 0, '#ff3ea5', 24, true, true);

    const bonus = stats.bonusCores ? `  (+${stats.bonusCores} ACH)` : '';
    const summary = [
      `SURVIVED   ${this.formatTime(stats.time)}${stats.isNewBest ? '  ◆ NEW BEST' : ''}`,
      `KILLS      ${stats.kills}        LEVEL ${stats.level}`,
      `BOSSES     ${stats.bossKills ?? 0}        ARENA ${stats.arenaName ?? '—'}`,
      `CORES      +${stats.coresEarned ?? 0}${bonus}`,
      `BEST       ${this.formatTime(stats.bestTimeMs ?? stats.time)}`,
    ].join('\n');

    const statsText = scene.add
      .text(cx, cy - 34, summary, {
        fontFamily: FONT.mono,
        fontSize: '17px',
        color: '#c9d8f2',
        align: 'center',
        lineSpacing: 12,
      })
      .setOrigin(0.5);

    const restart = new NeonButton(scene, cx, cy + 84, {
      width: 300,
      height: 56,
      label: 'RUN AGAIN',
      accent: PALETTE.cyan,
      onActivate: () => this.triggerRestart(),
    });
    restart.setFocused(true);

    const menu = new NeonButton(scene, cx, cy + 150, {
      width: 300,
      height: 56,
      label: 'MAIN MENU',
      accent: PALETTE.purple,
      onActivate: () => this.triggerMenu(),
    });
    menu.onHover = () => {
      restart.setFocused(false);
      menu.setFocused(true);
    };
    menu.onOut = () => {
      menu.setFocused(false);
      restart.setFocused(true);
    };

    const hint = scene.add
      .text(cx, cy + hh - 26, 'ENTER / R  RESTART      ESC  MAIN MENU', {
        fontFamily: FONT.mono,
        fontSize: '12px',
        color: CSS.dim,
      })
      .setOrigin(0.5);

    this.root.add([shade, panel, title, statsText, restart, menu, hint]);

    this.onKey = (event) => {
      if (event.key === 'Enter' || event.key === 'r' || event.key === 'R') this.triggerRestart();
      else if (event.key === 'Escape') this.triggerMenu();
    };
    if (scene.input.keyboard) scene.input.keyboard.on('keydown', this.onKey);
  }

  triggerRestart() {
    if (this.done) return;
    this.done = true;
    this.cleanup();
    this.handlers.onRestart();
  }

  triggerMenu() {
    if (this.done) return;
    this.done = true;
    this.cleanup();
    this.handlers.onMenu();
  }

  cleanup() {
    if (this.scene.input.keyboard && this.onKey) {
      this.scene.input.keyboard.off('keydown', this.onKey);
    }
  }

  formatTime(ms) {
    const total = Math.floor(ms / 1000);
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
}
