import { PALETTE, CSS, FONT } from './theme.js';

const XP_BAR = { x: 30, y: 58, w: 260, h: 10 };
const HP_BAR = { x: 30, y: 658, w: 300, h: 16 };
const BOSS_BAR = { x: 340, y: 100, w: 600, h: 14 };
const DASH_BAR = { x: 30, y: 686, w: 180, h: 6 };

/** Screen-fixed run readout: level, XP, health, timer, kills and boss bar. */
export default class Hud {
  constructor(scene) {
    this.scene = scene;
    this.graphics = scene.add.graphics().setScrollFactor(0).setDepth(120);

    this.levelText = scene.add
      .text(30, 22, 'LV 01', {
        fontFamily: FONT.mono,
        fontSize: '22px',
        fontStyle: 'bold',
        color: CSS.cyan,
      })
      .setScrollFactor(0)
      .setDepth(121);

    this.xpText = scene.add
      .text(296, 24, '', {
        fontFamily: FONT.mono,
        fontSize: '14px',
        color: CSS.muted,
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(121);

    this.hpText = scene.add
      .text(30, 632, 'HP 100 / 100', {
        fontFamily: FONT.mono,
        fontSize: '15px',
        color: CSS.text,
      })
      .setScrollFactor(0)
      .setDepth(121);

    this.timeText = scene.add
      .text(1250, 22, '00:00', {
        fontFamily: FONT.mono,
        fontSize: '26px',
        fontStyle: 'bold',
        color: CSS.text,
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(121);

    this.killsText = scene.add
      .text(1250, 54, 'KILLS 0', {
        fontFamily: FONT.mono,
        fontSize: '15px',
        color: CSS.muted,
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(121);

    this.dashText = scene.add
      .text(DASH_BAR.x + DASH_BAR.w + 10, DASH_BAR.y + 3, 'DASH', {
        fontFamily: FONT.mono,
        fontSize: '10px',
        color: CSS.dim,
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(121);

    this.arenaText = scene.add
      .text(640, 62, '', {
        fontFamily: FONT.mono,
        fontSize: '13px',
        color: CSS.dim,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(121);

    this.bossText = scene.add
      .text(BOSS_BAR.x + BOSS_BAR.w / 2, BOSS_BAR.y - 16, '', {
        fontFamily: FONT.mono,
        fontSize: '13px',
        fontStyle: 'bold',
        color: CSS.magenta,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(121)
      .setVisible(false);
  }

  update(state) {
    const g = this.graphics;
    g.clear();

    this.drawBar(g, XP_BAR, state.xp / state.xpToNext, PALETTE.cyan);

    const hpRatio = state.hp / state.maxHp;
    this.drawBar(g, HP_BAR, hpRatio, hpRatio > 0.35 ? PALETTE.lime : PALETTE.magenta);

    this.levelText.setText(`LV ${String(state.level).padStart(2, '0')}`);
    this.xpText.setText(`${Math.floor(state.xp)} / ${state.xpToNext} XP`);
    this.hpText.setText(`HP ${Math.max(0, Math.ceil(state.hp))} / ${state.maxHp}`);
    this.timeText.setText(this.formatTime(state.time));
    this.killsText.setText(`KILLS ${state.kills}`);

    if (state.arenaName) this.arenaText.setText(state.arenaName);

    if (state.dash) {
      this.drawBar(g, DASH_BAR, state.dash.progress, state.dash.ready ? PALETTE.lime : PALETTE.purple);
      this.dashText.setColor(state.dash.ready ? CSS.lime : CSS.dim);
    }

    if (state.boss) {
      this.bossText.setVisible(true);
      this.bossText.setText(
        `BOSS ${state.boss.name || ''}  ${Math.ceil(Math.max(0, state.boss.hp))} / ${state.boss.maxHp}`
      );
      this.drawBar(g, BOSS_BAR, state.boss.hp / state.boss.maxHp, PALETTE.magenta);
    } else if (this.bossText.visible) {
      this.bossText.setVisible(false);
    }
  }

  drawBar(g, rect, ratio, color) {
    g.fillStyle(0x0b1230, 0.88);
    g.fillRect(rect.x, rect.y, rect.w, rect.h);

    const clamped = Phaser.Math.Clamp(ratio, 0, 1);
    if (clamped > 0) {
      g.fillStyle(color, 0.95);
      g.fillRect(rect.x + 1, rect.y + 1, (rect.w - 2) * clamped, rect.h - 2);
    }

    g.lineStyle(1, color, 0.45);
    g.strokeRect(rect.x, rect.y, rect.w, rect.h);
  }

  formatTime(ms) {
    const total = Math.floor(ms / 1000);
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
}
