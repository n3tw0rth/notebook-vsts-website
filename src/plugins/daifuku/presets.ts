import type { Bar, BassPattern, Color, Contour, Music, ParamId, Pattern, Rate, Scale, Spec, Sub, Voicing } from './theory';
import { spec } from './theory';

// Built-in presets and the visitor's own presets (kept in this browser's localStorage).

type ProgEntry = number | [number, number] | Bar;

export interface Preset {
  name: string;
  tag: string;
  user?: boolean;
  key: number;
  scale: Scale;
  color: Color;
  voicing?: Voicing;
  bars: 4 | 8;
  /** Always 8 entries: a scale degree, [first half, second half], or a full Bar. */
  prog: ProgEntry[];
  pattern: Pattern;
  rate?: Rate;
  bassPat?: BassPattern;
  repeat?: 0 | 1 | 2;
  contour: Contour;
  mseed: number;
  gOct?: number;
  melOn?: boolean;
  follow?: boolean;
  edits?: Record<number, number>;
  p: Partial<Record<ParamId, number>>;
}

export const BUILTINS: readonly Preset[] = [
  { name: 'Deep House', tag: 'House', key: 9, scale: 'minor', color: 'ninth', voicing: 'fixed', bars: 4, prog: [0, 3, 5, 4, 0, 3, 5, 6], pattern: 'stab', bassPat: 'offbeat', repeat: 2, contour: 'free', mseed: 71,
    p: { tempo: 0.517, swing: 0.2, gate: 0.35, accent: 0.6, density: 0.3, range: 0.3, sustain: 0.35 } },
  { name: 'Piano House', tag: 'House', key: 10, scale: 'major', color: 'seventh', voicing: 'smooth', bars: 4, prog: [0, 5, 3, [4, 6], 0, 5, 3, 4], pattern: 'tresillo', bassPat: 'octave', repeat: 1, contour: 'wave', mseed: 83,
    p: { tempo: 0.533, swing: 0.1, gate: 0.55, accent: 0.5, density: 0.45, range: 0.45, sustain: 0.4 } },
  { name: 'Organ Stab', tag: 'House', key: 7, scale: 'dorian', color: 'eleventh', voicing: 'fixed', bars: 4, prog: [0, 6, 3, 6, 0, 6, 3, 4], pattern: 'offbeat', bassPat: 'rolling', repeat: 1, contour: 'rise', mseed: 97,
    p: { tempo: 0.542, swing: 0.05, gate: 0.3, accent: 0.7, density: 0.38, range: 0.35, sustain: 0.3 } },
  { name: 'Sunday Lo-fi', tag: 'Lo-fi', key: 5, scale: 'major', color: 'seventh', bars: 4, prog: [1, 4, 0, 5, 1, 4, 0, 0], pattern: 'pulse', contour: 'wave', mseed: 11,
    p: { tempo: 0.18, swing: 0.55, gate: 0.75, density: 0.42, range: 0.35, sustain: 0.5 } },
  { name: 'Pop Anthem', tag: 'Pop', key: 0, scale: 'major', color: 'triad', bars: 4, prog: [0, 4, 5, 3, 0, 4, 5, 3], pattern: 'strum', contour: 'rise', mseed: 23,
    p: { tempo: 0.48, swing: 0, gate: 0.8, density: 0.55, range: 0.5, sustain: 0.45 } },
  { name: 'Night Drive', tag: 'Synthwave', key: 9, scale: 'minor', color: 'triad', bars: 8, prog: [0, 5, 2, 6, 0, 5, 3, 4], pattern: 'arpud', contour: 'wave', mseed: 37,
    p: { tempo: 0.33, swing: 0, gate: 0.6, density: 0.5, range: 0.55, sustain: 0.55 } },
  { name: 'Dreamy Dorian', tag: 'Ambient', key: 2, scale: 'dorian', color: 'seventh', bars: 4, prog: [0, 3, 0, 3, 0, 3, 6, 3], pattern: 'arp', contour: 'free', mseed: 41,
    p: { tempo: 0.25, swing: 0.2, gate: 0.85, density: 0.32, range: 0.6, sustain: 0.8 } },
  { name: 'Bright Mixo', tag: 'Indie', key: 7, scale: 'mixo', color: 'triad', bars: 4, prog: [0, 6, 3, 0, 0, 6, 3, 4], pattern: 'offbeat', contour: 'fall', mseed: 53,
    p: { tempo: 0.53, swing: 0.15, gate: 0.6, density: 0.6, range: 0.45, sustain: 0.35 } },
  { name: 'Rainy Piano', tag: 'Ballad', key: 4, scale: 'minor', color: 'seventh', bars: 8, prog: [0, 5, 2, 6, 3, 0, 4, 4], pattern: 'block', contour: 'fall', mseed: 61,
    p: { tempo: 0.1, swing: 0, gate: 0.95, density: 0.3, range: 0.4, sustain: 0.85 } },
];

