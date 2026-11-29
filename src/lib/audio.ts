"use client";

/**
 * Tiny WebAudio engine. Everything is synthesized live: no audio files.
 *
 *  - ambient: detuned saw drone through a slowly breathing low-pass filter
 *  - beat:    16-step drum machine (kick / snare / hat) at 128 BPM with a
 *             look-ahead scheduler so timing stays tight while React renders
 */

import { useSyncExternalStore } from "react";

export type Track = "kick" | "snare" | "hat";
export const TRACKS: Track[] = ["kick", "snare", "hat"];
export const STEPS = 16;
export const BPM = 128;

const LOOKAHEAD_S = 0.12;
export const RADIO_BPM = 76;

/** ii-V-I-vi turnarounds in C with jazz extensions (MIDI notes). */
const PROGRESSION: Array<{ name: string; notes: number[] }> = [
  { name: "Dm9", notes: [50, 57, 60, 64, 65] },
  { name: "G13", notes: [43, 53, 59, 64] },
  { name: "Cmaj9", notes: [48, 55, 59, 62, 64] },
  { name: "Am9", notes: [45, 55, 59, 60, 64] },
  { name: "Fmaj7#11", notes: [41, 52, 57, 59, 64] },
  { name: "E7b9", notes: [40, 50, 56, 59, 65] },
  { name: "Am9", notes: [45, 55, 59, 60, 64] },
  { name: "D9", notes: [50, 54, 57, 60, 64] },
];
/** C major pentatonic, two octaves. */
const MELODY = [72, 74, 76, 79, 81, 84, 86, 88];
const TICK_MS = 25;

type Pattern = Record<Track, boolean[]>;

function defaultPattern(): Pattern {
  const row = (on: number[]) => Array.from({ length: STEPS }, (_, i) => on.includes(i));
  return {
    kick: row([0, 4, 8, 12]),
    snare: row([4, 12]),
    hat: row([2, 6, 10, 14]),
  };
}

export interface AudioSnapshot {
  ambient: boolean;
  beat: boolean;
  radio: boolean;
  /** Name of the chord the radio is playing right now. */
  chord: string;
  bar: number;
  pattern: Pattern;
  version: number;
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private noise: AudioBuffer | null = null;

  private ambientNodes: { gain: GainNode; stop: () => void } | null = null;

  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;

  private snapshot: AudioSnapshot = {
    ambient: false,
    beat: false,
    radio: false,
    chord: "",
    bar: 0,
    pattern: defaultPattern(),
    version: 0,
  };
  private levelData = new Uint8Array(64);
  private level = 0;

  // Radio state
  private radioTimer: number | null = null;
  private radioNext = 0;
  private radioStep = 0;
  private radioBar = 0;
  private radioBus: GainNode | null = null;
  private radioCrackle: AudioBufferSourceNode | null = null;
  private wobble: OscillatorNode | null = null;
  private wobbleGain: GainNode | null = null;
  private melodyNote = 76;
  private listeners = new Set<() => void>();
  private stepListeners = new Set<(step: number) => void>();

  /* ---------------- store plumbing ---------------- */

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getSnapshot = () => this.snapshot;

  private emit(patch: Partial<AudioSnapshot>) {
    this.snapshot = { ...this.snapshot, ...patch, version: this.snapshot.version + 1 };
    this.listeners.forEach((fn) => fn());
  }

  onStep(fn: (step: number) => void) {
    this.stepListeners.add(fn);
    return () => {
      this.stepListeners.delete(fn);
    };
  }

  getAnalyser() {
    return this.analyser;
  }

  /* ---------------- context ---------------- */

  private ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = 0.8;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.78;
      master.connect(analyser);
      analyser.connect(ctx.destination);

      const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      this.ctx = ctx;
      this.master = master;
      this.analyser = analyser;
      this.noise = buffer;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  /* ---------------- ambient ---------------- */

