const DEFAULT_WINDOW_MS = 8000;

/**
 * Rolling damage window. Every hit is stamped, then DPS is computed over the
 * last N seconds. Useful while balancing weapons: it answers "is this weapon
 * actually doing anything?" without wiring a profiler.
 */
export default class DamageLog {
  constructor(windowMs = DEFAULT_WINDOW_MS) {
    this.windowMs = windowMs;
    this.entries = [];
    this.total = 0;
    this.hits = 0;
  }

  record(amount, at) {
    const value = Math.max(0, Number(amount) || 0);

    this.entries.push({ at, value });
    this.total += value;
    this.hits += 1;
    this.prune(at);
  }

  prune(now) {
    while (this.entries.length > 0 && now - this.entries[0].at > this.windowMs) {
      this.entries.shift();
    }
  }

  /** Damage per second across the whole window (not per active second). */
  dps(now) {
    this.prune(now);

    const windowSeconds = this.windowMs / 1000;
    if (windowSeconds <= 0) return 0;

    const recent = this.entries.reduce((sum, entry) => sum + entry.value, 0);
    return recent / windowSeconds;
  }

  summary(now) {
    return {
      total: Math.round(this.total),
      hits: this.hits,
      dps: Math.round(this.dps(now) * 10) / 10,
    };
  }

  reset() {
    this.entries = [];
    this.total = 0;
    this.hits = 0;
  }
}
