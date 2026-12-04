// daifuku: music theory and generation. Everything here is a pure function of the Music state,
// so the UI, the sequencer and the MIDI export all hear and see the same notes.

export type Scale = 'major' | 'minor' | 'dorian' | 'mixo';
export type Color = 'triad' | 'seventh' | 'ninth' | 'eleventh' | 'sus';
export type Voicing = 'smooth' | 'fixed';
export type Pattern = 'block' | 'strum' | 'pulse' | 'offbeat' | 'stab' | 'tresillo' | 'arp' | 'arpud';
export type BassPattern = 'root' | 'offbeat' | 'octave' | 'rolling';
export type Contour = 'rise' | 'fall' | 'wave' | 'free';
export type Sub = null | 'borrow' | 'dom' | 'tri';
export type Rate = 0.5 | 1 | 2;
export type ParamId = 'tempo' | 'swing' | 'gate' | 'accent' | 'density' | 'range' | 'sustain';

/** One chord: scale degree 0..6, optional swap, inversion (-1 = automatic) and octave shift. */
export interface Spec {
  d: number;
  sub: Sub;
  inv: number;
  oct: number;
}

/** A bar holds one chord, or two when split in half. */
export interface Bar {
  a: Spec;
  b: Spec | null;
}

export interface Music {
  key: number;
  scale: Scale;
  color: Color;
  voicing: Voicing;
  bars: 4 | 8;
  prog: Bar[];
  pattern: Pattern;
  rate: Rate;
  bassPat: BassPattern;
  repeat: 0 | 1 | 2;
  melOn: boolean;
  follow: boolean;
  contour: Contour;
  mseed: number;
  gOct: number;
  /** Melody note index -> scale steps nudged up (+) or down (-). */
  edits: Record<number, number>;
  p: Record<ParamId, number>;
}

export type Part = 'chord' | 'bass' | 'melody';

/** A note event. step = 16th note; off = offset in 16ths (swing, strum); dur in 16ths. */
export interface NoteEvent {
  step: number;
  off: number;
  dur: number;
  note: number;
  vel: number;
  part: Part;
}

export interface Half {
  start: number;
  len: number;
  name: string;
  roman: string;
  pcs: number[];
}

export interface MelodyNote {
  t: number;
  note: number;
  dur: number;
  idx: number;
  vel: number;
}

export interface Sequence {
  total: number;
  events: NoteEvent[];
  byStep: NoteEvent[][];
  halves: Half[];
  mel: MelodyNote[];
}

export interface Chord {
  name: string;
  suffix: string;
  roman: string;
  pcs: number[];
}

export const NOTES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export const SCALES: Record<Scale, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  mixo: [0, 2, 4, 5, 7, 9, 10],
};
/** Degrees that commonly follow each degree. */
export const NEXT = [[3, 4, 5, 1], [4, 6, 3], [5, 3, 1], [4, 0, 1, 5], [0, 5, 3], [3, 1, 4, 2], [0, 2, 5]];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

const mod12 = (n: number) => ((n % 12) + 12) % 12;

export const spec = (d: number): Spec => ({ d, sub: null, inv: -1, oct: 0 });

export function deg(s: Music, i: number, sc: Scale = s.scale): number {
  const a = SCALES[sc];
  return a[((i % 7) + 7) % 7]! + 12 * Math.floor(i / 7);
}

export function chordInfo(s: Music, d: number, sc?: Scale): Chord {
  const at = (i: number) => deg(s, i, sc);
  const r = at(d);
  const i3 = at(d + 2) - r;
  const i5 = at(d + 4) - r;
  const i7 = at(d + 6) - r;
  const i4 = at(d + 3) - r;
  const i9 = at(d + 8) - r - 12;
  const i11 = at(d + 10) - r - 12;
  const q = i3 === 3 ? (i5 === 6 ? 'dim' : 'm') : i5 === 8 ? 'aug' : '';
  const s7 = q === '' ? (i7 === 11 ? 'maj7' : '7') : q === 'm' ? (i7 === 10 ? 'm7' : 'mM7') : q === 'dim' ? (i7 === 10 ? 'm7♭5' : '°7') : '+7';
  let suffix = q;
  let idx = [d, d + 2, d + 4];
  if (s.color === 'seventh') {
    suffix = s7;
    idx = [d, d + 2, d + 4, d + 6];
  } else if (s.color === 'ninth') {
    suffix = i9 === 2 ? s7.replace('7', '9') : s7 + '(♭9)';
    idx = [d, d + 2, d + 4, d + 6, d + 8];
  } else if (s.color === 'eleventh') {
    suffix = s7 === 'm7' ? 'm11' : s7 === '7' ? '11' : s7 === 'maj7' ? (i11 === 6 ? 'maj7♯11' : 'maj11') : s7 + (i11 === 6 ? '(♯11)' : '(11)');
    idx = [d, d + 2, d + 6, d + 8, d + 10];
  } else if (s.color === 'sus') {
    suffix = i4 === 5 ? 'sus4' : 'sus♯4';
    idx = [d, d + 3, d + 4];
  }
  const R = ROMAN[d]!;
  const roman = (q === 'm' || q === 'dim' ? R.toLowerCase() : R) + (q === 'dim' ? '°' : q === 'aug' ? '+' : '');
  return { name: NOTES[mod12(s.key + r)] + suffix, suffix, roman, pcs: idx.map(at) };
}

