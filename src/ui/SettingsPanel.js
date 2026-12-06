import { PALETTE, CSS, FONT } from './theme.js';
import PanelFrame from './PanelFrame.js';
import audio from '../systems/AudioBus.js';
import { downloadSave, pickSaveFile, describeResult } from '../systems/SaveTransfer.js';
import { loadSave, setSetting } from '../game/save.js';

const ROW_W = 720;
const ROW_H = 64;
const ROW_GAP = 12;

const OPTIONS = [
  { key: 'sfx', name: 'SOUND FX', detail: 'Procedural Web Audio blips' },
  { key: 'shake', name: 'SCREEN SHAKE', detail: 'Camera shake on hits and deaths' },
  { key: 'particles', name: 'PARTICLES', detail: 'Hit sparks, damage numbers, death bursts' },
];

/** Boolean toggles persisted in the save, plus save backup/restore. */
export default class SettingsPanel {
  constructor(scene, { onChange } = {}) {
    this.scene = scene;
    this.onChange = onChange || (() => {});
    this.rows = [];

    this.frame = new PanelFrame(scene, {
      title: 'SETTINGS',
      subtitle: 'SAVED AUTOMATICALLY',
      width: 820,
      height: 540,
    });

    this.statusText = scene.add
      .text(this.frame.cx, this.frame.cy + 540 / 2 - 64, '', {
        fontFamily: FONT.mono,
        fontSize: '12px',
        color: CSS.muted,
      })
      .setOrigin(0.5);
    this.frame.addFixed(this.statusText);

    this.render();
  }

  render() {
    this.frame.clear();
    this.rows = [];

    const save = loadSave();

    OPTIONS.forEach((option, index) => {
      this.frame.add(this.buildToggleRow(option, index, save.settings[option.key]));
    });

    this.frame.add(
      this.buildActionRow(
        { name: 'EXPORT SAVE', detail: 'Download progress as JSON', chip: 'DOWNLOAD' },
        OPTIONS.length,
        () => this.setStatus(describeResult(downloadSave()))
      )
    );

    this.frame.add(
      this.buildActionRow(
        { name: 'IMPORT SAVE', detail: 'Load progress from a .json file', chip: 'LOAD FILE' },
        OPTIONS.length + 1,
        () =>
          pickSaveFile((result) => {
            this.setStatus(describeResult(result));
            if (result.ok) {
              this.onChange();
              audio.levelUp();
              this.render();
            }
          })
      )
    );
  }

  setStatus(message) {
    if (this.statusText) this.statusText.setText(message || '');
  }

  buildToggleRow(option, index, enabled) {
    const scene = this.scene;
    const y = this.frame.contentTop + index * (ROW_H + ROW_GAP);
    const container = scene.add.container(this.frame.cx, y);
    const color = enabled ? PALETTE.lime : 0x4f5f80;

    const { frame, name, detail, chip, chipText, zone } = this.buildRowParts(
      y,
      { name: option.name, detail: option.detail, chip: enabled ? 'ON' : 'OFF', color }
    );

    const drawFrame = this.frameDrawer(frame, color);
    zone.on('pointerover', () => drawFrame(true));
    zone.on('pointerout', () => drawFrame(false));
    zone.on('pointerdown', () => this.toggle(option.key));

    this.rows.push(container);
    container.add([frame, name, detail, chip, chipText, zone]);
    return container;
  }

  buildActionRow(action, index, onClick) {
    const scene = this.scene;
    const y = this.frame.contentTop + index * (ROW_H + ROW_GAP);

    const { frame, name, detail, chip, chipText, zone } = this.buildRowParts(y, {
      name: action.name,
      detail: action.detail,
      chip: action.chip,
      color: PALETTE.cyan,
    });

    const drawFrame = this.frameDrawer(frame, PALETTE.cyan);
    zone.on('pointerover', () => drawFrame(true));
    zone.on('pointerout', () => drawFrame(false));
    zone.on('pointerdown', onClick);

    return scene.add.container(this.frame.cx, y).add([frame, name, detail, chip, chipText, zone]);
  }

  /** Shared row chrome: frame, labels, chip and hit zone at local (0,0). */
  buildRowParts(y, { name, detail, chip, color }) {
    const scene = this.scene;
    const hw = ROW_W / 2;
    const hh = ROW_H / 2;

    const frame = scene.add.graphics();
    const nameText = scene.add
      .text(-hw + 24, -11, name, {
        fontFamily: FONT.mono,
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#eaf6ff',
      })
      .setOrigin(0, 0.5);

    const detailText = scene.add
      .text(-hw + 24, 13, detail, {
        fontFamily: FONT.mono,
        fontSize: '12px',
        color: CSS.muted,
      })
      .setOrigin(0, 0.5);

    const chipBg = scene.add.graphics();
    chipBg.fillStyle(color, 0.18);
    chipBg.fillRect(hw - 150, -16, 124, 32);
    chipBg.lineStyle(1, color, 0.9);
    chipBg.strokeRect(hw - 150, -16, 124, 32);

    const chipText = scene.add
      .text(hw - 88, 0, chip, {
        fontFamily: FONT.mono,
        fontSize: '13px',
        fontStyle: 'bold',
        color: color === 0x4f5f80 ? CSS.dim : '#eaf6ff',
      })
      .setOrigin(0.5);

    const zone = scene.add
      .rectangle(0, 0, ROW_W, ROW_H, 0xffffff, 0)
      .setInteractive({ useHandCursor: true });

    // Keep y in the signature so rows stay readable; the container places it.
    this.lastRowY = y;

    return { frame, name: nameText, detail: detailText, chip: chipBg, chipText, zone };
  }

  frameDrawer(frame, color) {
    const hw = ROW_W / 2;
    const hh = ROW_H / 2;

    return (hover) => {
      frame.clear();
      frame.fillStyle(color, hover ? 0.14 : 0.06);
      frame.fillRect(-hw, -hh, ROW_W, ROW_H);
      frame.lineStyle(hover ? 2 : 1, color, hover ? 0.9 : 0.45);
      frame.strokeRect(-hw, -hh, ROW_W, ROW_H);
    };
  }

  toggle(key) {
    const save = loadSave();
    const next = !save.settings[key];

    setSetting(key, next);
    if (key === 'sfx') {
      audio.setEnabled(next);
      if (next) audio.levelUp();
    }

    this.render();
  }

  destroy() {
    this.frame.destroy();
  }
}
