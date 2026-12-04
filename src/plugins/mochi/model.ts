// mochi: presets, parameter curves and the drawings on its screens.
// All knob parameters are stored 0..1; the curves below map them to real units.
// Keep these curves in step with plugins/mochi in the plugin repo so presets carry over.

export type Wave = 'sine' | 'triangle' | 'sawtooth' | 'square';
export type FilterType = 'lowpass' | 'bandpass' | 'highpass';
export type LfoTarget = 'cutoff' | 'pitch';

export type ParamId =
  | 'master'
  | 'aPitch' | 'aFine' | 'aLevel'
  | 'bPitch' | 'bFine' | 'bLevel'
  | 'cutoff' | 'reso' | 'envAmt'
  | 'atk' | 'dec' | 'sus' | 'rel'
  | 'lfoRate' | 'lfoDepth'
  | 'drive' | 'delay' | 'reverb';

export type Params = Record<ParamId, number>;

export interface Patch {
  aWave: Wave;
  bWave: Wave;
  aOn: boolean;
  bOn: boolean;
  fType: FilterType;
  lfoShape: Wave;
  lfoTarget: LfoTarget;
  driveOn: boolean;
  delayOn: boolean;
  reverbOn: boolean;
  p: Params;
}

export interface Preset {
  name: string;
  tag: string;
  patch: Patch;
}

