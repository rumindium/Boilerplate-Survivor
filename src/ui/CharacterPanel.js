import { PALETTE, CSS, FONT } from './theme.js';
import PanelFrame from './PanelFrame.js';
import { CHARACTERS } from '../game/characters.js';
import { loadSave, selectCharacter, unlockCharacter } from '../game/save.js';

const ROW_W = 760;
const ROW_H = 78;
const ROW_GAP = 12;

/** Survivor roster: click a row to select it, or buy it with cores. */
export default class CharacterPanel {
  constructor(scene, { onChange } = {}) {
    this.scene = scene;
    this.onChange = onChange || (() => {});
    this.rows = [];

    this.frame = new PanelFrame(scene, {
      title: 'CHARACTERS',
      subtitle: 'STAT MODIFIERS ONLY · NO ART DIFFERENCE YET',
      height: 420,
    });

    this.coresText = scene.add
      .text(this.frame.right, this.frame.cy - 420 / 2 + 48, '', {
        fontFamily: FONT.mono,
        fontSize: '18px',
        fontStyle: 'bold',
        color: CSS.lime,
      })
      .setOrigin(1, 0.5);
    this.frame.addFixed(this.coresText);

    this.render();
  }

  render() {
    this.frame.clear();
    this.rows = [];

    const save = loadSave();
    this.coresText.setText(`⬥ ${save.cores} CORES`);

    CHARACTERS.forEach((character, index) => {
      const owned = !!save.characters[character.id];
      const selected = save.selectedCharacter === character.id;

      const row = this.buildRow(character, index, owned, selected, save.cores);
      this.frame.add(row);
      this.rows.push(row);
    });
  }

  buildRow(character, index, owned, selected, cores) {
    const scene = this.scene;
    const y = this.frame.contentTop + index * (ROW_H + ROW_GAP);
    const container = scene.add.container(this.frame.cx, y);
    const hw = ROW_W / 2;
    const hh = ROW_H / 2;
    const cut = 12;

    const accent = character.accent;
    const frame = scene.add.graphics();
    const drawFrame = (hover) => {
      const points = [
        new Phaser.Geom.Point(-hw + cut, -hh),
        new Phaser.Geom.Point(hw - cut, -hh),
        new Phaser.Geom.Point(hw, -hh + cut),
        new Phaser.Geom.Point(hw, hh - cut),
        new Phaser.Geom.Point(hw - cut, hh),
        new Phaser.Geom.Point(-hw + cut, hh),
        new Phaser.Geom.Point(-hw, hh - cut),
        new Phaser.Geom.Point(-hw, -hh + cut),
      ];

      frame.clear();
      frame.fillStyle(accent, selected ? 0.16 : hover ? 0.12 : 0.05);
      frame.fillPoints(points, true);
      frame.lineStyle(selected ? 2 : 1, accent, selected ? 0.95 : hover ? 0.7 : 0.4);
      frame.strokePoints(points, true, true);
    };
    drawFrame(false);

    const name = scene.add
      .text(-hw + 26, -13, character.name, {
        fontFamily: FONT.mono,
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#eaf6ff',
      })
      .setOrigin(0, 0.5);

    const detail = scene.add
      .text(-hw + 26, 14, character.detail, {
        fontFamily: FONT.mono,
        fontSize: '13px',
        color: CSS.muted,
      })
      .setOrigin(0, 0.5);

    let chipLabel = `⬥ ${character.cost}`;
    let chipColor = character.cost > cores ? 0x4f5f80 : PALETTE.amber;
    if (selected) {
      chipLabel = 'SELECTED';
      chipColor = PALETTE.lime;
    } else if (owned) {
      chipLabel = 'SELECT';
      chipColor = accent;
    }

    const chip = scene.add.graphics();
    chip.fillStyle(chipColor, 0.16);
    chip.fillRect(hw - 150, -18, 124, 36);
    chip.lineStyle(1, chipColor, 0.9);
    chip.strokeRect(hw - 150, -18, 124, 36);

    const chipText = scene.add
      .text(hw - 88, 0, chipLabel, {
        fontFamily: FONT.mono,
        fontSize: '14px',
        fontStyle: 'bold',
        color: selected ? CSS.lime : owned ? '#eaf6ff' : CSS.dim,
      })
      .setOrigin(0.5);

    const zone = scene.add
      .rectangle(0, 0, ROW_W, ROW_H, 0xffffff, 0)
      .setInteractive({ useHandCursor: true });

    zone.on('pointerover', () => {
      drawFrame(true);
      container.setX(this.frame.cx + 4);
    });
    zone.on('pointerout', () => {
      drawFrame(false);
      container.setX(this.frame.cx);
    });
    zone.on('pointerdown', () => this.activate(character.id, index));

    container.add([frame, name, detail, chip, chipText, zone]);
    return container;
  }

  activate(id, index) {
    const save = loadSave();

    if (!save.characters[id]) {
      const result = unlockCharacter(id);
      if (!result.ok) {
        this.reject(index);
        return;
      }
    }

    selectCharacter(id);
    this.render();
    this.onChange();
  }

  reject(index) {
    const row = this.rows[index];
    if (!row) return;

    this.scene.tweens.add({
      targets: row,
      x: { from: this.frame.cx - 7, to: this.frame.cx },
      duration: 180,
      ease: 'Sine.easeOut',
    });
  }

  destroy() {
    this.frame.destroy();
  }
}
