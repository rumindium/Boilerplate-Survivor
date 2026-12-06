/**
 * Burst pacing: a quiet gap, then a sustained burst, then a gap again. Reads the
 * arena's `spawn` block so each arena still feels different.
 *
 * `tick(delta, seconds)` returns how many enemies to spawn this frame.
 */
const CALM_MIN_MS = 1500;
const CALM_MAX_MS = 2600;
const BURST_MS = 2200;

export default class WaveDirector {
  constructor(random = Math.random) {
    this.random = random;
    this.reset();
  }

  reset() {
    this.state = 'calm';
    this.stateLeftMs = 2200;
    this.left = 0;
    this.spawnAccum = 0;
  }

  /** Enemies in a burst: grows with run time. */
  burstSize(seconds) {
    return Math.min(18, 5 + Math.floor(seconds / 20) * 2);
  }

  /** Delay between spawns inside a burst (about twice as fast as the calm rate). */
  spawnInterval(spawn, seconds) {
    const base = spawn.baseDelayMs * 0.5 - seconds * spawn.delayDecayPerSecond * 0.6;
    return Math.max(spawn.minDelayMs * 0.7, base);
  }

  calmDuration(spawn) {
    const scale = spawn.baseDelayMs / 1100;
    return (CALM_MIN_MS + this.random() * (CALM_MAX_MS - CALM_MIN_MS)) * scale;
  }

  tick(delta, seconds, spawn) {
    this.stateLeftMs -= delta;

    if (this.state === 'calm') {
      if (this.stateLeftMs > 0) return 0;

      this.state = 'burst';
      this.stateLeftMs = BURST_MS;
      this.left = this.burstSize(seconds);
      this.spawnAccum = 0;
    }

    const interval = this.spawnInterval(spawn, seconds);
    this.spawnAccum += delta;

    let spawns = 0;
    while (this.spawnAccum >= interval && this.left > 0) {
      this.spawnAccum -= interval;
      this.left -= 1;
      spawns += 1;
    }

    if (this.left <= 0 || this.stateLeftMs <= 0) {
      this.state = 'calm';
      this.stateLeftMs = this.calmDuration(spawn);
      this.left = 0;
    }

    return spawns;
  }
}