export const PRESETS: readonly Preset[] = [
  { name: 'Cloud Pad', tag: 'Pad', patch: { aWave: 'sawtooth', bWave: 'triangle', aOn: true, bOn: true, fType: 'lowpass', lfoShape: 'sine', lfoTarget: 'cutoff', driveOn: false, delayOn: true, reverbOn: true,
    p: { master: 0.7, aPitch: 0.5, aFine: 0.58, aLevel: 0.7, bPitch: 0.5, bFine: 0.42, bLevel: 0.6, cutoff: 0.55, reso: 0.25, envAmt: 0.2, atk: 0.7, dec: 0.6, sus: 0.8, rel: 0.75, lfoRate: 0.3, lfoDepth: 0.3, drive: 0.2, delay: 0.3, reverb: 0.55 } } },
  { name: 'Bubble Bass', tag: 'Bass', patch: { aWave: 'square', bWave: 'sine', aOn: true, bOn: true, fType: 'lowpass', lfoShape: 'sine', lfoTarget: 'cutoff', driveOn: true, delayOn: false, reverbOn: false,
    p: { master: 0.75, aPitch: 0.5, aFine: 0.5, aLevel: 0.8, bPitch: 0, bFine: 0.5, bLevel: 0.7, cutoff: 0.35, reso: 0.55, envAmt: 0.6, atk: 0.02, dec: 0.35, sus: 0.4, rel: 0.2, lfoRate: 0.45, lfoDepth: 0, drive: 0.45, delay: 0.2, reverb: 0.2 } } },
  { name: 'Sugar Pluck', tag: 'Pluck', patch: { aWave: 'triangle', bWave: 'sawtooth', aOn: true, bOn: true, fType: 'lowpass', lfoShape: 'sine', lfoTarget: 'pitch', driveOn: false, delayOn: true, reverbOn: true,
    p: { master: 0.7, aPitch: 0.5, aFine: 0.5, aLevel: 0.8, bPitch: 1, bFine: 0.54, bLevel: 0.35, cutoff: 0.4, reso: 0.35, envAmt: 0.75, atk: 0, dec: 0.3, sus: 0, rel: 0.35, lfoRate: 0.5, lfoDepth: 0.1, drive: 0.2, delay: 0.4, reverb: 0.4 } } },
  { name: 'Moon Lead', tag: 'Lead', patch: { aWave: 'sawtooth', bWave: 'square', aOn: true, bOn: true, fType: 'lowpass', lfoShape: 'triangle', lfoTarget: 'pitch', driveOn: true, delayOn: true, reverbOn: false,
    p: { master: 0.65, aPitch: 0.5, aFine: 0.5, aLevel: 0.75, bPitch: 0.7917, bFine: 0.52, bLevel: 0.5, cutoff: 0.62, reso: 0.45, envAmt: 0.35, atk: 0.1, dec: 0.45, sus: 0.7, rel: 0.4, lfoRate: 0.6, lfoDepth: 0.35, drive: 0.35, delay: 0.35, reverb: 0.3 } } },
  { name: 'Glass Bells', tag: 'Keys', patch: { aWave: 'sine', bWave: 'triangle', aOn: true, bOn: true, fType: 'lowpass', lfoShape: 'sine', lfoTarget: 'pitch', driveOn: false, delayOn: true, reverbOn: true,
    p: { master: 0.7, aPitch: 0.5, aFine: 0.5, aLevel: 0.75, bPitch: 1, bFine: 0.53, bLevel: 0.45, cutoff: 0.7, reso: 0.2, envAmt: 0.3, atk: 0, dec: 0.55, sus: 0.15, rel: 0.6, lfoRate: 0.55, lfoDepth: 0.12, drive: 0.1, delay: 0.35, reverb: 0.5 } } },
  { name: 'Wobble Sub', tag: 'Bass', patch: { aWave: 'sawtooth', bWave: 'sine', aOn: true, bOn: true, fType: 'lowpass', lfoShape: 'triangle', lfoTarget: 'cutoff', driveOn: true, delayOn: false, reverbOn: false,
    p: { master: 0.7, aPitch: 0.5, aFine: 0.5, aLevel: 0.7, bPitch: 0, bFine: 0.5, bLevel: 0.8, cutoff: 0.3, reso: 0.6, envAmt: 0.2, atk: 0.02, dec: 0.4, sus: 0.8, rel: 0.15, lfoRate: 0.5, lfoDepth: 0.7, drive: 0.5, delay: 0.2, reverb: 0.2 } } },
  { name: 'Dream Choir', tag: 'Pad', patch: { aWave: 'triangle', bWave: 'sawtooth', aOn: true, bOn: true, fType: 'lowpass', lfoShape: 'sine', lfoTarget: 'pitch', driveOn: false, delayOn: true, reverbOn: true,
    p: { master: 0.65, aPitch: 0.5, aFine: 0.44, aLevel: 0.7, bPitch: 0.7917, bFine: 0.56, bLevel: 0.45, cutoff: 0.5, reso: 0.3, envAmt: 0.15, atk: 0.8, dec: 0.7, sus: 0.85, rel: 0.85, lfoRate: 0.25, lfoDepth: 0.25, drive: 0.1, delay: 0.25, reverb: 0.7 } } },
  { name: 'Pixel Arp', tag: 'Pluck', patch: { aWave: 'square', bWave: 'square', aOn: true, bOn: true, fType: 'lowpass', lfoShape: 'square', lfoTarget: 'cutoff', driveOn: true, delayOn: true, reverbOn: false,
    p: { master: 0.65, aPitch: 0.5, aFine: 0.5, aLevel: 0.7, bPitch: 1, bFine: 0.5, bLevel: 0.4, cutoff: 0.55, reso: 0.4, envAmt: 0.5, atk: 0, dec: 0.2, sus: 0.1, rel: 0.15, lfoRate: 0.7, lfoDepth: 0, drive: 0.25, delay: 0.45, reverb: 0.2 } } },
];

export function clonePatch(p: Patch): Patch {
  return { ...p, p: { ...p.p } };
}

export const WAVES: ReadonlyArray<{ t: Wave; label: string }> = [
  { t: 'sine', label: 'Sine' },
  { t: 'triangle', label: 'Triangle' },
  { t: 'sawtooth', label: 'Saw' },
  { t: 'square', label: 'Square' },
];

// ---- parameter curves ----

export const semi = (v: number) => Math.round((v - 0.5) * 24);
export const cents = (v: number) => Math.round((v - 0.5) * 100);
export const hz = (v: number) => 40 * Math.pow(450, v);
export const q = (v: number) => 0.5 + v * v * 17.5;
export const time = (v: number, a: number, b: number) => a * Math.pow(b / a, v);
export const lfoHz = (v: number) => 0.1 * Math.pow(200, v);
export const attackS = (v: number) => time(v, 0.002, 2);
export const decayS = (v: number) => time(v, 0.005, 2);
export const releaseS = (v: number) => time(v, 0.005, 3);

