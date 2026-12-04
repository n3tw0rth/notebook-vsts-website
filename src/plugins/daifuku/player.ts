import { impulse } from '../mochi/engine';
import { type Music, type Part, type Sequence, bpm, build } from './theory';

// daifuku's preview sound: a small two-oscillator voice per note, plus a look-ahead step sequencer.
// The AudioContext is created on the first play or chord tap (a user gesture).

type AudioContextCtor = typeof AudioContext;

const LOOKAHEAD_S = 0.12;
const TICK_MS = 25;

export class DaifukuPlayer {
  private ac: AudioContext | null = null;
  private bus: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private seq: Sequence | null = null;
  private curStep = 0;
  private nextTime = 0;
  private ui: Array<{ step: number; time: number }> = [];
  private lastShown = -1;

  get playing() {
    return this.timer !== null;
  }

  /** Play a chord (and its bass note) once, e.g. when a pad is tapped. */
  audition(notes: number[], rootPc: number) {
    const ac = this.ensure();
    if (!ac) return;
    const t = ac.currentTime + 0.02;
    for (const n of notes) this.playNote({ note: n, vel: 0.9, part: 'chord' }, t, 0.9);
    this.playNote({ note: 36 + rootPc, vel: 0.9, part: 'bass' }, t, 0.9);
  }

  previewNote(note: number) {
    const ac = this.ensure();
    if (!ac) return;
    this.playNote({ note, vel: 0.9, part: 'melody' }, ac.currentTime + 0.01, 0.3);
  }

  /**
   * Start looping. getMusic is read at the start of every loop (and for tempo on every step),
   * so edits are heard on the next pass. onStep reports the step that is sounding now.
   */
  start(getMusic: () => Music, onStep: (step: number) => void): boolean {
    const ac = this.ensure();
    if (!ac) return false;
    this.seq = build(getMusic());
    this.curStep = 0;
    this.nextTime = ac.currentTime + 0.06;
    this.ui = [];
    this.lastShown = -1;
    this.clearTimer();
    this.timer = setInterval(() => this.tick(getMusic, onStep), TICK_MS);
    return true;
  }

  stop() {
    this.clearTimer();
  }

  dispose() {
    this.clearTimer();
    const ac = this.ac;
    this.ac = null;
    this.bus = null;
    if (ac) void ac.close().catch(() => {});
  }

  // ---- internals ----

  private clearTimer() {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  private tick(getMusic: () => Music, onStep: (step: number) => void) {
    const ac = this.ac;
    if (!ac || this.timer === null) return;
    const music = getMusic();
    const secPerStep = 15 / bpm(music);
    while (this.nextTime < ac.currentTime + LOOKAHEAD_S) {
      if (!this.seq || this.curStep === 0 || this.curStep >= this.seq.total) {
        this.curStep = 0;
        this.seq = build(music);
      }
      const st = this.curStep;
      for (const ev of this.seq.byStep[st] || []) this.playNote(ev, this.nextTime + ev.off * secPerStep, ev.dur * secPerStep);
      this.ui.push({ step: st, time: this.nextTime });
      this.nextTime += secPerStep;
      this.curStep = st + 1;
    }
    let show: { step: number } | null = null;
    while (this.ui.length && this.ui[0]!.time <= ac.currentTime) show = this.ui.shift()!;
    if (show && show.step !== this.lastShown) {
      this.lastShown = show.step;
      onStep(show.step);
    }
  }

  private ensure(): AudioContext | null {
    if (!this.ac) {
      const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
      const AC = w.AudioContext || w.webkitAudioContext;
      if (!AC) return null;
      const ac = new AC();
      const master = ac.createGain();
      master.gain.value = 0.8;
      const comp = ac.createDynamicsCompressor();
      const bus = ac.createGain();
      const verb = ac.createConvolver();
      verb.buffer = impulse(ac, 2.2);
      const verbWet = ac.createGain();
      verbWet.gain.value = 0.22;
      bus.connect(master);
      bus.connect(verb);
      verb.connect(verbWet);
      verbWet.connect(master);
      master.connect(comp);
      comp.connect(ac.destination);
      this.ac = ac;
      this.bus = bus;
    }
    if (this.ac.state === 'suspended') void this.ac.resume();
    return this.ac;
  }

  private playNote(ev: { note: number; vel: number; part: Part }, when: number, dur: number) {
    const ac = this.ac;
    const bus = this.bus;
    if (!ac || !bus) return;
    const part = ev.part;
    const f = 440 * Math.pow(2, (ev.note - 69) / 12);
    const g = ac.createGain();
    const flt = ac.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = part === 'melody' ? 2600 : part === 'bass' ? 900 : 2200;
    const types: OscillatorType[] = part === 'melody' ? ['square', 'triangle'] : part === 'bass' ? ['sine', 'triangle'] : ['triangle', 'sine'];
    const peak = (part === 'melody' ? 0.09 : part === 'bass' ? 0.22 : 0.075) * ev.vel;
    const rel = part === 'chord' ? 0.35 : 0.18;
    const oscs = types.map((type, i) => {
      const o = ac.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.detune.value = i ? 5 : -3;
      o.connect(flt);
      o.start(when);
      o.stop(when + dur + rel + 0.1);
      return o;
    });
    flt.connect(g);
    g.connect(bus);
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(peak, when + 0.008);
    g.gain.setTargetAtTime(peak * 0.58, when + 0.01, 0.25);
    g.gain.setTargetAtTime(0, when + dur, rel / 4);
    oscs[0]!.onended = () => {
      try {
        g.disconnect();
      } catch {
        // Context already closed.
      }
    };
  }
}
