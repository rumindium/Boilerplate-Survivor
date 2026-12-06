import { PALETTE, CSS, FONT } from './theme.js';

const CARD_W = 300;
const CARD_H = 190;

/** Level-up picker: three random upgrade cards, chosen with 1/2/3 or a click. */
export default class LevelUpPanel {
  constructor(scene, upgrades, onPick) {
    this.scene = scene;
    this.upgrades = upgrades;
    this.onPick = onPick;
    this.closed = false;

    const cam = scene.cameras.main;
    this.cx = cam.width / 2;
    this.cy = cam.height / 2;

    this.root = scene.add.container(0, 0).setDepth(200).setScrollFactor(0);

    const shade = scene.add
      .rectangle(this.cx, this.cy, cam.width, cam.height, 0x02030a, 0.84)
      .setInteractive();

    const heading = scene.add
      .text(this.cx, this.cy - 196, 'LEVEL UP', {
        fontFamily: FONT.mono,
        fontSize: '42px',
        fontStyle: 'bold',
        color: '#ffe9f7',
      })
      .setOrigin(0.5);
    heading.setShadow(0, 0, '#ff3ea5', 22, true, true);

    const sub = scene.add
      .text(this.cx, this.cy - 146, 'CHOOSE ONE  ·  PRESS 1 2 3', {
        fontFamily: FONT.mono,
        fontSize: '13px',
        color: CSS.muted,
      })
      .setOrigin(0.5);
    if (sub.setLetterSpacing) sub.setLetterSpacing(2);

    this.root.add([shade, heading, sub]);

    const gap = 30;
    const total = CARD_W * upgrades.length + gap * (upgrades.length - 1);
    const startX = this.cx - total / 2 + CARD_W / 2;
    const y = this.cy + 20;

    upgrades.forEach((upgrade, index) => {
      const card = this.buildCard(startX + index * (CARD_W + gap), y, upgrade, index);
      this.root.add(card);
    });

    this.onKey = (event) => {
      const index = ['1', '2', '3', '4', '5'].indexOf(event.key);
      if (index >= 0 && this.upgrades[index]) this.pick(index);
    };
    if (scene.input.keyboard) scene.input.keyboard.on('keydown', this.onKey);

    scene.tweens.add({ targets: this.root, alpha: { from: 0, to: 1 }, duration: 160 });
  }

  buildCard(x, y, upgrade, index) {
    const scene = this.scene;
    const accent = upgrade.accent ?? PALETTE.cyan;
    const container = scene.add.container(x, y);

    const frame = scene.add.graphics();
    const drawFrame = (hover) => {
      const hw = CARD_W / 2;
      const hh = CARD_H / 2;
      const cut = 16;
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
      frame.fillStyle(accent, hover ? 0.2 : 0.07);
      frame.fillPoints(points, true);
      frame.lineStyle(hover ? 2 : 1, accent, hover ? 1 : 0.5);
      frame.strokePoints(points, true, true);
      frame.fillStyle(accent, hover ? 0.9 : 0.5);
      frame.fillRect(-hw + 14, -hh + 14, 26, 26);
    };
    drawFrame(false);

    const badge = scene.add
      .text(-CARD_W / 2 + 27, -CARD_H / 2 + 27, String(index + 1), {
        fontFamily: FONT.mono,
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#05060f',
      })
      .setOrigin(0.5);

    const title = scene.add
      .text(0, -CARD_H / 2 + 72, upgrade.name, {
        fontFamily: FONT.mono,
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#eaf6ff',
        align: 'center',
        wordWrap: { width: CARD_W - 48 },
      })
      .setOrigin(0.5);

    const detail = scene.add
      .text(0, 24, upgrade.detail, {
        fontFamily: FONT.mono,
        fontSize: '14px',
        color: CSS.muted,
        align: 'center',
        wordWrap: { width: CARD_W - 60 },
      })
      .setOrigin(0.5);

    const hint = scene.add
      .text(0, CARD_H / 2 - 24, `PRESS ${index + 1}`, {
        fontFamily: FONT.mono,
        fontSize: '11px',
        color: CSS.dim,
      })
      .setOrigin(0.5);

    const zone = scene.add
      .rectangle(0, 0, CARD_W, CARD_H, 0xffffff, 0)
      .setInteractive({ useHandCursor: true });

    zone.on('pointerover', () => drawFrame(true));
    zone.on('pointerout', () => drawFrame(false));
    zone.on('pointerdown', () => this.pick(index));

    container.add([frame, badge, title, detail, hint, zone]);
    return container;
  }

  pick(index) {
    const upgrade = this.upgrades[index];
    if (!upgrade || this.closed) return;

    this.closed = true;
    this.destroy();
    this.onPick(upgrade);
  }

  destroy() {
    if (this.scene.input.keyboard && this.onKey) {
      this.scene.input.keyboard.off('keydown', this.onKey);
    }
    this.root.destroy(true);
  }
}
