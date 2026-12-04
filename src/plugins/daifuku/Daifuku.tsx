import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import '../plugin.css';
import { CHEVRON_L, CHEVRON_R, Chip, Dice, Icon, MINUS, MOON, PLUS, SUN, Tape, TickBox, WaveIcon, clamp01 } from '../shared/bits';
import { Knob, SideKnob } from '../shared/Knob';
import { usePluginTheme } from '../shared/theme';
import { downloadFile, midiFile } from './midi';
import { DaifukuPlayer } from './player';
import { BUILTINS, type Preset, loadSaved, presetState, snapshot, storeSaved } from './presets';
import {
  type Bar,
  type Music,
  NEXT,
  NOTES,
  type ParamId,
  type Spec,
  type Sub,
  bpm,
  build,
  chordOf,
  firstShape,
  fmt,
  notesFor,
  spec,
} from './theory';

// daifuku, the chord & melody writer: the plugin UI from the design canvas, playable in the browser.

export const DAIFUKU_SIZE = { width: 1200, height: 820 };

const BODY = 'M6 25 C 4 13, 13 5, 23 5 C 34 5, 40 13, 39 24 C 38 34, 30 39, 21 39 C 12 39, 7 33, 6 25 Z';
const SCALE_NAMES = { major: 'major', minor: 'minor', dorian: 'dorian', mixo: 'mixolydian' } as const;
const INVERSIONS: Record<string, string> = { '-1': 'auto', '0': 'root', '1': '1st', '2': '2nd', '3': '3rd' };

type Opt<T> = { v: T; label: string; aria?: string; d?: string };
const SCALE_OPTS: Opt<Music['scale']>[] = [
  { v: 'major', label: 'major' },
  { v: 'minor', label: 'minor' },
  { v: 'dorian', label: 'dorian' },
  { v: 'mixo', label: 'mixo', aria: 'mixolydian' },
];
const COLOR_OPTS: Opt<Music['color']>[] = [
  { v: 'triad', label: 'triad', aria: 'Triads' },
  { v: 'seventh', label: '7th', aria: 'Seventh chords' },
  { v: 'ninth', label: '9th', aria: 'Ninth chords' },
  { v: 'eleventh', label: '11th', aria: 'Eleventh chords' },
  { v: 'sus', label: 'sus', aria: 'Suspended chords' },
];
const BARS_OPTS: Opt<Music['bars']>[] = [
  { v: 4, label: '4 bars' },
  { v: 8, label: '8 bars' },
];
const VOICING_OPTS: Opt<Music['voicing']>[] = [
  { v: 'smooth', label: 'smooth', aria: 'Smooth voice leading' },
  { v: 'fixed', label: 'same shape', aria: 'Same chord shape on every root, house stab style' },
];
const REPEAT_OPTS: Opt<Music['repeat']>[] = [
  { v: 0, label: 'off', aria: 'No phrase repeat' },
  { v: 1, label: '1 bar', aria: 'Repeat a 1-bar phrase' },
  { v: 2, label: '2 bars', aria: 'Repeat a 2-bar phrase' },
];
const BASS_OPTS: Opt<Music['bassPat']>[] = [
  { v: 'root', label: 'root', aria: 'Bass on the chord root' },
  { v: 'offbeat', label: 'offbeat', aria: 'Offbeat house bass' },
  { v: 'octave', label: 'octave', aria: 'Octave-jumping offbeat bass' },
  { v: 'rolling', label: 'rolling', aria: 'Rolling 16th-note bass' },
];
const RATE_OPTS: Opt<Music['rate']>[] = [
  { v: 0.5, label: '½×', aria: 'Half-speed rhythm' },
  { v: 1, label: '1×', aria: 'Normal-speed rhythm' },
  { v: 2, label: '2×', aria: 'Double-speed rhythm' },
];
const PATTERN_OPTS: Opt<Music['pattern']>[] = [
  { v: 'block', label: 'block', aria: 'Block chords' },
  { v: 'strum', label: 'strum' },
  { v: 'pulse', label: 'pulse' },
  { v: 'offbeat', label: 'offbeat' },
  { v: 'stab', label: 'stab', aria: 'House stab rhythm' },
  { v: 'tresillo', label: '3-3-2', aria: '3-3-2 rhythm' },
  { v: 'arp', label: 'arp ↑', aria: 'Arpeggio up' },
  { v: 'arpud', label: 'arp ↕', aria: 'Arpeggio up and down' },
];
const CONTOUR_OPTS: Opt<Music['contour']>[] = [
  { v: 'rise', label: 'Rise', d: 'M3 13 L21 3' },
  { v: 'fall', label: 'Fall', d: 'M3 3 L21 13' },
  { v: 'wave', label: 'Wave', d: 'M2 8 C 6 0, 9 0, 12 8 S 18 16, 22 8' },
  { v: 'free', label: 'Free', d: 'M2 10 L6 4 L10 12 L14 5 L18 11 L22 4' },
];
const SUB_OPTS: Opt<Sub>[] = [
  { v: null, label: 'none', aria: 'No swap' },
  { v: 'borrow', label: 'borrow', aria: 'Borrow from the parallel major or minor' },
  { v: 'dom', label: 'dom7', aria: 'Make it a dominant 7th (secondary dominant)' },
  { v: 'tri', label: 'tritone', aria: 'Tritone substitution' },
];
/** Changing these keeps hand-nudged melody notes; anything else regenerates the melody. */
const KEEPS_EDITS = ['pattern', 'bassPat', 'rate'];