/** A bar's chord after any swap: borrowed (parallel major/minor), dominant 7th on the same root, or tritone sub. */
export function chordOf(s: Music, sp: Spec): Chord {
  if (sp.sub === 'borrow') {
    const c = chordInfo(s, sp.d, s.scale === 'major' || s.scale === 'mixo' ? 'minor' : 'major');
    return { ...c, roman: c.roman + '*' };
  }
  if (sp.sub === 'dom' || sp.sub === 'tri') {
    const R = ROMAN[sp.d]!;
    const ext = s.color === 'ninth' || s.color === 'eleventh';
    const base = deg(s, sp.d) + (sp.sub === 'tri' ? 6 : 0);
    const suffix = ext ? '9' : '7';
    return {
      name: NOTES[mod12(s.key + base)] + suffix,
      suffix,
      roman: sp.sub === 'tri' ? R + ' tt*' : R + '7*',
      pcs: [0, 4, 7, 10].concat(ext ? [14] : []).map((x) => base + x),
    };
  }
  return chordInfo(s, sp.d);
}

/** Pick the inversion closest to the previous chord (smooth voice leading). */
function voice(s: Music, pcs: number[], center: number): { notes: number[]; c: number } {
  const base = 48 + s.key;
  let best: { notes: number[]; cost: number; c: number } | null = null;
  for (let inv = 0; inv < pcs.length; inv++) {
    const notes = pcs.map((x, i) => base + x + (i < inv ? 12 : 0)).sort((a, b) => a - b);
    for (const sh of [-12, 0, 12]) {
      const n = notes.map((x) => x + sh);
      if (n[0]! < 50 || n[n.length - 1]! > 79) continue;
      const c = n.reduce((a, b) => a + b, 0) / n.length;
      const cost = Math.abs(c - center);
      if (!best || cost < best.cost) best = { notes: n, cost, c };
    }
  }
  return best || { notes: pcs.map((x) => base + x), c: base + 6 };
}

/** Final notes for one chord: explicit inversion, else "same shape", else smooth; then octave shifts. */
export function notesFor(s: Music, sp: Spec, center: number, shape: number[] | null) {
  const c = chordOf(s, sp);
  const rootPc = mod12(s.key + c.pcs[0]!);
  let notes: number[];
  if (sp.inv >= 0) {
    const k = Math.min(sp.inv, c.pcs.length - 1);
    const sorted = c.pcs.slice().sort((a, b) => a - b);
    notes = sorted.map((x, i) => 48 + s.key + x + (i < k ? 12 : 0)).sort((a, b) => a - b);
    const avg = () => notes.reduce((a, b) => a + b, 0) / notes.length;
    while (avg() > 67) notes = notes.map((x) => x - 12);
    while (avg() < 55) notes = notes.map((x) => x + 12);
  } else if (s.voicing === 'fixed' && shape) {
    notes = shape.map((x) => 48 + rootPc + x);
  } else {
    notes = voice(s, c.pcs, center).notes;
  }
  const mid = notes.reduce((a, b) => a + b, 0) / notes.length;
  const sh = 12 * ((sp.oct || 0) + (s.gOct || 0));
  return { c, rootPc, center: mid, notes: notes.map((x) => Math.max(24, Math.min(108, x + sh))) };
}

/** The shape of the first chord, reused on every root in "same shape" voicing. */
export function firstShape(s: Music) {
  const f0 = chordOf(s, s.prog[0]!.a);
  return { f0, shape: f0.pcs.map((x) => x - f0.pcs[0]!) };
}

