import { PALETTE, CSS, FONT } from './theme.js';
import { UPGRADE_DEFS, buyUpgrade, loadSave, upgradeCost } from '../game/save.js';

const PANEL_W = 900;
const PANEL_H = 470;
const ROW_W = 760;
const ROW_H = 84;
const ROW_GAP = 14;

/** Spend cores on permanent upgrades between runs. */
export default class PermanentPanel {
  constructor(scene, { onChange } = {}) {
    this.scene = scene;
    this.onChange = onChange || (() => {});
    this.rowContainers = [];

    const cam = scene.cameras.main;
    this.cx = cam.width / 2;
    this.cy = cam.height / 2;

    this.root = scene.add.container(0, 0).setDepth(70);

    const shade = scene.add
      .rectangle(this.cx, this.cy, cam.width, cam.height, 0x02030a, 0.86)
      .setInteractive();
    this.root.add(shade);

    const hw = PANEL_W / 2;
    const hh = PANEL_H / 2;
    const cut = 20;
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
    panel.lineStyle(1, PALETTE.magenta, 0.14);
    panel.strokeRect(this.cx - hw + 10, this.cy - hh + 10, PANEL_W - 20, PANEL_H - 20);
    this.root.add(panel);

    const heading = scene.add
      .text(this.cx - hw + 44, this.cy - hh + 48, 'PERMANENT UPGRADES', {
        fontFamily: FONT.mono,
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ffe9f7',
      })
      .setOrigin(0, 0.5);
    heading.setShadow(0, 0, '#ff3ea5', 16, true, true);

    const sub = scene.add
      .text(this.cx - hw + 44, this.cy - hh + 82, 'CORES ARE EARNED AT THE END OF EVERY RUN', {
        fontFamily: FONT.mono,
        fontSize: '12px',
        color: CSS.muted,
      })
      .setOrigin(0, 0.5);

    this.coresText = scene.add
      .text(this.cx + hw - 44, this.cy - hh + 52, '', {
        fontFamily: FONT.mono,
        fontSize: '18px',
        fontStyle: 'bold',
        color: CSS.lime,
      })
      .setOrigin(1, 0.5);

    const close = scene.add
      .text(this.cx, this.cy + hh - 34, '[ ESC ]  CLOSE      ·      1 2 3  BUY', {
        fontFamily: FONT.mono,
        fontSize: '12px',
        color: CSS.muted,
      })
      .setOrigin(0.5);

    this.root.add([heading, sub, this.coresText, close]);

    this.rows = scene.add.container(0, 0);
    this.root.add(this.rows);
    this.renderRows();

    scene.tweens.add({ targets: this.root, alpha: { from: 0, to: 1 }, duration: 160 });
  }

  renderRows() {
    this.rows.removeAll(true);
    this.rowContainers = [];

    const save = loadSave();
    this.coresText.setText(`⬥ ${save.cores} CORES`);

    const startY = this.cy - PANEL_H / 2 + 120;

    UPGRADE_DEFS.forEach((def, index) => {
      const level = save.upgrades[def.id] || 0;
      const maxed = level >= def.maxLevel;
      const cost = upgradeCost(def, level);
      const affordable = !maxed && save.cores >= cost;

      const row = this.buildRow(
        def,
        index,
        level,
        cost,
        maxed,
        affordable,
        startY + index * (ROW_H + ROW_GAP)
      );

      this.rows.add(row);
      this.rowContainers.push(row);
    });
  }

  buildRow(def, index, level, cost, maxed, affordable, y) {
    const scene = this.scene;
    const container = scene.add.container(this.cx, y);
    const hw = ROW_W / 2;
    const hh = ROW_H / 2;
    const cut = 12;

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
      frame.fillStyle(def.accent, hover ? 0.16 : 0.06);
      frame.fillPoints(points, true);
      frame.lineStyle(hover ? 2 : 1, def.accent, hover ? 0.95 : 0.45);
      frame.strokePoints(points, true, true);
    };
    drawFrame(false);

    const name = scene.add
      .text(-hw + 26, -13, def.name, {
        fontFamily: FONT.mono,
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#eaf6ff',
      })
      .setOrigin(0, 0.5);

    const detail = scene.add
      .text(-hw + 26, 14, def.detail, {
        fontFamily: FONT.mono,
        fontSize: '13px',
        color: CSS.muted,
      })
      .setOrigin(0, 0.5);

    // Level pips.
    const pips = scene.add.graphics();
    const pipSize = 14;
    const pipGap = 6;
    const pipsWidth = def.maxLevel * pipSize + (def.maxLevel - 1) * pipGap;
    const pipsX = 193 - pipsWidth / 2;
    for (let i = 0; i < def.maxLevel; i += 1) {
      const x = pipsX + i * (pipSize + pipGap);
      if (i < level) {
        pips.fillStyle(def.accent, 0.9);
        pips.fillRect(x, -pipSize / 2, pipSize, pipSize);
      } else {
        pips.lineStyle(1, def.accent, 0.45);
        pips.strokeRect(x, -pipSize / 2, pipSize, pipSize);
      }
    }

    const chipColor = maxed ? PALETTE.lime : affordable ? def.accent : 0x4f5f80;
    const chip = scene.add.graphics();
    chip.fillStyle(chipColor, maxed ? 0.22 : affordable ? 0.16 : 0.08);
    chip.fillRect(258, -19, 96, 38);
    chip.lineStyle(1, chipColor, 0.9);
    chip.strokeRect(258, -19, 96, 38);

    const chipText = scene.add
      .text(306, 0, maxed ? 'MAX' : `⬥ ${cost}`, {
        fontFamily: FONT.mono,
        fontSize: '16px',
        fontStyle: 'bold',
        color: maxed ? CSS.lime : affordable ? '#eaf6ff' : CSS.dim,
      })
      .setOrigin(0.5);

    const zone = scene.add
      .rectangle(0, 0, ROW_W, ROW_H, 0xffffff, 0)
      .setInteractive({ useHandCursor: !maxed && affordable });

    zone.on('pointerover', () => drawFrame(true));
    zone.on('pointerout', () => drawFrame(false));
    zone.on('pointerdown', () => this.buy(index));

    container.add([frame, name, detail, pips, chip, chipText, zone]);
    return container;
  }

  buy(index) {
    const def = UPGRADE_DEFS[index];
    if (!def) return;

    const result = buyUpgrade(def.id);
    if (!result.ok) {
      this.reject(index);
      return;
    }

    this.renderRows();
    this.onChange();
  }

  reject(index) {
    const row = this.rowContainers[index];
    if (!row) return;

    this.scene.tweens.add({
      targets: row,
      x: { from: this.cx - 7, to: this.cx },
      duration: 180,
      ease: 'Sine.easeOut',
    });
  }

  destroy() {
    this.root.destroy(true);
  }
}
