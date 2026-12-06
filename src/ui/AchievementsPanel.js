import { PALETTE, CSS, FONT } from './theme.js';
import PanelFrame from './PanelFrame.js';
import { achievementRows } from '../game/achievements.js';
import { loadSave } from '../game/save.js';

const ROW_W = 780;
const ROW_H = 58;
const ROW_GAP = 8;

/** Milestone list. Read-only: the run end flow grants the rewards. */
export default class AchievementsPanel {
  constructor(scene) {
    this.scene = scene;
    this.frame = new PanelFrame(scene, {
      title: 'ACHIEVEMENTS',
      subtitle: '',
      height: 520,
    });

    this.render();
  }

  render() {
    const save = loadSave();
    const rows = achievementRows(save);
    const earned = rows.filter((row) => row.earned).length;

    this.frame.setSubtitle(`${earned} / ${rows.length} EARNED · REWARDS ARE PAID IN CORES`);

    rows.forEach((row, index) => {
      this.frame.add(this.buildRow(row, index));
    });
  }

  buildRow(achievement, index) {
    const scene = this.scene;
    const y = this.frame.contentTop + index * (ROW_H + ROW_GAP);
    const container = scene.add.container(this.frame.cx, y);
    const hw = ROW_W / 2;
    const hh = ROW_H / 2;
    const color = achievement.earned ? PALETTE.lime : 0x4f5f80;

    const frame = scene.add.graphics();
    frame.fillStyle(color, achievement.earned ? 0.1 : 0.04);
    frame.fillRect(-hw, -hh, ROW_W, ROW_H);
    frame.lineStyle(1, color, achievement.earned ? 0.8 : 0.35);
    frame.strokeRect(-hw, -hh, ROW_W, ROW_H);

    const name = scene.add
      .text(-hw + 22, -10, achievement.name, {
        fontFamily: FONT.mono,
        fontSize: '16px',
        fontStyle: 'bold',
        color: achievement.earned ? '#eaf6ff' : CSS.muted,
      })
      .setOrigin(0, 0.5);

    const detail = scene.add
      .text(-hw + 22, 12, achievement.detail, {
        fontFamily: FONT.mono,
        fontSize: '12px',
        color: CSS.muted,
      })
      .setOrigin(0, 0.5);

    const chip = scene.add
      .text(hw - 22, 0, achievement.earned ? `+${achievement.reward}  EARNED` : `⬥ ${achievement.reward}`, {
        fontFamily: FONT.mono,
        fontSize: '13px',
        fontStyle: 'bold',
        color: achievement.earned ? CSS.lime : CSS.dim,
      })
      .setOrigin(1, 0.5);

    container.add([frame, name, detail, chip]);
    return container;
  }

  destroy() {
    this.frame.destroy();
  }
}
