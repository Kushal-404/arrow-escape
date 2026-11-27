import { bus, EVT } from '../events';
import { save } from '../store';

/** Tiny synthesised audio: no asset files, all via the Web Audio API. */
export class AudioSystem {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicTimer: number | null = null;
  private chordIndex = 0;

  constructor() {
    const unlock = () => {
      this.ensure();
      this.syncMusic();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });

    bus.on(EVT.cleared, () => this.tone([520, 780], 0.09, 'triangle', 0.16));
    bus.on(EVT.blocked, () => this.tone([140, 110], 0.16, 'sawtooth', 0.09));
    bus.on(EVT.hint, () => this.tone([880], 0.12, 'sine', 0.12));
    bus.on(EVT.undo, () => this.tone([420, 330], 0.08, 'sine', 0.1));
    bus.on(EVT.complete, () => [523, 659, 784, 1047].forEach((f, i) => this.tone([f], 0.2, 'triangle', 0.16, i * 0.11)));
  }

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.6;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private tone(freqs: number[], dur: number, type: OscillatorType, vol: number, delay = 0): void {
    if (!save.data.settings.sound) return;
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime + delay;
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f, t0 + (i * dur) / freqs.length);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.05);
      osc.connect(gain).connect(this.master!);
      osc.start(t0);
      osc.stop(t0 + dur + 0.08);
    });
  }

  /** Call after the music setting changes. */
  syncMusic(): void {
    const want = save.data.settings.music && save.data.settings.sound;
    if (want && this.musicTimer === null && this.ctx) {
      this.playChord();
      this.musicTimer = window.setInterval(() => this.playChord(), 4000);
    } else if (!want && this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playChord(): void {
    const chords = [[220, 277, 330], [196, 247, 294], [175, 220, 262], [196, 247, 330]];
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime;
    for (const f of chords[this.chordIndex++ % chords.length]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.035, t0 + 1.2);
      gain.gain.linearRampToValueAtTime(0.0001, t0 + 4);
      osc.connect(gain).connect(this.master);
      osc.start(t0);
      osc.stop(t0 + 4.1);
    }
  }
}
