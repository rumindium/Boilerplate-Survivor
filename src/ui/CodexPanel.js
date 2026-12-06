import { PALETTE, CSS, FONT } from './theme.js';
import PanelFrame from './PanelFrame.js';
import { ARENAS, ENEMY_TYPES, ELITE, UPGRADES } from '../game/config.js';
import { AFFIXES } from '../game/affixes.js';
import { CHARACTERS } from '../game/characters.js';

/**
 * Data-driven reference: every entry is read from the same tables the game
 * uses, so the codex cannot drift from the balance files.
 */
export default class CodexPanel {
  constructor(scene) {
    this.scene = scene;

    this.frame = new PanelFrame(scene, {
      title: 'CODEX',
      subtitle: 'GENERATED FROM CONFIG · NOTHING HERE IS HAND-WRITTEN',
      width: 1080,
      height: 560,
    });

    this.render();
  }

  render() {
    const left = this.frame.left;
    const columnGap = 500;
    const startY = this.frame.contentTop;

    this.column(left, startY, 'ENEMIES', this.enemyLines());
    this.column(left + columnGap, startY, 'ELITES & AFFIXES', this.affixLines());
    this.column(left, startY + 212, 'ARENAS', this.arenaLines());
    this.column(left + columnGap, startY + 212, 'SURVIVORS & UPGRADES', this.metaLines());
  }

  enemyLines() {
    return Object.entries(ENEMY_TYPES).map(([id, type]) => {
      const bits = [`${type.behavior}`];
      if (type.keepDistance) bits.push(`range ${type.keepDistance}`);
      if (type.blastRadius) bits.push(`blast ${type.blastRadius}`);
      if (type.splitCount) bits.push(`splits ${type.splitCount}`);
      return `${type.name.padEnd(9)} hp x${type.hpMul}   ${bits.join('  ')}`;
    });
  }

  affixLines() {
    const elite = `ELITE     chance ${Math.round(ELITE.chance * 100)}%   hp x${ELITE.hpMul}`;
    const affixes = AFFIXES.map((affix) => `${affix.name.padEnd(9)} weight ${affix.weight}`);
    return [elite, '', ...affixes];
  }

  arenaLines() {
    return ARENAS.map((arena) => {
      const elite = `elite x${arena.eliteChanceMul}`;
      const boss = `boss x${arena.bossEveryMul}`;
      return `${arena.name.padEnd(12)} ${elite}   ${boss}`;
    });
  }

  metaLines() {
    const survivors = CHARACTERS.map(
      (character) =>
        `${character.name.padEnd(9)} ${character.cost === 0 ? 'free' : `cost ${character.cost}`}`
    );
    const upgrades = UPGRADES.map((upgrade) => `${upgrade.name.padEnd(13)} ${upgrade.detail}`);
    return [...survivors, '', ...upgrades];
  }

  column(x, y, heading, lines) {
    const title = this.scene.add
      .text(x, y, heading, {
        fontFamily: FONT.mono,
        fontSize: '13px',
        fontStyle: 'bold',
        color: CSS.cyan,
      })
      .setOrigin(0, 0.5);

    const body = this.scene.add
      .text(x, y + 20, lines.join('\n'), {
        fontFamily: FONT.mono,
        fontSize: '12px',
        color: CSS.muted,
        lineSpacing: 6,
      })
      .setOrigin(0, 0);

    const rule = this.scene.add.graphics();
    rule.lineStyle(1, PALETTE.cyan, 0.18);
    rule.lineBetween(x, y + 10, x + 460, y + 10);

    this.frame.add(title, body, rule);
  }

  destroy() {
    this.frame.destroy();
  }
}