export const fmtHz = (f: number) => (f >= 1000 ? (f / 1000).toFixed(1) + ' kHz' : Math.round(f) + ' Hz');
const fmtT = (t: number) => (t < 1 ? Math.round(t * 1000) + ' ms' : t.toFixed(2) + ' s');
const signed = (n: number) => (n > 0 ? '+' : '') + n;

export function fmt(id: ParamId, v: number): string {
  switch (id) {
    case 'aPitch':
    case 'bPitch':
      return signed(semi(v)) + ' st';
    case 'aFine':
    case 'bFine':
      return signed(cents(v)) + ' ct';
    case 'cutoff':
      return fmtHz(hz(v));
    case 'reso':
      return 'Q ' + q(v).toFixed(1);
    case 'atk':
      return fmtT(attackS(v));
    case 'dec':
      return fmtT(decayS(v));
    case 'rel':
      return fmtT(releaseS(v));
    case 'lfoRate':
      return lfoHz(v).toFixed(v < 0.4 ? 2 : 1) + ' Hz';
    default:
      return Math.round(v * 100) + '%';
  }
}

// ---- drawings (SVG paths) ----

/** A waveform with a slight hand-drawn wobble. */
export function wavePath(type: Wave, cycles: number, amp01: number, W: number, H: number): string {
  const amp = (H / 2 - 5) * amp01;
  const N = 180;
  let d = '';
  for (let i = 0; i <= N; i++) {
    const x = i / N;
    const ph = (x * cycles) % 1;
    let y: number;
    if (type === 'sine') y = Math.sin(ph * 2 * Math.PI);
    else if (type === 'triangle') y = ph < 0.25 ? ph * 4 : ph < 0.75 ? 2 - ph * 4 : ph * 4 - 4;
    else if (type === 'sawtooth') y = 1 - ph * 2;
    else y = ph < 0.5 ? 1 : -1;
    const wobble = Math.sin(i * 2.3) * 0.7 + Math.sin(i * 0.7) * 0.5;
    d += (i ? 'L' : 'M') + (x * W).toFixed(1) + ' ' + (H / 2 - y * amp + wobble).toFixed(1) + ' ';
  }
  return d;
}

export function envPaths(p: Params, W: number, H: number) {
  const pad = 5;
  const a = 6 + p.atk * 60;
  const d = 6 + p.dec * 60;
  const hold = 40;
  const r = 6 + p.rel * 60;
  const k = (W - pad * 2) / (a + d + hold + r);
  const x0 = pad;
  const x1 = x0 + a * k;
  const x2 = x1 + d * k;
  const x3 = x2 + hold * k;
  const x4 = x3 + r * k;
  const bot = H - pad;
  const top = pad + 2;
  const sy = top + (1 - p.sus) * (bot - top);
  const f = (v: number) => v.toFixed(1);
  const line =
    `M${f(x0)} ${f(bot)} L${f(x1)} ${f(top)} Q${f(x1 + (x2 - x1) * 0.25)} ${f(sy)} ${f(x2)} ${f(sy)} ` +
    `L${f(x3)} ${f(sy)} Q${f(x3 + (x4 - x3) * 0.25)} ${f(bot)} ${f(x4)} ${f(bot)}`;
  return { line, fill: line + ' Z' };
}

/** Magnitude response of the filter, drawn on a log frequency axis. */
export function filterPaths(fType: FilterType, p: Params, W: number, H: number) {
  const fc = hz(p.cutoff);
  const Q = q(p.reso);
  const N = 140;
  const k = (H * 0.86) / 60;
  let d = '';
  for (let i = 0; i <= N; i++) {
    const x = i / N;
    const r = (40 * Math.pow(450, x)) / fc;
    const den = Math.sqrt(Math.pow(1 - r * r, 2) + Math.pow(r / Q, 2));
    const m = fType === 'lowpass' ? 1 / den : fType === 'highpass' ? (r * r) / den : r / Q / den;
    const db = Math.max(-36, Math.min(24, 20 * Math.log10(Math.max(m, 1e-5))));
    d += (i ? 'L' : 'M') + (x * W).toFixed(1) + ' ' + (H * 0.07 + (24 - db) * k).toFixed(1) + ' ';
  }
  return { line: d, fill: d + `L${W} ${H} L0 ${H} Z` };
}
