import { PALETTE, CSS, FONT } from '../ui/theme.js';
import NeonButton from '../ui/NeonButton.js';
import PermanentPanel from '../ui/PermanentPanel.js';
import CharacterPanel from '../ui/CharacterPanel.js';
import AchievementsPanel from '../ui/AchievementsPanel.js';
import SettingsPanel from '../ui/SettingsPanel.js';
import HistoryPanel from '../ui/HistoryPanel.js';
import CodexPanel from '../ui/CodexPanel.js';
import ConfirmPanel from '../ui/ConfirmPanel.js';
import { UPGRADE_DEFS, loadSave, formatDuration, resetSave } from '../game/save.js';

const DESIGN_W = 1280;
const DESIGN_H = 720;
const HORIZON = 424;

const HOW_TO_CONTROLS = [
  'MOVE            WASD / ARROW KEYS',
  'DASH            SPACE (brief i-frames)',
  'PAUSE           ESC   ·   R RESTART',
  'PICK UPGRADE    1 · 2 · 3',
  'AFTER DEATH     R / ENTER TO RETRY',
  'PANELS          ESC TO CLOSE',
];

const HOW_TO_NOTES = [
  'This build is a survival skeleton:',
  'bring your own weapon.',
  '',
  'Hook   this.damageEnemy(enemy, n)',
  'XP, kills and level-ups are wired.',
  '',
  'Tune it all in game/config.js',
];

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    this.stars = [];
    this.gridScroll = 0;
    this.selected = 0;
    this.buttons = [];
    this.overlayOpen = false;
    this.activePanel = null;
    this.permanentPanel = null;
    this.characterPanel = null;
    this.achievementsPanel = null;
    this.settingsPanel = null;
    this.historyPanel = null;
    this.codexPanel = null;
    this.confirmPanel = null;

    this.buildBackdrop();
    this.buildTitle();
    this.buildMenu();
    this.buildStatsBar();
    this.buildFooter();
    this.buildHowToPanel();
    this.bindKeyboard();

    this.cameras.main.fadeIn(700, 3, 4, 11);
  }

  /* ---------------------------------------------------------------- backdrop */

  buildBackdrop() {
    this.sky = this.add.graphics();
    this.sky.fillGradientStyle(0x0a0a1e, 0x0a0a1e, PALETTE.void, PALETTE.void, 1);
    this.sky.fillRect(0, 0, DESIGN_W, DESIGN_H);

    this.add
      .image(DESIGN_W * 0.18, DESIGN_H * 0.26, 'glow')
      .setDisplaySize(820, 820)
      .setTint(PALETTE.purple)
      .setAlpha(0.2)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.add
      .image(DESIGN_W * 0.84, DESIGN_H * 0.16, 'glow')
      .setDisplaySize(700, 700)
      .setTint(PALETTE.magenta)
      .setAlpha(0.16)
      .setBlendMode(Phaser.BlendModes.ADD);

    // Starfield above the horizon.
    for (let i = 0; i < 120; i += 1) {
      this.stars.push({
        x: Phaser.Math.Between(0, DESIGN_W),
        y: Phaser.Math.Between(0, HORIZON - 20),
        size: Math.random() < 0.82 ? 2 : 3,
        speed: Phaser.Math.FloatBetween(2, 12),
        base: Phaser.Math.FloatBetween(0.18, 0.85),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
        tint: Math.random() < 0.7 ? 0xdff3ff : PALETTE.cyan,
      });
    }

    this.starLayer = this.add.graphics();
    this.gridLayer = this.add.graphics();
    this.horizonGlow = this.add
      .image(DESIGN_W / 2, HORIZON, 'glow')
      .setDisplaySize(1500, 190)
      .setTint(PALETTE.magenta)
      .setAlpha(0.16)
      .setBlendMode(Phaser.BlendModes.ADD);
  }

  /* ------------------------------------------------------------------- title */

  buildTitle() {
    const cx = DESIGN_W / 2;
    const title = this.add.container(cx, 168);

    const kicker = this.add
      .text(0, -84, '◆ ENDLESS NEON ROGUELITE ◆', {
        fontFamily: FONT.mono,
        fontSize: '14px',
        color: CSS.muted,
      })
      .setOrigin(0.5);
    if (kicker.setLetterSpacing) kicker.setLetterSpacing(5);

    const topLine = this.add
      .text(0, -42, 'BOILERPLATE', {
        fontFamily: FONT.mono,
        fontSize: '54px',
        fontStyle: 'bold',
        color: CSS.cyan,
      })
      .setOrigin(0.5);
    topLine.setShadow(0, 0, '#38f8ff', 20, true, true);

    const primeStyle = {
      fontFamily: FONT.mono,
      fontSize: '104px',
      fontStyle: 'bold',
    };

    // Two offset ghosts give a cheap chromatic-aberration glow on canvas.
    const ghostCyan = this.add
      .text(0, 36, 'SURVIVOR', { ...primeStyle, color: CSS.cyan })
      .setOrigin(0.5)
      .setAlpha(0.4)
      .setX(-2);
    const ghostPink = this.add
      .text(0, 36, 'SURVIVOR', { ...primeStyle, color: CSS.magenta })
      .setOrigin(0.5)
      .setAlpha(0.5)
      .setX(2);

    const bottomLine = this.add
      .text(0, 36, 'SURVIVOR', { ...primeStyle, color: '#ffe9f7' })
      .setOrigin(0.5);
    bottomLine.setShadow(0, 0, '#ff3ea5', 26, true, true);

    const tagline = this.add
      .text(0, 116, 'Survive the swarm. Stack the chaos.', {
        fontFamily: FONT.mono,
        fontSize: '19px',
        color: CSS.muted,
      })
      .setOrigin(0.5);

    title.add([kicker, topLine, ghostCyan, ghostPink, bottomLine, tagline]);

    this.tweens.add({
      targets: title,
      y: 174,
      duration: 3600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.tweens.add({
      targets: [topLine, bottomLine],
      alpha: { from: 1, to: 0.9 },
      duration: 2200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Occasional glitch nudge on the ghost layers.
    this.time.addEvent({
      delay: 2600,
      loop: true,
      callback: () => {
        const dx = Phaser.Math.Between(4, 9);
        ghostCyan.setX(-dx);
        ghostPink.setX(dx);
        this.time.delayedCall(90, () => {
          ghostCyan.setX(dx * 0.5);
          ghostPink.setX(-dx * 0.5);
        });
        this.time.delayedCall(210, () => {
          ghostCyan.setX(-2);
          ghostPink.setX(2);
        });
      },
    });
  }

  /* -------------------------------------------------------------------- menu */

  buildMenu() {
    const cx = DESIGN_W / 2;

    // Two columns: progression on the left, support panels on the right.
    const entries = [
      { label: 'START RUN', accent: PALETTE.cyan, x: cx - 158, y: 400, onActivate: () => this.startRun() },
      { label: 'CHARACTERS', accent: PALETTE.amber, x: cx - 158, y: 452, onActivate: () => this.openCharacters() },
      { label: 'ACHIEVEMENTS', accent: PALETTE.lime, x: cx - 158, y: 504, onActivate: () => this.openAchievements() },
      { label: 'HOW TO PLAY', accent: PALETTE.purple, x: cx + 158, y: 400, onActivate: () => this.openHowTo() },
      { label: 'UPGRADES', accent: PALETTE.lime, x: cx + 158, y: 452, onActivate: () => this.openPermanent() },
      { label: 'SETTINGS', accent: PALETTE.purple, x: cx + 158, y: 504, onActivate: () => this.openSettings() },
    ];

    entries.forEach(({ x, y, ...entry }, index) => {
      const button = new NeonButton(this, x, y, {
        ...entry,
        width: 296,
        height: 46,
      });

      button.onHover = () => this.select(index);
      button.onOut = () => {};

      this.buttons.push(button);
    });

    this.buttons[0].setFocused(true);

    this.add
      .text(cx, 648, '↑ ↓ / W S  SELECT      ENTER  CONFIRM', {
        fontFamily: FONT.mono,
        fontSize: '12px',
        color: CSS.dim,
      })
      .setOrigin(0.5);

    this.codexLink = this.add
      .text(cx - 200, 674, '[ C ]  CODEX', {
        fontFamily: FONT.mono,
        fontSize: '11px',
        color: CSS.dim,
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    this.codexLink.on('pointerover', () => this.codexLink.setColor(CSS.cyan));
    this.codexLink.on('pointerout', () => this.codexLink.setColor(CSS.dim));
    this.codexLink.on('pointerdown', () => this.openCodex());

    this.historyLink = this.add
      .text(cx, 674, '[ H ]  RUN HISTORY', {
        fontFamily: FONT.mono,
        fontSize: '11px',
        color: CSS.dim,
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    this.historyLink.on('pointerover', () => this.historyLink.setColor(CSS.cyan));
    this.historyLink.on('pointerout', () => this.historyLink.setColor(CSS.dim));
    this.historyLink.on('pointerdown', () => this.openHistory());

    this.resetLink = this.add
      .text(cx + 200, 674, '[ R ]  RESET PROGRESS', {
        fontFamily: FONT.mono,
        fontSize: '11px',
        color: CSS.dim,
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    this.resetLink.on('pointerover', () => this.resetLink.setColor(CSS.magenta));
    this.resetLink.on('pointerout', () => this.resetLink.setColor(CSS.dim));
    this.resetLink.on('pointerdown', () => this.openResetConfirm());
  }

  /* -------------------------------------------------------------- save stats */

  buildStatsBar() {
    const cx = DESIGN_W / 2;
    const w = 720;
    const h = 38;
    const y = 604;

    const g = this.add.graphics();
    const hw = w / 2;
    const hh = h / 2;
    const cut = 10;
    const points = [
      new Phaser.Geom.Point(cx - hw + cut, y - hh),
      new Phaser.Geom.Point(cx + hw - cut, y - hh),
      new Phaser.Geom.Point(cx + hw, y - hh + cut),
      new Phaser.Geom.Point(cx + hw, y + hh - cut),
      new Phaser.Geom.Point(cx + hw - cut, y + hh),
      new Phaser.Geom.Point(cx - hw + cut, y + hh),
      new Phaser.Geom.Point(cx - hw, y + hh - cut),
      new Phaser.Geom.Point(cx - hw, y - hh + cut),
    ];

    g.fillStyle(PALETTE.panel, 0.55);
    g.fillPoints(points, true);
    g.lineStyle(1, PALETTE.cyan, 0.2);
    g.strokePoints(points, true, true);

    this.statsText = this.add
      .text(cx - hw + 22, y, '', {
        fontFamily: FONT.mono,
        fontSize: '14px',
        color: CSS.muted,
      })
      .setOrigin(0, 0.5);

    this.coresText = this.add
      .text(cx + hw - 22, y, '', {
        fontFamily: FONT.mono,
        fontSize: '15px',
        fontStyle: 'bold',
        color: CSS.lime,
      })
      .setOrigin(1, 0.5);

    this.refreshStats();
  }

  refreshStats() {
    const save = loadSave();

    if (this.statsText) {
      this.statsText.setText(
        `BEST ${formatDuration(save.bestTimeMs)}   ·   KILLS ${save.totalKills}   ·   RUNS ${save.runs}`
      );
    }

    if (this.coresText) {
      this.coresText.setText(`⬥ ${save.cores} CORES`);
    }
  }

  /* ------------------------------------------------------------------ footer */

  buildFooter() {
    const renderer = this.game.renderer.type === Phaser.CANVAS ? 'CANVAS' : 'WEBGL';

    this.add
      .text(28, DESIGN_H - 28, 'v0.4.0  ·  PROGRESS SAVED', {
        fontFamily: FONT.mono,
        fontSize: '12px',
        color: CSS.dim,
      })
      .setOrigin(0, 0.5);

    this.add
      .text(DESIGN_W - 28, DESIGN_H - 28, `PHASER ${Phaser.VERSION}  ·  ${renderer}  ·  OFFLINE READY`, {
        fontFamily: FONT.mono,
        fontSize: '12px',
        color: CSS.dim,
      })
      .setOrigin(1, 0.5);
  }

  /* ------------------------------------------------------------ how-to panel */

  buildHowToPanel() {
    const cx = DESIGN_W / 2;
    const cy = DESIGN_H / 2;
    const w = 920;
    const h = 470;
    const hw = w / 2;
    const hh = h / 2;
    const cut = 20;

    const overlay = this.add.container(0, 0).setDepth(60).setVisible(false).setAlpha(0);

    const shade = this.add
      .rectangle(cx, cy, DESIGN_W, DESIGN_H, 0x02030a, 0.86)
      .setInteractive();
    shade.on('pointerdown', () => this.closePanel());

    const panel = this.add.graphics();
    const points = [
      new Phaser.Geom.Point(cx - hw + cut, cy - hh),
      new Phaser.Geom.Point(cx + hw - cut, cy - hh),
      new Phaser.Geom.Point(cx + hw, cy - hh + cut),
      new Phaser.Geom.Point(cx + hw, cy + hh - cut),
      new Phaser.Geom.Point(cx + hw - cut, cy + hh),
      new Phaser.Geom.Point(cx - hw + cut, cy + hh),
      new Phaser.Geom.Point(cx - hw, cy + hh - cut),
      new Phaser.Geom.Point(cx - hw, cy - hh + cut),
    ];

    panel.fillStyle(PALETTE.panel, 0.96);
    panel.fillPoints(points, true);
    panel.lineStyle(2, PALETTE.magenta, 0.85);
    panel.strokePoints(points, true, true);
    panel.lineStyle(1, PALETTE.cyan, 0.16);
    panel.strokeRect(cx - hw + 10, cy - hh + 10, w - 20, h - 20);

    const heading = this.add
      .text(cx, cy - hh + 52, 'HOW TO PLAY', {
        fontFamily: FONT.mono,
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#ffe9f7',
      })
      .setOrigin(0.5);
    heading.setShadow(0, 0, '#ff3ea5', 18, true, true);

    const columnStyle = {
      fontFamily: FONT.mono,
      fontSize: '15px',
      color: '#c9d8f2',
      lineSpacing: 12,
    };

    const left = this.add
      .text(cx - hw + 54, cy - hh + 118, HOW_TO_CONTROLS.join('\n'), columnStyle)
      .setOrigin(0, 0);

    const notesTitle = this.add
      .text(cx + 6, cy - hh + 118, 'NO WEAPONS SHIPPED', {
        fontFamily: FONT.mono,
        fontSize: '15px',
        fontStyle: 'bold',
        color: CSS.magenta,
      })
      .setOrigin(0, 0);

    const notesBody = this.add
      .text(cx + 6, cy - hh + 150, HOW_TO_NOTES.join('\n'), {
        ...columnStyle,
        color: '#a9bbd8',
      })
      .setOrigin(0, 0);

    const divider = this.add.graphics();
    divider.lineStyle(1, PALETTE.cyan, 0.12);
    divider.lineBetween(cx - 14, cy - hh + 108, cx - 14, cy + hh - 108);

    const close = this.add
      .text(cx, cy + hh - 42, '[ ESC ]  CLOSE', {
        fontFamily: FONT.mono,
        fontSize: '13px',
        color: CSS.muted,
      })
      .setOrigin(0.5);

    overlay.add([shade, panel, divider, heading, left, notesTitle, notesBody, close]);
    this.overlay = overlay;
  }

  openHowTo() {
    if (this.overlayOpen) return;
    this.overlayOpen = true;
    this.activePanel = 'how';
    this.overlay.setVisible(true);
    this.tweens.add({
      targets: this.overlay,
      alpha: 1,
      duration: 180,
      ease: 'Sine.easeOut',
    });
  }

  openPermanent() {
    if (this.overlayOpen) return;
    this.overlayOpen = true;
    this.activePanel = 'permanent';
    this.permanentPanel = new PermanentPanel(this, {
      onChange: () => this.refreshStats(),
    });
  }

  openCharacters() {
    if (this.overlayOpen) return;
    this.overlayOpen = true;
    this.activePanel = 'characters';
    this.characterPanel = new CharacterPanel(this, {
      onChange: () => this.refreshStats(),
    });
  }

  openAchievements() {
    if (this.overlayOpen) return;
    this.overlayOpen = true;
    this.activePanel = 'achievements';
    this.achievementsPanel = new AchievementsPanel(this);
  }

  openSettings() {
    if (this.overlayOpen) return;
    this.overlayOpen = true;
    this.activePanel = 'settings';
    this.settingsPanel = new SettingsPanel(this, {
      onChange: () => this.refreshStats(),
    });
  }

  openHistory() {
    if (this.overlayOpen) return;
    this.overlayOpen = true;
    this.activePanel = 'history';
    this.historyPanel = new HistoryPanel(this);
  }

  openCodex() {
    if (this.overlayOpen) return;
    this.overlayOpen = true;
    this.activePanel = 'codex';
    this.codexPanel = new CodexPanel(this);
  }

  openResetConfirm() {
    if (this.overlayOpen) return;

    this.overlayOpen = true;
    this.activePanel = 'reset';

    const save = loadSave();
    const upgrades = UPGRADE_DEFS.map(
      (def) => `${def.name} ${save.upgrades[def.id] || 0}`
    ).join('   ·   ');

    this.confirmPanel = new ConfirmPanel(this, {
      title: 'RESET ALL PROGRESS?',
      lines: [
        'This erases your record and every permanent upgrade.',
        '',
        `BEST ${formatDuration(save.bestTimeMs)}   ·   KILLS ${save.totalKills}   ·   RUNS ${save.runs}`,
        `CORES ${save.cores}   ·   ${upgrades}`,
        '',
        'This cannot be undone.',
      ],
      confirmLabel: 'RESET',
      onConfirm: () => {
        resetSave();
        this.closePanel();
        this.flashStats('PROGRESS RESET');
      },
      onCancel: () => this.closePanel(),
    });
  }

  flashStats(message) {
    if (!this.statsText) return;

    this.statsText.setText(message).setColor(CSS.lime);
    this.time.delayedCall(1600, () => {
      if (!this.statsText) return;
      this.statsText.setColor(CSS.muted);
      this.refreshStats();
    });
  }

  closePanel() {
    if (!this.overlayOpen) return;

    if (this.activePanel === 'reset' && this.confirmPanel) {
      this.confirmPanel.destroy();
      this.confirmPanel = null;
    } else if (this.activePanel === 'characters' && this.characterPanel) {
      this.characterPanel.destroy();
      this.characterPanel = null;
    } else if (this.activePanel === 'achievements' && this.achievementsPanel) {
      this.achievementsPanel.destroy();
      this.achievementsPanel = null;
    } else if (this.activePanel === 'settings' && this.settingsPanel) {
      this.settingsPanel.destroy();
      this.settingsPanel = null;
    } else if (this.activePanel === 'history' && this.historyPanel) {
      this.historyPanel.destroy();
      this.historyPanel = null;
    } else if (this.activePanel === 'codex' && this.codexPanel) {
      this.codexPanel.destroy();
      this.codexPanel = null;
    } else if (this.activePanel === 'how') {
      this.tweens.add({
        targets: this.overlay,
        alpha: 0,
        duration: 150,
        ease: 'Sine.easeIn',
        onComplete: () => this.overlay.setVisible(false),
      });
    } else if (this.activePanel === 'permanent' && this.permanentPanel) {
      this.permanentPanel.destroy();
      this.permanentPanel = null;
    }

    this.activePanel = null;
    this.overlayOpen = false;
    this.refreshStats();
  }

  /* ------------------------------------------------------------------ actions */

  startRun() {
    if (this.starting) return;
    this.starting = true;

    this.cameras.main.fadeOut(260, 3, 4, 11);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Game'));
  }

  toast(message) {
    if (this.toastText) this.toastText.destroy();

    const text = this.add
      .text(DESIGN_W / 2, 660, message, {
        fontFamily: FONT.mono,
        fontSize: '15px',
        color: CSS.lime,
      })
      .setOrigin(0.5)
      .setAlpha(0);
    text.setShadow(0, 0, '#a8ff3e', 14, true, true);

    this.tweens.add({
      targets: text,
      alpha: 1,
      y: 652,
      duration: 200,
      ease: 'Sine.easeOut',
    });
    this.tweens.add({
      targets: text,
      alpha: 0,
      delay: 1900,
      duration: 600,
      onComplete: () => text.destroy(),
    });

    this.toastText = text;
  }

  select(index) {
    if (this.overlayOpen || !this.buttons.length) return;
    const total = this.buttons.length;
    const next = ((index % total) + total) % total;
    if (next === this.selected) return;

    this.selected = next;
    this.buttons.forEach((button, i) => button.setFocused(i === next));
  }

  activateSelection() {
    if (this.activePanel === 'reset' && this.confirmPanel) {
      this.confirmPanel.activate();
      return;
    }

    if (this.overlayOpen) {
      this.closePanel();
      return;
    }
    const button = this.buttons[this.selected];
    if (button) button.activate();
  }

  bindKeyboard() {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;

    keyboard.addCapture('UP,DOWN,LEFT,RIGHT,W,S,R,H,C,ENTER,SPACE,ESC');

    keyboard.on('keydown-UP', () => this.select(this.selected - 1));
    keyboard.on('keydown-W', () => this.select(this.selected - 1));
    keyboard.on('keydown-DOWN', () => this.select(this.selected + 1));
    keyboard.on('keydown-S', () => this.select(this.selected + 1));
    keyboard.on('keydown-ENTER', () => this.activateSelection());
    keyboard.on('keydown-SPACE', () => this.activateSelection());
    keyboard.on('keydown-ESC', () => this.closePanel());
    keyboard.on('keydown-R', () => this.openResetConfirm());
    keyboard.on('keydown-H', () => this.openHistory());
    keyboard.on('keydown-C', () => this.openCodex());

    keyboard.on('keydown-LEFT', () => {
      if (this.activePanel === 'reset' && this.confirmPanel) this.confirmPanel.moveFocus(-1);
      else this.select(this.selected - 3);
    });

    keyboard.on('keydown-RIGHT', () => {
      if (this.activePanel === 'reset' && this.confirmPanel) this.confirmPanel.moveFocus(1);
      else this.select(this.selected + 3);
    });

    keyboard.on('keydown', (event) => {
      if (this.activePanel !== 'permanent' || !this.permanentPanel) return;

      const index = ['1', '2', '3'].indexOf(event.key);
      if (index >= 0) this.permanentPanel.buy(index);
    });
  }

  /* ------------------------------------------------------------------- frame */

  update(time, delta) {
    this.drawStars(time, delta);
    this.drawGrid(delta);
  }

  drawStars(time, delta) {
    const g = this.starLayer;
    g.clear();

    const step = delta / 16.667;

    for (const star of this.stars) {
      star.y -= star.speed * 0.12 * step;
      if (star.y < -4) {
        star.y = HORIZON - 10;
        star.x = Phaser.Math.Between(0, DESIGN_W);
      }

      const twinkle = 0.6 + 0.4 * Math.sin(time * 0.002 + star.phase);
      g.fillStyle(star.tint, star.base * twinkle);
      g.fillRect(Math.round(star.x), Math.round(star.y), star.size, star.size);
    }
  }

  drawGrid(delta) {
    const g = this.gridLayer;
    g.clear();

    this.gridScroll = (this.gridScroll + delta * 0.00016) % 1;

    const vanishX = DESIGN_W / 2;
    const columns = 24;
    const rows = 16;

    for (let i = 0; i <= columns; i += 1) {
      const t = i / columns;
      const xBottom = -DESIGN_W * 1.1 + t * (DESIGN_W * 3.2);
      g.lineStyle(1, PALETTE.cyan, 0.09);
      g.lineBetween(vanishX, HORIZON, xBottom, DESIGN_H + 60);
    }

    for (let i = 0; i < rows; i += 1) {
      const p = (i + this.gridScroll) / rows;
      const y = HORIZON + Math.pow(p, 2.3) * (DESIGN_H - HORIZON + 140);
      g.lineStyle(1, PALETTE.magenta, 0.05 + p * 0.14);
      g.lineBetween(0, y, DESIGN_W, y);
    }
  }
}
