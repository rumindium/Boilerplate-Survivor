import { ARENAS, ELITE } from '../game/config.js';
import { PALETTE, CSS, FONT } from '../ui/theme.js';

/**
 * Builds the arena and owns its per-arena tuning. Swap the floor art, the
 * overlay or the spawn numbers here; GameScene only reads the getters.
 */
export default class ArenaManager {
  constructor(scene, index = 0) {
    this.scene = scene;
    this.index = ((index % ARENAS.length) + ARENAS.length) % ARENAS.length;
    this.arena = ARENAS[this.index];
  }

  get spawn() {
    return this.arena.spawn;
  }

  build(width, height) {
    const scene = this.scene;

    const floor = scene.add
      .tileSprite(0, 0, width, height, 'floor')
      .setOrigin(0)
      .setDepth(-10);

    if (this.arena.floorTint !== null) floor.setTint(this.arena.floorTint);

    const border = scene.add.graphics().setDepth(-5);
    border.lineStyle(6, PALETTE.magenta, 0.45);
    border.strokeRect(3, 3, width - 6, height - 6);
    border.lineStyle(2, PALETTE.cyan, 0.28);
    border.strokeRect(24, 24, width - 48, height - 48);

    // Corner brackets.
    border.lineStyle(8, PALETTE.cyan, 0.6);
    const arm = 70;
    const inset = 26;
    const corners = [
      [inset, inset, 1, 1],
      [width - inset, inset, -1, 1],
      [inset, height - inset, 1, -1],
      [width - inset, height - inset, -1, -1],
    ];
    corners.forEach(([x, y, sx, sy]) => {
      border.lineBetween(x, y, x + arm * sx, y);
      border.lineBetween(x, y, x, y + arm * sy);
    });

    scene.add
      .text(width / 2, 70, `ARENA 0${this.index + 1}  ·  ${this.arena.name}`, {
        fontFamily: FONT.mono,
        fontSize: '18px',
        color: CSS.dim,
      })
      .setOrigin(0.5)
      .setAlpha(0.5);

    if (this.arena.overlayAlpha > 0) {
      // Placeholder for real fog-of-war: a flat dimmer on the camera.
      scene.add
        .rectangle(0, 0, scene.cameras.main.width, scene.cameras.main.height, 0x02030a, this.arena.overlayAlpha)
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(100);
    }

    return this.arena;
  }

  spawnDelayMs(seconds) {
    const { baseDelayMs, minDelayMs, delayDecayPerSecond } = this.spawn;
    return Math.max(minDelayMs, baseDelayMs - seconds * delayDecayPerSecond);
  }

  eliteChance(base = ELITE.chance) {
    return base * this.arena.eliteChanceMul;
  }

  bossIntervalMs(interval) {
    return Math.round(interval * this.arena.bossEveryMul);
  }
}
