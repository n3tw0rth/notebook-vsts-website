import { type Patch, attackS, cents, decayS, hz, lfoHz, q, releaseS, semi } from './model';

// mochi's Web Audio engine. The AudioContext is created on the first note, which is
// always a user gesture, so browsers allow it to start.
//
// voice: osc A + osc B -> biquad filter -> VCA -> bus
// bus -> drive (waveshaper) -> dry + delay (feedback) + reverb (convolver) -> master -> compressor -> out
// One shared LFO feeds every voice's filter detune or oscillator detune.

interface Nodes {
  master: GainNode;
  bus: GainNode;
  shaper: WaveShaperNode;
  delayWet: GainNode;
  verbWet: GainNode;
  lfo: OscillatorNode;
  lfoAmt: GainNode;
}

interface Voice {
  oscs: Array<{ k: 'a' | 'b'; o: OscillatorNode; g: GainNode }>;
  filter: BiquadFilterNode;
  vca: GainNode;
  fc: number;
  lfoTo: string | null;
  lfoParams: AudioParam[];
}

type AudioContextCtor = typeof AudioContext;

export class MochiEngine {
  private ac: AudioContext | null = null;
  private n: Nodes | null = null;
  private voices = new Map<number, Voice>();
  private drive = -1;

  constructor(private patch: Patch) {}

  setPatch(patch: Patch) {
    this.patch = patch;
    this.apply();
  }

  noteOn(m: number) {
    const ac = this.ensure();
    if (!ac || !this.n) return;
    if (ac.state === 'suspended') void ac.resume();
    const old = this.voices.get(m);
    if (old) this.kill(old, 0.02);

    const s = this.patch;
    const p = s.p;
    const t = ac.currentTime;
    const f0 = 440 * Math.pow(2, (m - 69) / 12);
    const v: Voice = { oscs: [], filter: ac.createBiquadFilter(), vca: ac.createGain(), fc: 0, lfoTo: null, lfoParams: [] };
    v.filter.type = s.fType;
    v.filter.Q.value = q(p.reso);
    for (const k of ['a', 'b'] as const) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = s[`${k}Wave`];
      o.frequency.value = f0;
      o.detune.value = this.oscDetune(k);
      g.gain.value = this.oscGain(k);
      o.connect(g);
      g.connect(v.filter);
      o.start(t);
      v.oscs.push({ k, o, g });
    }
    v.filter.connect(v.vca);
    v.vca.connect(this.n.bus);

    const atk = attackS(p.atk);
    const dec = decayS(p.dec);
    v.vca.gain.setValueAtTime(0, t);
    v.vca.gain.linearRampToValueAtTime(1, t + atk);
    v.vca.gain.setTargetAtTime(p.sus, t + atk, dec / 3);

    const fc = hz(p.cutoff);
    const peak = Math.min(18000, fc * Math.pow(2, p.envAmt * 5));
    v.filter.frequency.setValueAtTime(fc, t);
    v.filter.frequency.linearRampToValueAtTime(peak, t + atk);
    v.filter.frequency.setTargetAtTime(fc, t + atk, dec / 3);
    v.fc = fc;

