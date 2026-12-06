/**
 * Tiny procedural sound bus using the Web Audio API — no audio files, no
 * dependencies. Every sound is an oscillator or a burst of noise, so it stays
 * offline and easy to replace.
 *
 * Browsers only allow audio after a user gesture, so `unlock()` is called from
 * the first pointer/key event.
 */
class AudioBus {
  constructor() {
    this.context = null;
    this.master = null;
    this.enabled = true;
    this.volume = 0.32;
  }

  ensure() {
    if (!this.enabled) return null;

    if (!this.context) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;

      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.context.destination);
    }

    if (this.context.state === 'suspended') this.context.resume();
    return this.context;
  }

  /** Call once from the first user gesture. */
  unlock() {
    this.ensure();
  }

  setEnabled(enabled) {
    this.enabled = !!enabled;
    if (this.enabled) this.ensure();
  }

  setVolume(value) {
    this.volume = PhaserMathClamp(value, 0, 1);
    if (this.master) this.master.gain.value = this.volume;
  }

  /** Short tone with an optional pitch slide. */
  blip({ freq = 440, to = null, type = 'square', duration = 0.08, gain = 0.25, delay = 0 }) {
    const ctx = this.ensure();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + duration);

    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(amp);
    amp.connect(this.master);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  /** Filtered noise burst, used for hits and explosions. */
  noise({ duration = 0.2, gain = 0.3, cutoff = 1200, delay = 0 }) {
    const ctx = this.ensure();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < frames; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    }

    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, start);

    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    source.buffer = buffer;
    source.connect(filter);
    filter.connect(amp);
    amp.connect(this.master);
    source.start(start);
  }

  pickup() {
    this.blip({ freq: 880, to: 1320, type: 'triangle', duration: 0.06, gain: 0.12 });
  }

  hit() {
    this.blip({ freq: 240, to: 180, type: 'square', duration: 0.05, gain: 0.1 });
  }

  kill() {
    this.noise({ duration: 0.16, gain: 0.16, cutoff: 1600 });
  }

  hurt() {
    this.blip({ freq: 180, to: 70, type: 'sawtooth', duration: 0.22, gain: 0.22 });
  }

  levelUp() {
    this.blip({ freq: 520, type: 'square', duration: 0.09, gain: 0.16 });
    this.blip({ freq: 660, type: 'square', duration: 0.09, gain: 0.16, delay: 0.09 });
    this.blip({ freq: 880, type: 'square', duration: 0.14, gain: 0.16, delay: 0.18 });
  }

  boss() {
    this.blip({ freq: 120, to: 60, type: 'sawtooth', duration: 0.6, gain: 0.26 });
    this.noise({ duration: 0.5, gain: 0.14, cutoff: 420, delay: 0.05 });
  }

  bossDown() {
    this.noise({ duration: 0.7, gain: 0.3, cutoff: 900 });
    this.blip({ freq: 300, to: 90, type: 'triangle', duration: 0.5, gain: 0.2 });
  }
}

function PhaserMathClamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export const audio = new AudioBus();
export default audio;
