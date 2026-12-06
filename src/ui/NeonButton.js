import { FONT } from './theme.js';

/**
 * A chamfered neon menu button.
 * Keyboard focus is driven from outside via setFocused(); mouse hover reports
 * back through onHover so the scene can sync its selection index.
 */
export default class NeonButton extends Phaser.GameObjects.Container {
  constructor(scene, x, y, config) {
    super(scene, x, y);

    const {
      width = 360,
      height = 60,
      label = '',
      accent = 0x38f8ff,
      onActivate = () => {},
    } = config;

    this.buttonWidth = width;
    this.buttonHeight = height;
    this.accent = accent;
    this.focused = false;
    this.onActivate = onActivate;
    this.onHover = null;
    this.onOut = null;

    this.glow = scene.add
      .image(0, 0, 'glow')
      .setDisplaySize(width * 1.25, height * 2.3)
      .setTint(accent)
      .setAlpha(0)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.frame = scene.add.graphics();

    this.caret = scene.add
      .text(-width / 2 + 24, 0, '▸', {
        fontFamily: FONT.mono,
        fontSize: '18px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setAlpha(0.18);

    this.label = scene.add
      .text(0, 0, label, {
        fontFamily: FONT.mono,
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#a9bbd8',
      })
      .setOrigin(0.5);

    this.add([this.glow, this.frame, this.caret, this.label]);
    scene.add.existing(this);

    this.setSize(width, height);
    this.setInteractive(
      new Phaser.Geom.Rectangle(-width / 2, -height / 2, width, height),
      Phaser.Geom.Rectangle.Contains
    );

    if (this.input) this.input.cursor = 'pointer';

    this.on('pointerover', () => this.onHover && this.onHover(this));
    this.on('pointerout', () => this.onOut && this.onOut(this));
    this.on('pointerdown', () => this.activate());

    this.draw();
  }

  setFocused(focused) {
    if (focused === this.focused) return;
    this.focused = focused;

    this.draw();
    this.caret.setAlpha(focused ? 1 : 0.18);
    this.label.setColor(focused ? '#eaf6ff' : '#a9bbd8');

    this.scene.tweens.add({
      targets: this.glow,
      alpha: focused ? 0.45 : 0,
      duration: 160,
      ease: 'Sine.easeOut',
    });

    if (focused) {
      this.scene.tweens.add({
        targets: this,
        scaleX: 1.025,
        scaleY: 1.025,
        duration: 160,
        ease: 'Sine.easeOut',
      });
    } else {
      this.scene.tweens.add({
        targets: this,
        scaleX: 1,
        scaleY: 1,
        duration: 160,
        ease: 'Sine.easeOut',
      });
    }
  }

  activate() {
    this.scene.tweens.add({
      targets: this,
      scaleX: 0.97,
      scaleY: 0.97,
      duration: 70,
      yoyo: true,
      ease: 'Sine.easeInOut',
    });
    this.onActivate(this);
  }

  draw() {
    const w = this.buttonWidth;
    const h = this.buttonHeight;
    const hw = w / 2;
    const hh = h / 2;
    const cut = 14;
    const g = this.frame;

    g.clear();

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

    g.fillStyle(this.accent, this.focused ? 0.16 : 0.06);
    g.fillPoints(points, true);

    g.lineStyle(this.focused ? 2 : 1, this.accent, this.focused ? 1 : 0.42);
    g.strokePoints(points, true, true);

    g.lineStyle(1, this.accent, this.focused ? 0.28 : 0.1);
    g.strokeRect(-hw + 7, -hh + 7, w - 14, h - 14);

    // Corner ticks.
    g.lineStyle(2, this.accent, this.focused ? 0.95 : 0.32);
    const tick = 10;
    g.lineBetween(-hw, -hh + cut, -hw, -hh + cut + tick);
    g.lineBetween(hw, hh - cut, hw, hh - cut - tick);
  }
}
