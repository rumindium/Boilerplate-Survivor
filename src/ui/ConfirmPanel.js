import NeonButton from './NeonButton.js';
import { PALETTE, CSS, FONT } from './theme.js';

const PANEL_W = 620;
const PANEL_H = 360;

/**
 * Modal confirmation dialog.
 * Cancel is focused by default, so a stray Enter or click cannot confirm.
 */
export default class ConfirmPanel {
  constructor(scene, options) {
    const {
      title,
      lines = [],
      confirmLabel = 'CONFIRM',
      cancelLabel = 'CANCEL',
      accent = PALETTE.magenta,
      onConfirm = () => {},
      onCancel = () => {},
    } = options;

    this.scene = scene;
    this.onConfirm = onConfirm;
    this.onCancel = onCancel;
    this.finished = false;
    this.focusIndex = 0;

    const cam = scene.cameras.main;
    this.cx = cam.width / 2;
    this.cy = cam.height / 2;

    this.root = scene.add.container(0, 0).setDepth(90);

    const shade = scene.add
      .rectangle(this.cx, this.cy, cam.width, cam.height, 0x02030a, 0.9)
      .setInteractive();
    shade.on('pointerdown', () => this.cancel());

    const hw = PANEL_W / 2;
    const hh = PANEL_H / 2;
    const cut = 18;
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
    panel.fillStyle(PALETTE.panel, 0.98);
    panel.fillPoints(points, true);
    panel.lineStyle(2, accent, 0.9);
    panel.strokePoints(points, true, true);
    panel.lineStyle(1, PALETTE.cyan, 0.14);
    panel.strokeRect(this.cx - hw + 10, this.cy - hh + 10, PANEL_W - 20, PANEL_H - 20);

    const heading = scene.add
      .text(this.cx, this.cy - hh + 52, title, {
        fontFamily: FONT.mono,
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ffe9f7',
      })
      .setOrigin(0.5);
    heading.setShadow(0, 0, '#ff3ea5', 18, true, true);

    const body = scene.add
      .text(this.cx, this.cy - hh + 92, lines.join('\n'), {
        fontFamily: FONT.mono,
        fontSize: '14px',
        color: '#c9d8f2',
        align: 'center',
        lineSpacing: 8,
      })
      .setOrigin(0.5, 0);

    this.cancelButton = new NeonButton(scene, this.cx - 108, this.cy + 108, {
      width: 200,
      height: 48,
      label: cancelLabel,
      accent: PALETTE.cyan,
      onActivate: () => this.cancel(),
    });
    this.cancelButton.onHover = () => this.setFocus(0);

    this.confirmButton = new NeonButton(scene, this.cx + 108, this.cy + 108, {
      width: 200,
      height: 48,
      label: confirmLabel,
      accent,
      onActivate: () => this.confirm(),
    });
    this.confirmButton.onHover = () => this.setFocus(1);

    const hint = scene.add
      .text(this.cx, this.cy + hh - 16, '← →  SELECT      ENTER  CONFIRM      ESC  CANCEL', {
        fontFamily: FONT.mono,
        fontSize: '11px',
        color: CSS.dim,
      })
      .setOrigin(0.5);

    this.root.add([shade, panel, heading, body, this.cancelButton, this.confirmButton, hint]);

    this.setFocus(0);
    scene.tweens.add({ targets: this.root, alpha: { from: 0, to: 1 }, duration: 150 });
  }

  setFocus(index) {
    this.focusIndex = index;
    this.cancelButton.setFocused(index === 0);
    this.confirmButton.setFocused(index === 1);
  }

  moveFocus(delta) {
    this.setFocus((this.focusIndex + delta + 2) % 2);
  }

  activate() {
    if (this.focusIndex === 1) this.confirm();
    else this.cancel();
  }

  confirm() {
    if (this.finished) return;
    this.finished = true;
    this.onConfirm();
  }

  cancel() {
    if (this.finished) return;
    this.finished = true;
    this.onCancel();
  }

  destroy() {
    this.root.destroy(true);
  }
}
