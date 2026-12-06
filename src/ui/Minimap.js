import { ARENA } from '../game/config.js';
import { PALETTE, CSS, FONT } from './theme.js';

const SIZE = 150;
const MARGIN = 24;

/**
 * Corner minimap: arena outline, enemy dots, boss marker, player dot.
 * Reads world coordinates directly, so it needs no per-entity bookkeeping.
 */
export default class Minimap {
  constructor(scene) {
    this.scene = scene;

    const cam = scene.cameras.main;
    this.x = cam.width - SIZE - MARGIN;
    this.y = cam.height - SIZE - MARGIN - 30;

    this.graphics = scene.add.graphics().setScrollFactor(0).setDepth(125);
    this.label = scene.add
      .text(this.x + SIZE / 2, this.y - 10, 'MINIMAP', {
        fontFamily: FONT.mono,
        fontSize: '10px',
        color: CSS.dim,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(126);
  }

  update(state) {
    const g = this.graphics;
    const scaleX = SIZE / ARENA.width;
    const scaleY = SIZE / ARENA.height;

    g.clear();

    g.fillStyle(0x05060f, 0.72);
    g.fillRect(this.x, this.y, SIZE, SIZE);
    g.lineStyle(1, PALETTE.cyan, 0.3);
    g.strokeRect(this.x, this.y, SIZE, SIZE);

    const plotX = (x) => this.x + Phaser.Math.Clamp(x * scaleX, 2, SIZE - 2);
    const plotY = (y) => this.y + Phaser.Math.Clamp(y * scaleY, 2, SIZE - 2);

    g.fillStyle(PALETTE.magenta, 0.75);
    state.enemies.children.each((enemy) => {
      if (!enemy.active || enemy.isBoss) return;
      g.fillRect(plotX(enemy.x) - 1, plotY(enemy.y) - 1, 2, 2);
    });

    if (state.boss && state.boss.active) {
      g.fillStyle(PALETTE.amber, 1);
      g.fillRect(plotX(state.boss.x) - 3, plotY(state.boss.y) - 3, 6, 6);
    }

    g.fillStyle(PALETTE.cyan, 1);
    g.fillRect(plotX(state.player.x) - 2, plotY(state.player.y) - 2, 4, 4);
  }

  destroy() {
    this.graphics.destroy();
    this.label.destroy();
  }
}