function normProg(arr: ProgEntry[]): Bar[] {
  const one = (x: number | Spec): Spec =>
    typeof x === 'object' ? { d: x.d, sub: x.sub || null, inv: typeof x.inv === 'number' ? x.inv : -1, oct: x.oct || 0 } : spec(x);
  return arr.map((x) => {
    if (Array.isArray(x)) return { a: one(x[0]), b: one(x[1]) };
    if (typeof x === 'object') return { a: one(x.a), b: x.b ? one(x.b) : null };
    return { a: one(x), b: null };
  });
}

export function presetState(P: Preset): Music {
  return {
    key: P.key,
    scale: P.scale,
    color: P.color,
    voicing: P.voicing || 'smooth',
    bars: P.bars,
    prog: normProg(P.prog),
    pattern: P.pattern,
    rate: P.rate || 1,
    bassPat: P.bassPat || 'root',
    repeat: P.repeat || 0,
    melOn: P.melOn !== false,
    follow: P.follow !== false,
    contour: P.contour,
    mseed: P.mseed,
    gOct: P.gOct || 0,
    edits: { ...(P.edits || {}) },
    p: { tempo: 0.5, swing: 0, gate: 0.5, accent: 0.3, density: 0.5, range: 0.5, sustain: 0.5, ...P.p },
  };
}

// ---- saved presets ----

const STORAGE_KEY = 'daifuku.presets.v1';
const MAX_SAVED = 50;

/** Validate a saved preset from storage; returns null if it can't be used. */
export function cleanPreset(input: unknown): Preset | null {
  if (!input || typeof input !== 'object') return null;
  const o = input as Record<string, unknown>;
  const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
  const pick = <T>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
  const toSpec = (x: unknown): Spec | null => {
    if (!x || typeof x !== 'object') return null;
    const r = x as Record<string, unknown>;
    return {
      d: Math.round(num(r.d, 0, 6, 0)),
      sub: pick<Sub>(r.sub, [null, 'borrow', 'dom', 'tri'], null),
      inv: Math.round(num(r.inv, -1, 3, -1)),
      oct: Math.round(num(r.oct, -2, 2, 0)),
    };
  };
  if (!Array.isArray(o.prog) || o.prog.length !== 8) return null;
  const prog: Bar[] = o.prog.map((b: unknown) => {
    const r = (b && typeof b === 'object' ? b : {}) as Record<string, unknown>;
    return { a: toSpec(r.a) || spec(0), b: toSpec(r.b) };
  });
  const rawP = (o.p && typeof o.p === 'object' ? o.p : {}) as Record<string, unknown>;
  const p = {} as Record<ParamId, number>;
  for (const k of ['tempo', 'swing', 'gate', 'accent', 'density', 'range', 'sustain'] as const) p[k] = num(rawP[k], 0, 1, 0.5);
  const edits: Record<number, number> = {};
  if (o.edits && typeof o.edits === 'object') {
    for (const k of Object.keys(o.edits).slice(0, 256)) {
      const i = parseInt(k, 10);
      const v = (o.edits as Record<string, unknown>)[k];
      if (i >= 0 && i < 256 && typeof v === 'number' && Number.isFinite(v)) edits[i] = Math.max(-24, Math.min(24, Math.round(v)));
    }
  }
  return {
    name: String(o.name || 'My sketch').slice(0, 24),
    tag: 'Mine',
    user: true,
    key: Math.round(num(o.key, 0, 11, 0)),
    scale: pick<Scale>(o.scale, ['major', 'minor', 'dorian', 'mixo'], 'major'),
    color: pick<Color>(o.color, ['triad', 'seventh', 'ninth', 'eleventh', 'sus'], 'triad'),
    voicing: pick<Voicing>(o.voicing, ['smooth', 'fixed'], 'smooth'),
    bars: pick<4 | 8>(o.bars, [4, 8], 4),
    prog,
    pattern: pick<Pattern>(o.pattern, ['block', 'strum', 'pulse', 'offbeat', 'stab', 'tresillo', 'arp', 'arpud'], 'block'),
    rate: pick<Rate>(o.rate, [0.5, 1, 2], 1),
    bassPat: pick<BassPattern>(o.bassPat, ['root', 'offbeat', 'octave', 'rolling'], 'root'),
    repeat: pick<0 | 1 | 2>(o.repeat, [0, 1, 2], 0),
    contour: pick<Contour>(o.contour, ['rise', 'fall', 'wave', 'free'], 'wave'),
    mseed: Math.round(num(o.mseed, 0, 1e7, 1)),
    gOct: Math.round(num(o.gOct, -2, 2, 0)),
    melOn: o.melOn !== false,
    follow: o.follow !== false,
    edits,
    p,
  };
}

export function loadSaved(): Preset[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const arr: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.slice(0, MAX_SAVED).map(cleanPreset).filter((x): x is Preset => !!x) : [];
  } catch {
    return [];
  }
}

/** Returns false when storage is blocked (the presets then last for this visit only). */
export function storeSaved(list: Preset[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_SAVED)));
    return true;
  } catch {
    return false;
  }
}

export function snapshot(name: string, m: Music): Preset | null {
  return cleanPreset({ name, ...m });
}