const copyProg = (prog: Bar[]): Bar[] => prog.map((b) => ({ a: { ...b.a }, b: b.b ? { ...b.b } : null }));

export default function Daifuku() {
  const theme = usePluginTheme();
  const [saved, setSaved] = useState<Preset[]>([]);
  const [preset, setPreset] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [music, setMusic] = useState<Music>(() => presetState(BUILTINS[0]!));
  const [sel, setSel] = useState(0);
  const [half, setHalf] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(-1);
  const [exportMsg, setExportMsg] = useState('');
  const [saveMsg, setSaveMsg] = useState('');

  const playerRef = useRef<DaifukuPlayer | null>(null);
  if (!playerRef.current) playerRef.current = new DaifukuPlayer();
  const player = playerRef.current;
  const musicRef = useRef(music);
  musicRef.current = music;
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => setSaved(loadSaved()), []);
  useEffect(
    () => () => {
      player.dispose();
      Object.values(timers.current).forEach(clearTimeout);
    },
    [player],
  );

  const all = useMemo(() => [...BUILTINS, ...saved], [saved]);
  const P = all[preset] || all[0]!;
  const seq = useMemo(() => build(music), [music]);
  const p = music.p;

  // ---- state changes ----

  const flash = (which: 'save' | 'export', msg: string) => {
    const set = which === 'save' ? setSaveMsg : setExportMsg;
    set(msg);
    clearTimeout(timers.current[which]);
    timers.current[which] = setTimeout(() => set(''), 2500);
  };

  const update = (next: Music) => {
    setMusic(next);
    setDirty(true);
  };

  const setW = (o: Partial<Music>) => {
    const resetEdits = Object.keys(o).some((k) => !KEEPS_EDITS.includes(k));
    update({ ...music, ...o, ...(resetEdits ? { edits: {} } : {}) });
    if (o.bars && sel >= o.bars) {
      setSel(0);
      setHalf(0);
    }
  };

  const setParam = (id: ParamId, v: number) => {
    const c = clamp01(v);
    setMusic((prev) => {
      if (prev.p[id] === c) return prev;
      return { ...prev, p: { ...prev.p, [id]: c }, ...(id === 'density' || id === 'range' ? { edits: {} } : {}) };
    });
    setDirty(true);
  };

  const loadFrom = (list: Preset[], i: number) => {
    const n = (i + list.length) % list.length;
    setPreset(n);
    setDirty(false);
    setSel(0);
    setHalf(0);
    setMusic(presetState(list[n]!));
  };

  const saveUser = () => {
    const snap = snapshot(`My sketch ${saved.length + 1}`, music);
    if (!snap) return;
    const list = [...saved, snap];
    setSaved(list);
    const ok = storeSaved(list);
    setPreset(BUILTINS.length + list.length - 1);
    setDirty(false);
    flash('save', ok ? 'saved' : 'saved for this visit');
  };

  const deleteUser = () => {
    const i = preset - BUILTINS.length;
    if (i < 0) return;
    const list = saved.filter((_, j) => j !== i);
    setSaved(list);
    storeSaved(list);
    loadFrom([...BUILTINS, ...list], Math.max(0, preset - 1));
    flash('save', 'deleted');
  };

  const audition = (m: Music, sp: Spec) => {
    const v = notesFor(m, sp, 62, firstShape(m).shape);
    player.audition(v.notes, v.rootPc);
  };

  const bar = music.prog[sel]!;
  const curHalf = bar.b ? half : 0;
  const cur = curHalf ? bar.b! : bar.a;

  const editCur = (fn: (sp: Spec) => void) => {
    const prog = copyProg(music.prog);
    const b = prog[sel]!;
    const sp = b.b && curHalf ? b.b : b.a;
    fn(sp);
    const next = { ...music, prog, edits: {} };
    update(next);
    audition(next, sp);
  };

  const toggleSplit = () => {
    const prog = copyProg(music.prog);
    const b = prog[sel]!;
    if (b.b) {
      b.b = null;
      setHalf(0);
    } else {
      b.b = { ...b.a };
      setHalf(1);
    }
    update({ ...music, prog, edits: {} });
  };

  const pickPad = (d: number) => {
    const prog = copyProg(music.prog);
    const b = prog[sel]!;
    const sp = spec(d);
    if (curHalf) b.b = sp;
    else b.a = sp;
    const next = { ...music, prog, edits: {} };
    update(next);
    audition(next, sp);
    if (b.b && !curHalf) setHalf(1);
    else {
      setSel((sel + 1) % music.bars);
      setHalf(0);
    }
  };

  const rollProg = () => {
    const degs = [0];
    for (let i = 1; i < 8; i++) {
      const opts = NEXT[degs[i - 1]!]!;
      let pick = opts[Math.floor(Math.random() * opts.length)]!;
      if (i % 4 === 3) {
        const cadence = opts.filter((x) => x === 4 || x === 3);
        if (cadence.length && Math.random() < 0.7) pick = cadence[Math.floor(Math.random() * cadence.length)]!;
      }
      degs.push(pick);
    }
    update({ ...music, prog: degs.map((d) => ({ a: spec(d), b: null })), edits: {} });
    setHalf(0);
  };

  const nudge = (idx: number, k: number) => {
    const next = { ...music, edits: { ...music.edits, [idx]: (music.edits[idx] || 0) + k } };
    update(next);
    const m = build(next).mel[idx];
    if (m) player.previewNote(m.note);
  };

  const togglePlay = () => {
    if (player.playing) {
      player.stop();
      setPlaying(false);
      setStep(-1);
    } else if (player.start(() => musicRef.current, setStep)) {
      setPlaying(true);
      setStep(0);
    }
  };

  const exportMidi = () => {
    flash('export', downloadFile(midiFile(build(music).events, bpm(music)), 'daifuku.mid', 'audio/midi'));
  };

  // ---- helpers for the markup ----

  const knob = (id: ParamId, label: string, aria = label) => (
    <Knob
      key={id}
      label={label}
      aria={aria}
      value={p[id]}
      display={fmt(id, p[id])}
      onChange={(v) => setParam(id, v)}
      onReset={() => setParam(id, presetState(P).p[id])}
    />
  );

  const chips = <K extends keyof Music>(key: K, opts: Opt<Music[K]>[], style: Record<string, string>) =>
    opts.map((o) => (
      <Chip key={String(o.v)} aria={o.aria || o.label} pressed={music[key] === o.v} onClick={() => setW({ [key]: o.v } as Partial<Music>)} style={style}>
        {o.d ? <WaveIcon d={o.d} /> : o.label}
      </Chip>
    ));
  const chipSm = (pad: string) => ({ height: '32px', padding: `0 ${pad}`, fontSize: '14px', whiteSpace: 'nowrap' });

  // progression slots
  const live = playing ? step : -1;
  const slots = [];
  for (let b = 0; b < music.bars; b++) {
    const hs = seq.halves.filter((h) => Math.floor(h.start / 16) === b);
    slots.push(
      <div key={b} style={{ flex: '1 1 0', minWidth: '0', height: '64px', display: 'flex', gap: '3px' }}>
        {hs.map((h, i) => {
          const on = b === sel && i === curHalf;
          return (
            <button
              key={i}
              type="button"
              aria-label={`Bar ${b + 1}${hs.length > 1 ? (i ? ', second half' : ', first half') : ''}: ${h.name}`}
              aria-pressed={on}
              onClick={() => {
                setSel(b);
                setHalf(i);
              }}
              style={{
                flex: '1 1 0',
                minWidth: '0',
                height: '64px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '2px',
                padding: '0 3px',
                cursor: 'pointer',
                background: on ? 'var(--hl)' : 'var(--sheet)',
                border: `2px ${on ? 'solid' : 'dashed'} var(--line)`,
                borderRadius: '6px 10px 7px 9px',
                transform: `rotate(${on ? '-1.5deg' : '0deg'})`,
              }}>
              <span class="pk-row" style={{ gap: '4px', fontSize: '12px', lineHeight: '1' }}>
                {i ? '½' : `bar ${b + 1}`}
                <svg width="8" height="8" viewBox="0 0 10 10" aria-hidden="true" style={{ opacity: live >= h.start && live < h.start + h.len ? '1' : '0' }}>
                  <path d="M1 1 L9 5 L1 9 Z" style={{ fill: 'var(--line)' }} />
                </svg>
              </span>
              <span class="pk-hand" style={{ maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: hs.length > 1 ? '20px' : '26px', lineHeight: '0.9' }}>
                {h.name}
              </span>
              <span style={{ maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '12px', lineHeight: '1' }}>{h.roman}</span>
            </button>
          );
        })}
      </div>,
    );
  }

  // chord pads, with hints for chords that commonly come next
  const prevSpec = curHalf
    ? bar.a
    : (() => {
        const pb = music.prog[(sel - 1 + music.bars) % music.bars]!;
        return pb.b || pb.a;
      })();
  const likely = NEXT[prevSpec.d] || [];
  const { f0 } = firstShape(music);
  const pads = [0, 1, 2, 3, 4, 5, 6].map((d) => {
    const c = chordOf(music, spec(d));
    const name = music.voicing === 'fixed' ? NOTES[(music.key + c.pcs[0]!) % 12] + f0.suffix : c.name;
    const on = d === cur.d && !cur.sub;
    const hint = likely.includes(d) && !on;
    return (
      <button
        key={d}
        type="button"
        aria-label={`${name} (${c.roman})${hint ? ', suggested next' : ''}: play it and put it in bar ${sel + 1}`}
        onClick={() => pickPad(d)}
        style={{
          position: 'relative',
          flex: '1 1 0',
          minWidth: '0',
          height: '84px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '4px',
          padding: '0 4px',
          cursor: 'pointer',
          background: on ? 'var(--hl)' : 'var(--sheet)',
          border: '2px solid var(--line)',
          borderRadius: '10px 14px 9px 13px',
          boxShadow: '0 3px 0 var(--shadow)',
          transform: `rotate(${on ? '-2deg' : '0deg'})`,
        }}>
        {hint && (
          <span aria-hidden="true" class="pk-row" style={{ position: 'absolute', top: '5px', right: '6px', gap: '2px', fontSize: '11px', lineHeight: '1' }}>
            <svg width="9" height="9" viewBox="0 0 24 24">
              <path d="M12 2 L14.5 9.5 L22 12 L14.5 14.5 L12 22 L9.5 14.5 L2 12 L9.5 9.5 Z" style={{ fill: 'var(--line)' }} />
            </svg>
            next
          </span>
        )}
        <span class="pk-hand" style={{ fontSize: '30px', lineHeight: '0.9' }}>
          {c.roman}
        </span>
        <span style={{ maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '15px', lineHeight: '1' }}>{name}</span>
      </button>
    );
  });

  // piano roll
  const total = seq.total;
  const pct = (x: number) => ((x / total) * 100).toFixed(3);
  let lo = 127;
  let hi = 0;
  for (const m of seq.mel) {
    lo = Math.min(lo, m.note);
    hi = Math.max(hi, m.note);
  }
  if (lo > hi) {
    lo = 60;
    hi = 84;
  }
  lo -= 2;
  hi += 2;
  const seen = new Set<number>();
  const hits = seq.events.filter((e) => {
    if (e.part !== 'chord' || seen.has(e.step)) return false;
    seen.add(e.step);
    return true;
  });

  return (
    <div class={theme.rootClass} style={{ height: `${DAIFUKU_SIZE.height}px` }}>
      <header class="pk-row" style={{ height: '64px', flex: 'none', gap: '20px', padding: '0 4px' }}>
        <div class="pk-row" style={{ width: '220px', gap: '10px' }}>
          <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
            <path d={BODY} fill="#CFE6FF" stroke-width="2.3" stroke-linejoin="round" style={{ stroke: 'var(--line)' }} />
            <circle cx="16" cy="21" r="2.2" fill="#2B3A67" />
            <circle cx="28" cy="21" r="2.2" fill="#2B3A67" />
            <path d="M18.5 26.5 Q 22 29.5 25.5 26.5" fill="none" stroke="#2B3A67" stroke-width="2" stroke-linecap="round" />
            <path d="M33 4 L33 14 M33 4 L39 3 L39 12" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style={{ stroke: 'var(--line)' }} />
            <ellipse cx="31.5" cy="14" rx="2.4" ry="1.8" style={{ fill: 'var(--line)' }} />
            <ellipse cx="37.5" cy="12" rx="2.4" ry="1.8" style={{ fill: 'var(--line)' }} />
          </svg>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span class="pk-hand" style={{ fontSize: '42px', lineHeight: '0.85', transform: 'rotate(-2deg)' }}>
              daifuku
            </span>
            <span style={{ fontSize: '14px', lineHeight: '1.1' }}>chords &amp; melodies</span>
          </div>
        </div>

        <div class="pk-row" style={{ flex: '1', justifyContent: 'center', gap: '8px' }}>
          <button type="button" class="pk-btn pk-wob" style={{ width: '44px', height: '44px' }} aria-label="Previous preset" onClick={() => loadFrom(all, preset - 1)}>
            <Icon d={CHEVRON_L} size={22} sw={2.6} />
          </button>
          <div class="pk-preset" style={{ width: '300px', gap: '8px', padding: '0 10px' }} aria-live="polite">
            <Tape style={{ top: '-10px', left: '-12px', width: '52px', height: '18px', transform: 'rotate(-24deg)' }} />
            <span class="pk-preset-tag">{P.tag}</span>
            <span class="pk-preset-name">
              <span>{P.name}</span>
            </span>
            {dirty && <span class="pk-t14" style={{ flex: 'none' }}>edited*</span>}
            {saveMsg && <span class="pk-t13" style={{ flex: 'none' }}>{saveMsg}</span>}
            {P.user && (
              <button
                type="button"
                aria-label="Delete this saved preset"
                onClick={deleteUser}
                style={{ width: '26px', height: '26px', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0', cursor: 'pointer', background: 'transparent', border: '1.5px solid var(--line)', borderRadius: '50% 46% 52% 48%' }}>
                <Icon d="M6 6 L18 18 M18 6 L6 18" size={12} sw={3} />
              </button>
            )}
            <span class="pk-t14" style={{ flex: 'none' }}>
              {preset + 1} / {all.length}
            </span>
          </div>
          <button type="button" class="pk-btn pk-wob2" style={{ width: '44px', height: '44px' }} aria-label="Next preset" onClick={() => loadFrom(all, preset + 1)}>
            <Icon d={CHEVRON_R} size={22} sw={2.6} />
          </button>
          <button type="button" class="pk-btn pk-box" style={{ width: '44px', height: '44px', background: 'var(--sheet)' }} aria-label="Save as my preset" onClick={saveUser}>
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 3 L16 3 L20 7 L20 21 L5 21 Z" fill="none" stroke-width="2" stroke-linejoin="round" style={{ stroke: 'var(--line)' }} />
              <path d="M12.5 9 V17 M8.5 13 H16.5" fill="none" stroke-width="2.2" stroke-linecap="round" style={{ stroke: 'var(--line)' }} />
            </svg>
          </button>
        </div>

        <div class="pk-row" style={{ width: '410px', justifyContent: 'flex-end', gap: '12px' }}>
          <button
            type="button"
            class="pk-btn"
            aria-label={playing ? 'Stop' : 'Play'}
            aria-pressed={playing}
            onClick={togglePlay}
            style={{ width: '52px', height: '52px', background: 'var(--hl)', borderRadius: '50% 46% 52% 48%' }}>
            {playing ? (
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6 L18 6.5 L17.5 18 L6.5 17.5 Z" stroke-width="2.2" stroke-linejoin="round" style={{ fill: 'var(--line)', stroke: 'var(--line)' }} />
              </svg>
            ) : (
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 4.5 L19.5 12 L8 19.5 Z" stroke-width="2.2" stroke-linejoin="round" style={{ fill: 'var(--line)', stroke: 'var(--line)' }} />
              </svg>
            )}
          </button>
          <SideKnob label="Tempo" aria="Tempo" arc={2} gap={6} value={p.tempo} display={fmt('tempo', p.tempo)} onChange={(v) => setParam('tempo', v)} onReset={() => setParam('tempo', presetState(P).p.tempo)} />
          <SideKnob label="Swing" aria="Swing" gap={6} value={p.swing} display={fmt('swing', p.swing)} onChange={(v) => setParam('swing', v)} onReset={() => setParam('swing', presetState(P).p.swing)} />
          <div class="pk-row" style={{ gap: '2px' }}>
            {(['light', 'dark'] as const).map((t) => (
              <Chip key={t} aria={t === 'light' ? 'Light theme' : 'Dark theme'} pressed={theme.theme === t} onClick={() => theme.pick(t)} style={{ width: '40px', height: '36px' }}>
                <Icon d={t === 'light' ? SUN : MOON} size={18} />
              </Chip>
            ))}
          </div>
        </div>
      </header>

      <div style={{ height: '276px', flex: 'none', display: 'flex', gap: '16px' }}>
        <section aria-label="Key and scale" class="m-l pk-panel" style={{ width: '320px', flex: 'none', background: 'var(--c-l)', borderRadius: '9px 5px 8px 4px' }}>
          <div class="pk-panel-head" style={{ height: '32px' }}>
            <h2 class="pk-h pk-h--pink">Key &amp; scale</h2>
            <span class="pk-t15">
              {NOTES[music.key]} {SCALE_NAMES[music.scale]}
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: '4px 2px' }}>
            {NOTES.map((nm, i) => (
              <Chip key={nm} aria={`Key ${nm}`} pressed={music.key === i} onClick={() => setW({ key: i })} style={{ height: '32px', fontSize: '15px', fontWeight: '700' }}>
                {nm}
              </Chip>
            ))}
          </div>
          <div class="pk-row" style={{ height: '32px', flex: 'none', gap: '2px' }}>
            <span class="pk-t14" style={{ width: '50px', flex: 'none' }}>
              scale
            </span>
            {chips('scale', SCALE_OPTS, chipSm('7px'))}
          </div>
          <div class="pk-row" style={{ height: '32px', flex: 'none', gap: '2px' }}>
            <span class="pk-t14" style={{ width: '50px', flex: 'none' }}>
              chords
            </span>
            {chips('color', COLOR_OPTS, chipSm('5px'))}
          </div>
          <div class="pk-row" style={{ height: '32px', flex: 'none', gap: '6px' }}>
            <span class="pk-t14" style={{ width: '50px', flex: 'none' }}>
              octave
            </span>
            <button type="button" class="pk-btn pk-wob" style={{ width: '36px', height: '30px' }} aria-label="Whole progression down an octave" onClick={() => update({ ...music, gOct: Math.max(-2, music.gOct - 1) })}>
              <Icon d={MINUS} size={14} sw={3} />
            </button>
            <span class="pk-t15" style={{ width: '26px', textAlign: 'center', fontWeight: '700' }}>
              {(music.gOct > 0 ? '+' : '') + music.gOct}
            </span>
            <button type="button" class="pk-btn pk-wob" style={{ width: '36px', height: '30px' }} aria-label="Whole progression up an octave" onClick={() => update({ ...music, gOct: Math.min(2, music.gOct + 1) })}>
              <Icon d={PLUS} size={14} sw={3} />
            </button>
            <span class="pk-t13">whole progression</span>
          </div>
        </section>

        <section aria-label="Progression" class="m-f pk-panel" style={{ position: 'relative', flex: '1', minWidth: '0', padding: '16px', background: 'var(--c-f)', borderRadius: '4px 9px 5px 8px' }}>
          <Tape peach style={{ top: '-11px', left: '50%', width: '96px', marginLeft: '-48px', transform: 'rotate(-2deg)' }} />
          <div class="pk-row" style={{ height: '32px', flex: 'none', gap: '12px' }}>
            <h2 class="pk-h" style={{ fontSize: '30px' }}>
              Progression
            </h2>
            <span class="pk-t14" style={{ flex: '1', minWidth: '0', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
              pick a bar, tap a chord
            </span>
            <div class="pk-row" style={{ gap: '2px' }}>
              <span class="pk-t14" style={{ marginRight: '4px' }}>
                voicing
              </span>
              {chips('voicing', VOICING_OPTS, chipSm('9px'))}
            </div>
            <div class="pk-row" style={{ gap: '2px' }}>
              {chips('bars', BARS_OPTS, chipSm('9px'))}
            </div>
            <button type="button" class="pk-action" aria-label="Roll a new progression" onClick={rollProg}>
              <Dice />
              roll
            </button>
          </div>
          <div style={{ height: '64px', flex: 'none', display: 'flex', gap: '8px' }}>{slots}</div>
          <div class="pk-row" style={{ height: '34px', flex: 'none', gap: '12px' }}>
            <span class="pk-hand" style={{ minWidth: '128px', fontSize: '22px', lineHeight: '1', whiteSpace: 'nowrap' }}>
              bar {sel + 1}
              {bar.b ? (curHalf ? ' · 2nd half' : ' · 1st half') : ''}
            </span>
            <button type="button" class="pk-tick pk-t14" style={{ height: '32px', gap: '6px', whiteSpace: 'nowrap' }} aria-pressed={!!bar.b} onClick={toggleSplit}>
              <TickBox size={18} />
              split bar
            </button>
            <button
              type="button"
              class="pk-wob pk-t14"
              aria-label={`Inversion: ${INVERSIONS[String(cur.inv)] || 'auto'}. Click to change`}
              onClick={() => editCur((sp) => (sp.inv = sp.inv >= 3 ? -1 : sp.inv + 1))}
              style={{ height: '32px', padding: '0 10px', cursor: 'pointer', whiteSpace: 'nowrap', background: 'var(--sheet)', border: '2px dashed var(--line)' }}>
              inv: {INVERSIONS[String(cur.inv)] || 'auto'}
            </button>
            <div class="pk-row" style={{ gap: '4px' }}>
              <span class="pk-t14">oct</span>
              <button type="button" class="pk-btn pk-wob" style={{ width: '32px', height: '30px' }} aria-label="This chord down an octave" onClick={() => editCur((sp) => (sp.oct = Math.max(-2, sp.oct - 1)))}>
                <Icon d={MINUS} size={14} sw={3} />
              </button>
              <span class="pk-t14" style={{ width: '24px', textAlign: 'center', fontWeight: '700' }}>
                {(cur.oct > 0 ? '+' : '') + (cur.oct || 0)}
              </span>
              <button type="button" class="pk-btn pk-wob" style={{ width: '32px', height: '30px' }} aria-label="This chord up an octave" onClick={() => editCur((sp) => (sp.oct = Math.min(2, sp.oct + 1)))}>
                <Icon d={PLUS} size={14} sw={3} />
              </button>
            </div>
            <div class="pk-row" style={{ gap: '2px' }}>
              <span class="pk-t14" style={{ marginRight: '4px' }}>
                swap
              </span>
              {SUB_OPTS.map((o) => (
                <Chip key={String(o.v)} aria={o.aria} pressed={cur.sub === o.v} onClick={() => editCur((sp) => (sp.sub = o.v))} style={chipSm('8px')}>
                  {o.label}
                </Chip>
              ))}
            </div>
          </div>
          <div style={{ height: '84px', flex: 'none', display: 'flex', gap: '10px' }}>{pads}</div>
        </section>
      </div>

      <section aria-label="Piano roll" class="m-b pk-panel" style={{ height: '170px', flex: 'none', padding: '12px 14px', gap: '6px', background: 'var(--c-b)', borderRadius: '8px 4px 9px 5px' }}>
        <div class="pk-row" style={{ height: '28px', flex: 'none', gap: '16px' }}>
          <h2 class="pk-h">Piano roll</h2>
          <span class="pk-row pk-t14" style={{ gap: '6px' }}>
            <span style={{ width: '18px', height: '8px', background: 'var(--arc1)', border: '1.5px solid var(--line)', borderRadius: '3px' }} />
            melody
          </span>
          <span class="pk-row pk-t14" style={{ gap: '6px' }}>
            <span style={{ width: '18px', height: '10px', background: 'var(--hl)', border: '1.5px solid var(--line)', borderRadius: '3px' }} />
            chords
          </span>
          <span class="pk-t14" style={{ flex: '1', textAlign: 'right' }}>
            click a melody note to nudge it up · shift-click to nudge down
          </span>
        </div>
        <div
          style={{
            position: 'relative',
            height: '108px',
            flex: 'none',
            backgroundColor: 'var(--sheet)',
            backgroundImage: 'linear-gradient(90deg, var(--grid) 1px, transparent 1px)',
            backgroundSize: `calc(100% / ${music.bars * 4}) 100%`,
            border: '2px solid var(--line)',
            borderRadius: '3px 6px 4px 5px',
            overflow: 'hidden',
          }}>
          {Array.from({ length: music.bars - 1 }, (_, i) => (
            <span key={`bl${i}`} style={{ position: 'absolute', top: '0', bottom: '0', left: `${pct((i + 1) * 16)}%`, borderLeft: '2px solid var(--line)', opacity: '0.3', pointerEvents: 'none' }} />
          ))}
          <span style={{ position: 'absolute', left: '0', right: '0', top: '66px', borderTop: '2px dashed var(--line)', opacity: '0.3', pointerEvents: 'none' }} />
          {seq.halves.map((h, i) => (
            <span
              key={`c${i}`}
              class="pk-hand"
              style={{
                position: 'absolute',
                top: '70px',
                height: '30px',
                left: `${pct(h.start)}%`,
                width: `calc(${pct(h.len)}% - 4px)`,
                marginLeft: '2px',
                display: 'flex',
                alignItems: 'flex-start',
                padding: '2px 8px',
                background: 'var(--hl)',
                border: '1.5px solid var(--line)',
                borderRadius: '5px 7px 4px 6px',
                fontSize: '18px',
                lineHeight: '1',
                overflow: 'hidden',
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
              }}>
              {h.name}
            </span>
          ))}
          {hits.map((e, i) => (
            <span
              key={`h${i}`}
              style={{ position: 'absolute', bottom: '4px', height: '5px', left: `${pct(e.step + e.off)}%`, width: `${pct(Math.max(0.5, e.dur))}%`, background: 'var(--line)', opacity: (0.25 + 0.6 * e.vel).toFixed(2), borderRadius: '2px', pointerEvents: 'none' }}
            />
          ))}
          {seq.mel.map((m) => (
            <button
              key={`n${m.idx}`}
              type="button"
              aria-label={`Melody note ${NOTES[m.note % 12]}${Math.floor(m.note / 12) - 1} at step ${m.t + 1}`}
              onClick={(e) => nudge(m.idx, e.shiftKey ? -1 : 1)}
              style={{
                position: 'absolute',
                left: `${pct(m.t)}%`,
                top: `${(4 + (1 - (m.note - lo) / (hi - lo)) * 52).toFixed(1)}px`,
                width: `${pct(m.dur * 0.94)}%`,
                minWidth: '6px',
                height: '8px',
                padding: '0',
                cursor: 'pointer',
                background: 'var(--arc1)',
                border: '1.5px solid var(--line)',
                borderRadius: '3px',
                opacity: (0.45 + 0.55 * (m.vel || 0.8)).toFixed(2),
              }}
            />
          ))}
          {!music.melOn && (
            <span class="pk-t15" style={{ position: 'absolute', left: '14px', top: '24px', opacity: '0.7', pointerEvents: 'none' }}>
              melody is off
            </span>
          )}
          {playing && step >= 0 && <span style={{ position: 'absolute', top: '0', bottom: '0', left: `${pct(step)}%`, width: '2px', background: '#FF6FA5', pointerEvents: 'none' }} />}
        </div>
      </section>

      <div style={{ height: '214px', flex: 'none', display: 'flex', gap: '16px' }}>
        <section aria-label="Rhythm" class="m-a pk-panel" style={{ width: '450px', flex: 'none', background: 'var(--c-a)', borderRadius: '5px 8px 4px 9px' }}>
          <div class="pk-panel-head" style={{ height: '32px' }}>
            <h2 class="pk-h">Rhythm</h2>
            <div class="pk-row" style={{ gap: '2px' }}>
              <span class="pk-t14" style={{ marginRight: '4px' }}>
                speed
              </span>
              {chips('rate', RATE_OPTS, chipSm('9px'))}
            </div>
          </div>
          <div class="pk-row" style={{ height: '84px', flex: 'none', gap: '16px' }}>
            <div style={{ width: '266px', flex: 'none', display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px 4px' }}>
              {chips('pattern', PATTERN_OPTS, { height: '36px', fontSize: '14px' })}
            </div>
            <div class="pk-row" style={{ gap: '8px', alignItems: 'flex-start' }}>
              {knob('gate', 'Gate', 'Chord note length')}
              {knob('accent', 'Accent', 'Accent and velocity variation')}
            </div>
          </div>
          <div class="pk-row" style={{ height: '32px', flex: 'none', gap: '2px' }}>
            <span class="pk-t14" style={{ width: '44px', flex: 'none' }}>
              bass
            </span>
            {chips('bassPat', BASS_OPTS, chipSm('10px'))}
          </div>
        </section>

        <section aria-label="Melody" class="m-e pk-panel" style={{ flex: '1', minWidth: '0', background: 'var(--c-e)', borderRadius: '4px 9px 6px 7px' }}>
          <div class="pk-row" style={{ height: '32px', flex: 'none', gap: '12px' }}>
            <button type="button" class="pk-tick pk-hand" style={{ fontSize: '28px' }} aria-pressed={music.melOn} onClick={() => setW({ melOn: !music.melOn })}>
              <TickBox />
              <span class="pk-mark">Melody</span>
            </button>
            <span style={{ flex: '1' }} />
            <button type="button" class="pk-tick pk-t15" style={{ height: '32px', gap: '6px' }} aria-pressed={music.follow} onClick={() => setW({ follow: !music.follow })}>
              <TickBox size={18} />
              follow chords
            </button>
            <button type="button" class="pk-action" aria-label="Roll a new melody" onClick={() => update({ ...music, mseed: Math.floor(Math.random() * 1e6), edits: {} })}>
              <Dice />
              roll
            </button>
          </div>
          <div class="pk-row" style={{ height: '84px', flex: 'none', gap: '16px' }}>
            <div class="pk-row" style={{ gap: '8px', alignItems: 'flex-start' }}>
              {knob('density', 'Density', 'Melody density')}
              {knob('range', 'Range', 'Melody range')}
              {knob('sustain', 'Length', 'Melody note length')}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span class="pk-t14">shape</span>
              <div class="pk-row" style={{ gap: '2px' }}>
                {CONTOUR_OPTS.map((o) => (
                  <Chip key={o.v} aria={`Melody shape: ${o.label}`} pressed={music.contour === o.v} onClick={() => setW({ contour: o.v })} style={{ width: '44px', height: '36px' }}>
                    <WaveIcon d={o.d!} />
                  </Chip>
                ))}
              </div>
            </div>
          </div>
          <div class="pk-row" style={{ height: '32px', flex: 'none', gap: '2px' }}>
            <span class="pk-t14" style={{ width: '56px', flex: 'none' }}>
              repeat
            </span>
            {chips('repeat', REPEAT_OPTS, chipSm('10px'))}
            <span class="pk-t13" style={{ flex: '1', minWidth: '0', textAlign: 'right' }}>
              loops a short phrase
            </span>
          </div>
        </section>

        <section aria-label="Export MIDI" class="sticky pk-sticky" style={{ width: '160px', flex: 'none', padding: '10px 12px', justifyContent: 'center', background: 'var(--n3)', borderRadius: '2px 14px 2px 2px', transform: 'rotate(-1deg)' }}>
          <h2 class="pk-hand" style={{ margin: '0', fontSize: '26px', lineHeight: '1' }}>
            Export
          </h2>
          <svg width="30" height="32" viewBox="0 0 34 38" aria-hidden="true">
            <path d="M5 3 L22 3 L30 11 L30 35 L5 35 Z" stroke-width="2" stroke-linejoin="round" style={{ fill: 'var(--sheet)', stroke: 'var(--line)' }} />
            <path d="M22 3 L22 11 L30 11" fill="none" stroke-width="2" stroke-linejoin="round" style={{ stroke: 'var(--line)' }} />
            <path d="M13 28 L13 17 L22 15 L22 26" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style={{ stroke: 'var(--line)' }} />
            <ellipse cx="11" cy="28" rx="2.6" ry="2" style={{ fill: 'var(--line)' }} />
            <ellipse cx="20" cy="26" rx="2.6" ry="2" style={{ fill: 'var(--line)' }} />
          </svg>
          <span class="pk-t13" style={{ lineHeight: '1.1', textAlign: 'center' }}>
            chords + melody .mid
          </span>
          <button type="button" class="pk-box" onClick={exportMidi} style={{ height: '36px', padding: '0 14px', cursor: 'pointer', fontSize: '15px', fontWeight: '700', lineHeight: '1', background: 'var(--sheet)', border: '2px solid var(--line)' }}>
            Save MIDI
          </button>
          <span aria-live="polite" style={{ minHeight: '13px', fontSize: '12px', lineHeight: '1', textAlign: 'center' }}>
            {exportMsg}
          </span>
        </section>
      </div>
    </div>
  );
}