    this.wireLfo(v);
    this.voices.set(m, v);
  }

  noteOff(m: number) {
    const v = this.voices.get(m);
    if (!v || !this.ac) return;
    this.voices.delete(m);
    this.kill(v, releaseS(this.patch.p.rel));
  }

  dispose() {
    this.voices.clear();
    const ac = this.ac;
    this.ac = null;
    this.n = null;
    if (ac) void ac.close().catch(() => {});
  }

  // ---- internals ----

  private ensure(): AudioContext | null {
    if (this.ac) return this.ac;
    const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
    const AC = w.AudioContext || w.webkitAudioContext;
    if (!AC) return null;
    const ac = new AC();
    const master = ac.createGain();
    const comp = ac.createDynamicsCompressor();
    const bus = ac.createGain();
    const shaper = ac.createWaveShaper();
    shaper.oversample = '2x';
    const delay = ac.createDelay(1);
    delay.delayTime.value = 0.3;
    const fb = ac.createGain();
    fb.gain.value = 0.38;
    const delayWet = ac.createGain();
    const verb = ac.createConvolver();
    verb.buffer = impulse(ac, 2.4);
    const verbWet = ac.createGain();

    bus.connect(shaper);
    shaper.connect(master);
    shaper.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(delayWet);
    delayWet.connect(master);
    shaper.connect(verb);
    verb.connect(verbWet);
    verbWet.connect(master);
    master.connect(comp);
    comp.connect(ac.destination);

    const lfo = ac.createOscillator();
    const lfoAmt = ac.createGain();
    lfo.connect(lfoAmt);
    lfo.start();

    this.ac = ac;
    this.n = { master, bus, shaper, delayWet, verbWet, lfo, lfoAmt };
    this.drive = -1;
    this.apply();
    return ac;
  }

  private apply() {
    const ac = this.ac;
    const n = this.n;
    if (!ac || !n) return;
    const s = this.patch;
    const p = s.p;
    const t = ac.currentTime;
    n.master.gain.setTargetAtTime(p.master * 0.6, t, 0.02);
    const drv = s.driveOn ? p.drive : 0;
    if (this.drive !== drv) {
      n.shaper.curve = driveCurve(drv);
      this.drive = drv;
    }
    n.delayWet.gain.setTargetAtTime(s.delayOn ? p.delay * 0.6 : 0, t, 0.03);
    n.verbWet.gain.setTargetAtTime(s.reverbOn ? p.reverb : 0, t, 0.03);
    n.lfo.type = s.lfoShape;
    n.lfo.frequency.setTargetAtTime(lfoHz(p.lfoRate), t, 0.02);
    n.lfoAmt.gain.setTargetAtTime(p.lfoDepth * (s.lfoTarget === 'cutoff' ? 2400 : 60), t, 0.02);
    this.voices.forEach((v) => this.updateVoice(v));
  }

  private updateVoice(v: Voice) {
    const ac = this.ac!;
    const s = this.patch;
    const p = s.p;
    const t = ac.currentTime;
    v.filter.type = s.fType;
    v.filter.Q.setTargetAtTime(q(p.reso), t, 0.02);
    const fc = hz(p.cutoff);
    if (v.fc !== fc) {
      const fp = v.filter.frequency;
      if (fp.cancelAndHoldAtTime) fp.cancelAndHoldAtTime(t);
      else fp.cancelScheduledValues(t);
      fp.setTargetAtTime(fc, t, 0.03);
      v.fc = fc;
    }
    for (const x of v.oscs) {
      x.o.type = s[`${x.k}Wave`];
      x.o.detune.setTargetAtTime(this.oscDetune(x.k), t, 0.02);
      x.g.gain.setTargetAtTime(this.oscGain(x.k), t, 0.02);
    }
    this.wireLfo(v);
  }

  private wireLfo(v: Voice) {
    const amt = this.n!.lfoAmt;
    const target = this.patch.lfoTarget;
    if (v.lfoTo === target) return;
    for (const param of v.lfoParams) {
      try {
        amt.disconnect(param);
      } catch {
        // Already disconnected.
      }
    }
    v.lfoParams = target === 'cutoff' ? [v.filter.detune] : v.oscs.map((x) => x.o.detune);
    for (const param of v.lfoParams) amt.connect(param);
    v.lfoTo = target;
  }

  private kill(v: Voice, rel: number) {
    const ac = this.ac;
    if (!ac) return;
    const t = ac.currentTime;
    const g = v.vca.gain;
    if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t);
    else {
      const cur = g.value;
      g.cancelScheduledValues(t);
      g.setValueAtTime(cur, t);
    }
    g.setTargetAtTime(0, t, Math.max(0.005, rel / 4));
    for (const x of v.oscs) {
      try {
        x.o.stop(t + rel + 0.3);
      } catch {
        // Already stopped.
      }
    }
    const lfoAmt = this.n?.lfoAmt;
    setTimeout(
      () => {
        try {
          v.vca.disconnect();
        } catch {
          // Context already closed.
        }
        for (const param of v.lfoParams) {
          try {
            lfoAmt?.disconnect(param);
          } catch {
            // Already disconnected.
          }
        }
      },
      (rel + 0.4) * 1000,
    );
  }

  private oscDetune(k: 'a' | 'b') {
    const p = this.patch.p;
    return semi(p[`${k}Pitch`]) * 100 + cents(p[`${k}Fine`]);
  }

  private oscGain(k: 'a' | 'b') {
    const s = this.patch;
    return s[`${k}On`] ? s.p[`${k}Level`] * 0.3 : 0;
  }
}

/** Decaying noise, used as a small reverb impulse. */
export function impulse(ac: BaseAudioContext, secs: number): AudioBuffer {
  const len = Math.floor(ac.sampleRate * secs);
  const buf = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  return buf;
}

function driveCurve(amount: number): Float32Array<ArrayBuffer> {
  const N = 1024;
  const c = new Float32Array(N);
  const k = amount * 40;
  for (let i = 0; i < N; i++) {
    const x = (i * 2) / N - 1;
    c[i] = k > 0 ? ((1 + k) * x) / (1 + k * Math.abs(x)) : x;
  }
  return c;
}
