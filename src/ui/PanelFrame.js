import { PALETTE, CSS, FONT } from './theme.js';

/**
 * Shared modal chrome: dimmer, chamfered panel, heading, footer hint and a
 * `content` container that sub-panels can clear and rebuild.
 */
export default class PanelFrame {
  constructor(scene, options = {}) {
    const {
      title = '',
      subtitle = '',
      width = 900,
      height = 470,
      accent = PALETTE.cyan,
      hint = '[ ESC ]  CLOSE',
    } = options;

    this.scene = scene;
    this.width = width;
    this.height = height;

    const cam = scene.cameras.main;
    this.cx = cam.width / 2;
    this.cy = cam.height / 2;

    this.root = scene.add.container(0, 0).setDepth(70);

    const shade = scene.add
      .rectangle(this.cx, this.cy, cam.width, cam.height, 0x02030a, 0.86)
      .setInteractive();
    this.root.add(shade);

    const hw = width / 2;
    const hh = height / 2;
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
    panel.lineStyle(2, accent, 0.85);
    panel.strokePoints(points, true, true);
    panel.lineStyle(1, PALETTE.magenta, 0.14);
    panel.strokeRect(this.cx - hw + 10, this.cy - hh + 10, width - 20, height - 20);
    this.root.add(panel);

    const heading = scene.add
      .text(this.left, this.top - 72, title, {
        fontFamily: FONT.mono,
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ffe9f7',
      })
      .setOrigin(0, 0.5);
    heading.setShadow(0, 0, '#ff3ea5', 16, true, true);
    this.root.add(heading);

    // Always created so sub-panels can call setSubtitle() later.
    this.subtitle = scene.add
      .text(this.left, this.top - 44, subtitle, {
        fontFamily: FONT.mono,
        fontSize: '12px',
        color: CSS.muted,
      })
      .setOrigin(0, 0.5);
    this.root.add(this.subtitle);

    this.hint = scene.add
      .text(this.cx, this.cy + hh - 30, hint, {
        fontFamily: FONT.mono,
        fontSize: '12px',
        color: CSS.muted,
      })
      .setOrigin(0.5);
    this.root.add(this.hint);

    this.content = scene.add.container(0, 0);
    this.root.add(this.content);

    this.tween = scene.tweens.add({
      targets: this.root,
      alpha: { from: 0, to: 1 },
      duration: 160,
    });
  }

  /** Y of the first content row. */
  get top() {
    return this.cy - this.height / 2 + 104;
  }

  get left() {
    return this.cx - this.width / 2 + 44;
  }

  /** Y of the first row, below the heading and subtitle. */
  get contentTop() {
    return this.top + 14;
  }

  get right() {
    return this.cx + this.width / 2 - 44;
  }

  /** Adds objects to the rebuildable content container. */
  add(...objects) {
    this.content.add(objects);
    return objects;
  }

  /** Adds objects that must survive `clear()`. */
  addFixed(...objects) {
    this.root.add(objects);
    return objects;
  }

  clear() {
    this.content.removeAll(true);
  }

  setHint(text) {
    this.hint.setText(text);
  }

  setSubtitle(text) {
    if (this.subtitle) this.subtitle.setText(text);
  }

  destroy() {
    this.root.destroy(true);
  }
}
