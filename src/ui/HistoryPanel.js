import { PALETTE, CSS, FONT } from './theme.js';
import PanelFrame from './PanelFrame.js';
import { historyStats } from '../game/runHistory.js';
import { formatDuration, loadSave } from '../game/save.js';
import { ARENAS } from '../game/config.js';

const ROW_H = 40;
const ROW_GAP = 6;

const arenaName = (id) => (ARENAS.find((arena) => arena.id === id) || {}).name || 'UNKNOWN';

/** Last runs, newest first. Read-only view over save.history. */
export default class HistoryPanel {
  constructor(scene) {
    this.scene = scene;
    this.frame = new PanelFrame(scene, {
      title: 'RUN HISTORY',
      subtitle: '',
      height: 520,
    });

    this.render();
  }

  render() {
    const save = loadSave();
    const history = save.history || [];
    const stats = historyStats(history);

    this.frame.setSubtitle(
      stats.count === 0
        ? 'NO RUNS YET'
        : `${stats.count} RUNS · BEST ${formatDuration(stats.bestTimeMs)} · AVG ${formatDuration(stats.averageTimeMs)}`
    );

    if (history.length === 0) {
      this.frame.add(
        this.scene.add
          .text(this.frame.cx, this.frame.contentTop + 60, 'Finish a run to fill this list.', {
            fontFamily: FONT.mono,
            fontSize: '14px',
            color: CSS.muted,
          })
          .setOrigin(0.5)
      );
      return;
    }

    const columns = [this.frame.left, this.frame.left + 74, this.frame.left + 178, this.frame.left + 300, this.frame.left + 408, this.frame.left + 540];
    const header = ['#', 'TIME', 'KILLS', 'LEVEL', 'BOSSES', 'ARENA'];

    header.forEach((label, index) => {
      this.frame.add(
        this.scene.add
          .text(columns[index], this.frame.contentTop, label, {
            fontFamily: FONT.mono,
            fontSize: '11px',
            color: CSS.dim,
          })
          .setOrigin(0, 0.5)
      );
    });

    history.forEach((run, index) => {
      const y = this.frame.contentTop + 26 + index * (ROW_H + ROW_GAP);
      const best = run.timeMs > 0 && run.timeMs === stats.bestTimeMs;
      const color = best ? PALETTE.lime : 0x1a2a4a;

      const row = this.scene.add.graphics();
      row.fillStyle(color, best ? 0.12 : 0.05);
      row.fillRect(this.frame.left, y - ROW_H / 2, this.frame.width - 88, ROW_H);
      row.lineStyle(1, best ? PALETTE.lime : PALETTE.cyan, best ? 0.7 : 0.18);
      row.strokeRect(this.frame.left, y - ROW_H / 2, this.frame.width - 88, ROW_H);
      this.frame.add(row);

      const cells = [
        String(history.length - index).padStart(2, '0'),
        formatDuration(run.timeMs),
        String(run.kills),
        String(run.level),
        String(run.bossKills),
        arenaName(run.arenaId),
      ];

      cells.forEach((value, cell) => {
        const text = this.scene.add
          .text(columns[cell], y, value, {
            fontFamily: FONT.mono,
            fontSize: '13px',
            color: cell === 1 ? (best ? CSS.lime : CSS.text) : CSS.muted,
          })
          .setOrigin(0, 0.5);
        this.frame.add(text);
      });
    });
  }

  destroy() {
    this.frame.destroy();
  }
}
