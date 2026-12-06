/**
 * Tiny deterministic RNG (mulberry32). Use it instead of Math.random when you
 * want a run to be reproducible from a seed — daily runs, replays, tests.
 *
 *   const rng = new Rng(1234);
 *   rng.int(1, 6);           // 1..6
 *   rng.pick(['a', 'b']);    // uniform pick
 *   rng.weighted(TABLE);     // { weight } entries
 */
export default class Rng {
  constructor(seed = Date.now()) {
    this.seed = seed >>> 0;
    this.state = this.seed;
  }

  reset(seed = this.seed) {
    this.seed = seed >>> 0;
    this.state = this.seed;
    return this;
  }

  /** Float in [0, 1). */
  next() {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  between(min, max) {
    return min + this.next() * (max - min);
  }

  int(min, max) {
    return Math.floor(this.between(min, max + 1));
  }

  pick(list) {
    if (!list || list.length === 0) return null;
    return list[Math.floor(this.next() * list.length)];
  }

  /** `entries` is an array of objects with a numeric `weight`. */
  weighted(entries) {
    const total = entries.reduce((sum, entry) => sum + (entry.weight ?? 0), 0);
    if (total <= 0) return null;

    let roll = this.next() * total;
    for (let i = 0; i < entries.length; i += 1) {
      roll -= entries[i].weight ?? 0;
      if (roll <= 0) return entries[i];
    }

    return entries[entries.length - 1];
  }

  chance(probability) {
    return this.next() < probability;
  }
}