/** Small seeded random generator (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HITS: Partial<Record<Pattern, number[][]>> = {
  block: [[0, 16]],
  pulse: [[0, 4], [4, 4], [8, 4], [12, 4]],
  offbeat: [[2, 2], [6, 2], [10, 2], [14, 2]],
  stab: [[0, 2], [3, 2], [6, 2], [10, 2], [12, 2]],
  tresillo: [[0, 2], [3, 2], [6, 2], [8, 2], [11, 2], [14, 2]],
  strum: [[0, 10], [10, 6]],
};

/** Chords + rhythm + bass + melody as one event list (steps are 16th notes). */
export function build(s: Music): Sequence {
  const p = s.p;
  const total = s.bars * 16;
  const g = 0.3 + 0.7 * p.gate;
  const sw = p.swing * 0.66;
  const hum = rng(s.mseed * 31 + 99);
  const velAt = (base: number, st: number) => {
    const si = Math.floor(st);
    const k = si !== st ? 0.45 : si % 4 === 0 ? 1 : si % 4 === 2 ? 0.75 : 0.45;
    return Math.max(0.2, Math.min(1, base * (1 - p.accent * 0.5 + p.accent * 0.5 * k + (hum() - 0.5) * 0.3 * p.accent)));
  };
  const hitsFor = (P: Pattern, b: number) => {
    const h = HITS[P] || HITS.block!;
    if (s.rate === 2) return h.map((x) => [x[0]! / 2, x[1]! / 2]).concat(h.map((x) => [x[0]! / 2 + 8, x[1]! / 2]));
    if (s.rate === 0.5) return h.map((x) => [x[0]! * 2 - 16 * (b % 2), x[1]! * 2]).filter((x) => x[0]! >= 0 && x[0]! < 16);
    return h;
  };

  const { f0, shape } = firstShape(s);
  const events: NoteEvent[] = [];
  const halves: Half[] = [];
  let center = 62;

  for (let b = 0; b < s.bars; b++) {
    const bar = s.prog[b]!;
    const parts: Array<[Spec, number, number]> = bar.b ? [[bar.a, 0, 8], [bar.b, 8, 8]] : [[bar.a, 0, 16]];
    const vs = parts.map(([sp, st, len]) => {
      const v = notesFor(s, sp, center, shape);
      center = v.center;
      const name = s.voicing === 'fixed' && !sp.sub && sp.inv < 0 ? NOTES[v.rootPc] + f0.suffix : v.c.name;
      halves.push({ start: b * 16 + st, len, name, roman: v.c.roman, pcs: v.notes.map((n) => n % 12) });
      return { st, len, notes: v.notes, bass: 36 + v.rootPc };
    });
    const at = (st: number) => (vs.length > 1 && st >= 8 ? vs[1]! : vs[0]!);
    const limit = (st: number, dur: number) => {
      const v = at(st);
      return Math.max(0.25, Math.min(dur, v.st + v.len - st));
    };
    const o = b * 16;
    const push = (st: number, dur: number, note: number, vel: number, part: Part, extra = 0) => {
      const si = Math.floor(st);
      const fr = st - si;
      events.push({ step: o + si, off: fr + extra + (fr === 0 && si % 4 === 2 ? sw : 0), dur, note, vel, part });
    };

    const P = s.pattern;
    if (P === 'arp' || P === 'arpud') {
      const stepLen = s.rate === 2 ? 1 : s.rate === 0.5 ? 4 : 2;
      for (let st = 0; st < 16; st += stepLen) {
        const v = at(st);
        const up = v.notes.concat(v.notes.map((n) => n + 12));
        const seq = P === 'arp' ? up : up.concat(up.slice(1, -1).reverse());
        push(st, limit(st, stepLen * g), seq[Math.floor((st - v.st) / stepLen) % seq.length]!, velAt(0.75, st), 'chord');
      }
    } else {
      for (const [st, len] of hitsFor(P, b) as Array<[number, number]>) {
        const v = at(st);
        const vv = velAt(0.85, st);
        const d = limit(st, len * g);
        v.notes.forEach((n, i) => push(st, d, n, vv, 'chord', P === 'strum' ? i * 0.12 : 0));
      }
    }

    const BP = s.bassPat;
    if (BP === 'offbeat') [2, 6, 10, 14].forEach((st) => push(st, limit(st, 1.6), at(st).bass, velAt(0.9, st), 'bass'));
    else if (BP === 'octave') [2, 6, 10, 14].forEach((st, i) => push(st, limit(st, 1.6), at(st).bass + (i % 2 ? 12 : 0), velAt(0.9, st), 'bass'));
    else if (BP === 'rolling') {
      for (let st = 0; st < 16; st++) if (st % 4 !== 0) push(st, 0.85, at(st).bass + (st % 4 === 3 ? 12 : 0), velAt(0.85, st), 'bass');
    } else {
      let bh = P === 'pulse' || P === 'offbeat' || P === 'tresillo' ? [0, 8] : [0];
      if (vs.length > 1) bh = [0, 8];
      bh.forEach((st) => push(st, limit(st, (bh.length > 1 ? 8 : 16) * g), at(st).bass, velAt(0.9, st), 'bass'));
    }
  }

  const mel = s.melOn ? melody(s, halves, total) : [];
  for (const m of mel) {
    m.vel = velAt(0.9, m.t);
    events.push({ step: m.t, off: m.t % 4 === 2 ? sw : 0, dur: m.dur, note: m.note, vel: m.vel, part: 'melody' });
  }
  const byStep: NoteEvent[][] = [];
  for (const e of events) (byStep[e.step] ||= []).push(e);
  return { total, events, byStep, halves, mel };
}