  setAmbient(on: boolean) {
    if (on === this.snapshot.ambient) return;
    if (on) {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      const t = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.06, t + 2.5);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 520;
      filter.Q.value = 6;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.07;
      lfoGain.gain.value = 320;
      lfo.connect(lfoGain).connect(filter.frequency);

      const voices = [
        { type: "sawtooth" as OscillatorType, freq: 55 },
        { type: "sawtooth" as OscillatorType, freq: 55.35 },
        { type: "sawtooth" as OscillatorType, freq: 82.6 },
        { type: "sine" as OscillatorType, freq: 110 },
      ].map(({ type, freq }) => {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = freq;
        osc.connect(filter);
        osc.start(t);
        return osc;
      });

      filter.connect(gain).connect(this.master);
      lfo.start(t);

      this.ambientNodes = {
        gain,
        stop: () => {
          const now = ctx.currentTime;
          gain.gain.cancelScheduledValues(now);
          gain.gain.setValueAtTime(gain.gain.value, now);
          gain.gain.linearRampToValueAtTime(0, now + 1.2);
          [...voices, lfo].forEach((o) => o.stop(now + 1.3));
        },
      };
    } else {
      this.ambientNodes?.stop();
      this.ambientNodes = null;
    }
    this.emit({ ambient: on });
  }

  /* ---------------- drum machine ---------------- */

  setBeat(on: boolean) {
    if (on === this.snapshot.beat) return;
    if (on) {
      if (this.snapshot.radio) this.setRadio(false);
      const ctx = this.ensure();
      if (!ctx) return;
      this.step = 0;
      this.nextTime = ctx.currentTime + 0.06;
      this.timer = window.setInterval(this.schedule, TICK_MS);
    } else {
      if (this.timer !== null) window.clearInterval(this.timer);
      this.timer = null;
      this.stepListeners.forEach((fn) => fn(-1));
    }
    this.emit({ beat: on });
  }

  toggleStep(track: Track, index: number) {
    const pattern = { ...this.snapshot.pattern, [track]: [...this.snapshot.pattern[track]] };
    pattern[track][index] = !pattern[track][index];
    this.emit({ pattern });
  }

  resetPattern() {
    this.emit({ pattern: defaultPattern() });
  }

  clearPattern() {
    const empty = () => Array.from({ length: STEPS }, () => false);
    this.emit({ pattern: { kick: empty(), snare: empty(), hat: empty() } });
  }

  stopAll() {
    this.setBeat(false);
    this.setAmbient(false);
    this.setRadio(false);
  }

  /** Create/resume the AudioContext from a user gesture. */
  prime() {
    this.ensure();
  }

  /** Short game/UI sound effects. Silent until the context exists. */
  sfx(kind: "block" | "breach" | "fp" | "wave" | "over" | "unlock") {
    const ctx = this.ctx;
    if (!ctx || !this.master || ctx.state !== "running") return;
    const t = ctx.currentTime;
    const tone = (freq: number, start: number, dur: number, type: OscillatorType, level: number, slideTo?: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t + start);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + start + dur);
      gain.gain.setValueAtTime(0, t + start);
      gain.gain.linearRampToValueAtTime(level, t + start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, t + start + dur);
      osc.connect(gain).connect(this.master!);
      osc.start(t + start);
      osc.stop(t + start + dur + 0.02);
    };
    switch (kind) {
      case "block":
        tone(880, 0, 0.08, "triangle", 0.12, 1320);
        break;
      case "fp":
        tone(220, 0, 0.14, "square", 0.05, 160);
        break;
      case "breach":
        tone(140, 0, 0.35, "sawtooth", 0.12, 55);
        tone(147, 0, 0.35, "sawtooth", 0.08, 58);
        break;
      case "wave":
        [523, 659, 784].forEach((f, i) => tone(f, i * 0.07, 0.16, "triangle", 0.08));
        break;
      case "over":
        [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.12, 0.3, "triangle", 0.09));
        break;
      case "unlock":
        [659, 784, 988, 1319].forEach((f, i) => tone(f, i * 0.06, 0.22, "sine", 0.07));
        break;
    }
  }

  /** Smoothed low-frequency energy 0..1, for audio-reactive visuals. */
  getLevel(): number {
    const a = this.analyser;
    if (!a || !(this.snapshot.beat || this.snapshot.ambient || this.snapshot.radio)) {
      this.level *= 0.9;
      return this.level;
    }
    a.getByteFrequencyData(this.levelData);
    let sum = 0;
    for (let i = 1; i < 9; i++) sum += this.levelData[i];
    const target = Math.min(1, sum / (8 * 255) / 0.75);
    this.level += (target - this.level) * (target > this.level ? 0.5 : 0.12);
    return this.level;
  }

  /* ---------------- lofi radio ---------------- */

  setRadio(on: boolean) {
    if (on === this.snapshot.radio) return;
    if (on) {
      if (this.snapshot.beat) this.setBeat(false);
      const ctx = this.ensure();
      if (!ctx || !this.master || !this.noise) return;
      const t = ctx.currentTime;

      // Warm bus: everything through a gentle low-pass.
      const bus = ctx.createGain();
      bus.gain.setValueAtTime(0, t);
      bus.gain.linearRampToValueAtTime(0.9, t + 1.5);
      const warm = ctx.createBiquadFilter();
      warm.type = "lowpass";
      warm.frequency.value = 2600;
      warm.Q.value = 0.4;
      bus.connect(warm).connect(this.master);

      // Tape wobble: slow LFO routed into every oscillator's detune.
      const wobble = ctx.createOscillator();
      wobble.frequency.value = 0.35;
      const wobbleGain = ctx.createGain();
      wobbleGain.gain.value = 7;
      wobble.connect(wobbleGain);
      wobble.start(t);

      // Vinyl crackle + hiss.
      const len = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const hiss = (Math.random() * 2 - 1) * 0.012;
        const pop = Math.random() < 0.0006 ? (Math.random() * 2 - 1) * (0.3 + Math.random() * 0.5) : 0;
        d[i] = hiss + pop;
      }
      const crackle = ctx.createBufferSource();
      crackle.buffer = buf;
      crackle.loop = true;
      const crackleFilter = ctx.createBiquadFilter();
      crackleFilter.type = "bandpass";
      crackleFilter.frequency.value = 2400;
      crackleFilter.Q.value = 0.6;
      const crackleGain = ctx.createGain();
      crackleGain.gain.value = 0.5;
      crackle.connect(crackleFilter).connect(crackleGain).connect(bus);
      crackle.start(t);

      this.radioBus = bus;
      this.radioCrackle = crackle;
      this.wobble = wobble;
      this.wobbleGain = wobbleGain;
      this.radioStep = 0;
      this.radioBar = 0;
      this.radioNext = t + 0.1;
      this.radioTimer = window.setInterval(this.scheduleRadio, TICK_MS);
      this.emit({ radio: true, chord: PROGRESSION[0].name, bar: 0 });
    } else {
      if (this.radioTimer !== null) window.clearInterval(this.radioTimer);
      this.radioTimer = null;
      const ctx = this.ctx;
      const bus = this.radioBus;
      if (ctx && bus) {
        const now = ctx.currentTime;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setValueAtTime(bus.gain.value, now);
        bus.gain.linearRampToValueAtTime(0, now + 0.8);
        this.radioCrackle?.stop(now + 0.85);
        this.wobble?.stop(now + 0.85);
      }
      this.radioBus = null;
      this.radioCrackle = null;
      this.wobble = null;
      this.wobbleGain = null;
      this.emit({ radio: false, chord: "" });
    }
  }

  private scheduleRadio = () => {
    const ctx = this.ctx;
    if (!ctx || !this.radioBus) return;
    const sixteenth = 60 / RADIO_BPM / 4;
    while (this.radioNext < ctx.currentTime + LOOKAHEAD_S) {
      const step = this.radioStep;
      // Swing: push every off-beat 8th late.
      const swing = step % 4 === 2 ? sixteenth * 0.33 : 0;
      const time = this.radioNext + swing;
      const chord = PROGRESSION[this.radioBar % PROGRESSION.length];

      if (step === 0) {
        this.playChord(chord.notes, time, sixteenth * 16);
        const bar = this.radioBar;
        const delay = Math.max(0, (time - ctx.currentTime) * 1000);
        window.setTimeout(() => {
          if (this.snapshot.radio) this.emit({ chord: chord.name, bar });
        }, delay);
      }
      if (step === 0 || step === 10) this.softKick(time);
      if (step === 4 || step === 12) this.brushSnare(time);
      if (step % 2 === 0) this.softHat(time, step % 4 === 0 ? 0.05 : 0.03);
      if (step % 2 === 0 && step !== 0 && Math.random() < 0.3) this.melody(time, sixteenth * 3);

      this.radioNext += sixteenth;
      this.radioStep = (step + 1) % 16;
      if (this.radioStep === 0) this.radioBar++;
    }
  };

  private keyVoice(midi: number, t: number, dur: number, level: number, type: OscillatorType) {
    const ctx = this.ctx!;
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + 0.06);
    gain.gain.setTargetAtTime(level * 0.55, t + 0.1, 0.6);
    gain.gain.setTargetAtTime(0, t + dur - 0.1, 0.35);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1800, t);
    filter.frequency.exponentialRampToValueAtTime(700, t + dur);
    [-5, 5].forEach((cents) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      osc.detune.value = cents;
      const wobble = this.wobbleGain;
      wobble?.connect(osc.detune);
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + dur + 1.2);
      // Release the LFO link once the note ends so finished voices can be collected.
      osc.onended = () => {
        try {
          wobble?.disconnect(osc.detune);
        } catch {
          // already disconnected
        }
        osc.disconnect();
      };
    });
    filter.connect(gain).connect(this.radioBus!);
  }

  private playChord(notes: number[], t: number, dur: number) {
    notes.forEach((n, i) => this.keyVoice(n, t + i * 0.025, dur, 0.055, i === 0 ? "sine" : "triangle"));
  }

  private melody(t: number, dur: number) {
    const idx = MELODY.indexOf(this.melodyNote);
    const from = idx < 0 ? 2 : idx;
    const nextIdx = Math.max(0, Math.min(MELODY.length - 1, from + Math.round((Math.random() - 0.5) * 3)));
    this.melodyNote = MELODY[nextIdx];
    this.keyVoice(this.melodyNote, t, dur, 0.045, "sine");
  }

  private softKick(t: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.18);
    gain.gain.setValueAtTime(0.6, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(gain).connect(this.radioBus!);
    osc.start(t);
    osc.stop(t + 0.4);
  }

  private brushSnare(t: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1400;
    bp.Q.value = 0.5;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    src.connect(bp).connect(gain).connect(this.radioBus!);
    src.start(t);
    src.stop(t + 0.32);
  }

  private softHat(t: number, level: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 6500;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    src.connect(hp).connect(gain).connect(this.radioBus!);
    src.start(t);
    src.stop(t + 0.05);
  }


  private schedule = () => {
    const ctx = this.ctx;
    if (!ctx) return;
    const secondsPerStep = 60 / BPM / 4;
    while (this.nextTime < ctx.currentTime + LOOKAHEAD_S) {
      const step = this.step;
      const time = this.nextTime;
      const { pattern } = this.snapshot;
      if (pattern.kick[step]) this.kick(time);
      if (pattern.snare[step]) this.snare(time);
      if (pattern.hat[step]) this.hat(time, step % 4 === 2 ? 0.22 : 0.12);

      const delay = Math.max(0, (time - ctx.currentTime) * 1000);
      window.setTimeout(() => {
        if (this.snapshot.beat) this.stepListeners.forEach((fn) => fn(step));
      }, delay);

      this.nextTime += secondsPerStep;
      this.step = (this.step + 1) % STEPS;
    }
  };

  private kick(t: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    gain.gain.setValueAtTime(0.95, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    osc.connect(gain).connect(this.master!);
    osc.start(t);
    osc.stop(t + 0.34);
  }

  private snare(t: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1900;
    bp.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.42, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    src.connect(bp).connect(gain).connect(this.master!);
    src.start(t);
    src.stop(t + 0.18);

    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = "triangle";
    body.frequency.setValueAtTime(190, t);
    bodyGain.gain.setValueAtTime(0.25, t);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    body.connect(bodyGain).connect(this.master!);
    body.start(t);
    body.stop(t + 0.1);
  }

  private hat(t: number, level: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    src.connect(hp).connect(gain).connect(this.master!);
    src.start(t);
    src.stop(t + 0.06);
  }
}

export const audio = new AudioEngine();

const serverSnapshot: AudioSnapshot = {
  ambient: false,
  beat: false,
  radio: false,
  chord: "",
  bar: 0,
  pattern: defaultPattern(),
  version: -1,
};

/** Subscribes a component to the audio engine's state. */
export function useAudio(): AudioSnapshot {
  return useSyncExternalStore(audio.subscribe, audio.getSnapshot, () => serverSnapshot);
}