function melody(s: Music, halves: Half[], total: number): MelodyNote[] {
  const p = s.p;
  const rnd = rng(s.mseed * 7919 + s.key * 31 + 7);
  const sc = SCALES[s.scale];
  const lo = 64;
  const hi = Math.min(100, lo + Math.round(12 * (1 + 2 * p.range)));
  const pool: number[] = [];
  for (let m = lo; m <= hi; m++) if (sc.includes(mod12(m - s.key))) pool.push(m);
  const len = s.repeat ? Math.min(total, s.repeat * 16) : total;
  const near = (cand: number[], target: number, prev: number) => {
    let best = cand[0]!;
    let bd = 1e9;
    for (const m of cand) {
      const d = Math.abs(m - target) + Math.abs(m - prev) * 0.15;
      if (d < bd) {
        bd = d;
        best = m;
      }
    }
    return best;
  };
  const tones = (t: number) => {
    if (!s.follow || t % 4 !== 0) return pool;
    const ch = halves.find((h) => t >= h.start && t < h.start + h.len);
    if (!ch) return pool;
    const ct = pool.filter((m) => ch.pcs.includes(m % 12));
    return ct.length ? ct : pool;
  };
  const note = (t: number, n: number): MelodyNote => ({ t, note: n, dur: 1, idx: 0, vel: 0.8 });

  let out: MelodyNote[] = [];
  let prev = Math.round((lo + hi) / 2);
  for (let t = 0; t < len; t++) {
    const w = t % 16 === 0 ? 1.4 : t % 4 === 0 ? 1 : t % 2 === 0 ? 0.6 : 0.3;
    if (rnd() > p.density * w) continue;
    const x = t / len;
    const mid = (lo + hi) / 2;
    const span = (hi - lo) / 2;
    let target: number;
    if (s.contour === 'rise') target = lo + x * (hi - lo);
    else if (s.contour === 'fall') target = hi - x * (hi - lo);
    else if (s.contour === 'wave') target = mid + Math.sin(x * Math.PI * 2 * Math.max(1, len / 64)) * span * 0.8;
    else target = Math.max(lo, Math.min(hi, prev + (rnd() - 0.5) * 10));
    target += (rnd() - 0.5) * 5;
    const best = near(tones(t), target, prev);
    out.push(note(t, best));
    prev = best;
  }
  if (len < total) {
    const motif = out;
    out = [];
    for (let r = 0; r * len < total; r++) {
      for (const m of motif) {
        const t = m.t + r * len;
        if (t < total) out.push(note(t, r && s.follow && t % 4 === 0 ? near(tones(t), m.note, m.note) : m.note));
      }
    }
  }
  const maxLen = 1 + Math.round(p.sustain * 7);
  out.forEach((n, i) => {
    const nx = i + 1 < out.length ? out[i + 1]!.t : total;
    n.dur = Math.max(1, Math.min(nx - n.t, maxLen));
    n.idx = i;
    const k = s.edits[i];
    if (k) {
      let j = pool.indexOf(n.note);
      if (j < 0) j = 0;
      n.note = pool[Math.max(0, Math.min(pool.length - 1, j + k))]!;
    }
  });
  return out;
}

export const bpm = (s: Music) => Math.round(60 + 120 * s.p.tempo);

export function fmt(id: ParamId, v: number): string {
  if (id === 'tempo') return Math.round(60 + 120 * v) + ' bpm';
  if (id === 'range') return (1 + 2 * v).toFixed(1) + ' oct';
  return Math.round(v * 100) + '%';
}
