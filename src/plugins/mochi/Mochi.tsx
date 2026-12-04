import { useEffect, useRef, useState } from 'preact/hooks';
import '../plugin.css';
import { CHEVRON_L, CHEVRON_R, Chip, Icon, MINUS, MOON, PLUS, SUN, Tape, TickBox, WAVE_ICONS, WaveIcon, clamp01 } from '../shared/bits';
import { Knob, KnobButton, SideKnob } from '../shared/Knob';
import { usePluginTheme } from '../shared/theme';
import { MochiEngine } from './engine';
import {
  type FilterType,
  type LfoTarget,
  type ParamId,
  type Patch,
  PRESETS,
  WAVES,
  type Wave,
  clonePatch,
  envPaths,
  filterPaths,
  fmt,
  fmtHz,
  hz,
  q,
  semi,
  wavePath,
} from './model';

// mochi, the pastel synth: the plugin UI from the design canvas, playable in the browser.

export const MOCHI_SIZE = { width: 1200, height: 780 };

type Switches = Omit<Patch, 'p'>;

const WHITE_OFFSETS = [0, 2, 4, 5, 7, 9, 11];
const WHITE_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const FILTER_TYPES: Array<{ v: FilterType; label: string; aria: string }> = [
  { v: 'lowpass', label: 'LP', aria: 'Low-pass' },
  { v: 'bandpass', label: 'BP', aria: 'Band-pass' },
  { v: 'highpass', label: 'HP', aria: 'High-pass' },
];
const LFO_TARGETS: Array<{ v: LfoTarget; label: string; aria: string }> = [
  { v: 'cutoff', label: 'Cutoff', aria: 'LFO to cutoff' },
  { v: 'pitch', label: 'Pitch', aria: 'LFO to pitch' },
];
const STAR = 'M22 3.5 L27.5 15.5 L40.5 16.8 L30.6 25.6 L33.6 38.5 L22 31.8 L10.4 38.5 L13.4 25.6 L3.5 16.8 L16.5 15.5 Z';
const BODY = 'M6 25 C 4 13, 13 5, 23 5 C 34 5, 40 13, 39 24 C 38 34, 30 39, 21 39 C 12 39, 7 33, 6 25 Z';

export default function Mochi() {
  const theme = usePluginTheme();
  const [preset, setPreset] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [patch, setPatch] = useState<Patch>(() => clonePatch(PRESETS[0]!.patch));
  const [held, setHeld] = useState<ReadonlySet<number>>(() => new Set());
  const [oct, setOct] = useState(3);

  const heldRef = useRef(new Set<number>());
  const engineRef = useRef<MochiEngine | null>(null);
  if (!engineRef.current) engineRef.current = new MochiEngine(patch);
  const engine = engineRef.current;
  const padDrag = useRef(false);

  useEffect(() => engine.setPatch(patch), [engine, patch]);
  useEffect(() => () => engine.dispose(), [engine]);

  const p = patch.p;

  // ---- state changes ----

  const setParam = (id: ParamId, v: number) => {
    const c = clamp01(v);
    setPatch((prev) => (prev.p[id] === c ? prev : { ...prev, p: { ...prev.p, [id]: c } }));
    setDirty(true);
  };
  const setSwitch = <K extends keyof Switches>(key: K, value: Switches[K]) => {
    setPatch((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };
  const setXY = (x: number, y: number) => {
    setPatch((prev) => ({ ...prev, p: { ...prev.p, cutoff: clamp01(x), reso: clamp01(y) } }));
    setDirty(true);
  };
  const loadPreset = (i: number) => {
    const n = (i + PRESETS.length) % PRESETS.length;
    setPreset(n);
    setDirty(false);
    setPatch(clonePatch(PRESETS[n]!.patch));
  };
  const press = (m: number) => {
    if (heldRef.current.has(m)) return;
    heldRef.current.add(m);
    setHeld(new Set(heldRef.current));
    engine.noteOn(m);
  };
  const release = (m: number) => {
    if (!heldRef.current.has(m)) return;
    heldRef.current.delete(m);
    setHeld(new Set(heldRef.current));
    engine.noteOff(m);
  };
  const shiftOctave = (d: number) => {
    heldRef.current.forEach((m) => engine.noteOff(m));
    heldRef.current.clear();
    setHeld(new Set());
    setOct((o) => Math.max(1, Math.min(6, o + d)));
  };

  // ---- helpers for the markup ----

  const knob = (id: ParamId, label: string, aria = label, arc: 1 | 2 = 1) => (
    <Knob
      key={id}
      label={label}
      aria={aria}
      arc={arc}
      value={p[id]}
      display={fmt(id, p[id])}
      onChange={(v) => setParam(id, v)}
      onReset={() => setParam(id, PRESETS[preset]!.patch.p[id])}
    />
  );
  const waveChips = (key: 'aWave' | 'bWave' | 'lfoShape', prefix = '') =>
    WAVES.map((w) => (
      <Chip key={w.t} aria={prefix + w.label} pressed={patch[key] === w.t} onClick={() => setSwitch(key, w.t)} style={{ width: '44px', height: '36px' }}>
        <WaveIcon d={WAVE_ICONS[w.t]} />
      </Chip>
    ));

  const filterPadSet = (e: PointerEvent) => {
    const el = e.currentTarget as HTMLElement;
    const r = el.getBoundingClientRect();
    const k = r.width / el.offsetWidth; // page zoom / scaled demo frame
    const m = 22 * k;
    setXY((e.clientX - r.left - m) / (r.width - 2 * m), 1 - (e.clientY - r.top - m) / (r.height - 2 * m));
  };

  const fp = filterPaths(patch.fType, p, 400, 282);
  const ep = envPaths(p, 300, 52);
  const readout = `${fmtHz(hz(p.cutoff))} · Q ${q(p.reso).toFixed(1)}`;

  // two octaves + top C
  const base = 12 * (oct + 1);
  const white: Array<{ m: number; aria: string; label: string }> = [];
  const black: Array<{ m: number; aria: string; pos: number }> = [];
  for (let w = 0; w < 15; w++) {
    const o = Math.floor(w / 7);
    const i = w % 7;
    const m = base + 12 * o + WHITE_OFFSETS[i]!;
    const octave = oct + o;
    white.push({ m, aria: `${WHITE_NAMES[i]}${octave}`, label: i === 0 ? `C${octave}` : '' });
    if (w < 14 && [0, 1, 3, 4, 5].includes(i)) black.push({ m: m + 1, aria: `${WHITE_NAMES[i]} sharp ${octave}`, pos: w + 1 });
  }
  const keyHandlers = (m: number) => ({
    onPointerDown: (e: PointerEvent) => {
      e.preventDefault();
      press(m);
    },
    onPointerUp: () => release(m),
    onPointerLeave: () => release(m),
    onPointerCancel: () => release(m),
    // Keyboard activation (Enter / Space) plays a short note.
    onClick: (e: MouseEvent) => {
      if (e.detail === 0) {
        press(m);
        setTimeout(() => release(m), 400);
      }
    },
  });

  const osc = (k: 'a' | 'b') => {
    const U = k.toUpperCase();
    const on = patch[`${k}On`];
    return (
      <>
        <div class="pk-panel-head">
          <button type="button" class="pk-tick pk-hand" style={{ fontSize: '28px' }} aria-pressed={on} onClick={() => setSwitch(`${k}On`, !on)}>
            <TickBox />
            <span class="pk-mark">Osc {U}</span>
          </button>
          <div class="pk-row" style={{ gap: '2px' }}>
            {waveChips(`${k}Wave`)}
          </div>
        </div>
        <div class="pk-screen" style={{ borderRadius: k === 'a' ? '3px 6px 4px 5px' : '6px 3px 5px 4px' }}>
          <svg width="100%" height="100%" viewBox="0 0 300 52" preserveAspectRatio="none" role="img" aria-label={`Osc ${U} waveform preview`}>
            <path
              d={wavePath(patch[`${k}Wave`], 2 * Math.pow(2, semi(p[`${k}Pitch`]) / 12), on ? 0.3 + 0.7 * p[`${k}Level`] : 0, 300, 52)}
              fill="none"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
              vector-effect="non-scaling-stroke"
              style={{ stroke: 'var(--line)' }}
            />
          </svg>
        </div>
        <div class="pk-row" style={{ height: '84px', flex: 'none', justifyContent: 'space-around', alignItems: 'flex-start' }}>
          {knob(`${k}Pitch`, 'Pitch', `Osc ${U} pitch`)}
          {knob(`${k}Fine`, 'Fine', `Osc ${U} fine tune`)}
          {knob(`${k}Level`, 'Level', `Osc ${U} level`)}
        </div>
      </>
    );
  };

  const fx = (name: string, onKey: 'driveOn' | 'delayOn' | 'reverbOn', id: ParamId, aria: string, unit: string, arc: 1 | 2, bg: string, radius: string, rot: string) => {
    const on = patch[onKey];
    return (
      <section aria-label={name} class="sticky pk-sticky" style={{ width: '112px', flex: 'none', padding: '12px 8px', background: bg, borderRadius: radius, transform: `rotate(${rot})` }}>
        <button type="button" class="pk-tick pk-hand" style={{ gap: '6px', fontSize: '25px' }} aria-pressed={on} onClick={() => setSwitch(onKey, !on)}>
          <TickBox size={20} />
          {name}
        </button>
        <KnobButton
          aria={aria}
          arc={arc}
          value={p[id]}
          display={fmt(id, p[id])}
          onChange={(v) => setParam(id, v)}
          onReset={() => setParam(id, PRESETS[preset]!.patch.p[id])}
        />
        <span class="pk-t13">{fmt(id, p[id])}</span>
        <span class="pk-t14">{unit}</span>
      </section>
    );
  };

  const P = PRESETS[preset]!;

  return (
    <div class={theme.rootClass} style={{ height: `${MOCHI_SIZE.height}px` }}>
      <header class="pk-row" style={{ height: '64px', flex: 'none', gap: '20px', padding: '0 4px' }}>
        <div class="pk-row" style={{ width: '220px', gap: '10px' }}>
          <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
            <path d={BODY} fill="#FFC2D6" stroke-width="2.3" stroke-linejoin="round" style={{ stroke: 'var(--line)' }} />
            <circle cx="16" cy="21" r="2.2" fill="#2B3A67" />
            <circle cx="28" cy="21" r="2.2" fill="#2B3A67" />
            <path d="M18.5 26.5 Q 22 29.5 25.5 26.5" fill="none" stroke="#2B3A67" stroke-width="2" stroke-linecap="round" />
          </svg>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span class="pk-hand" style={{ fontSize: '42px', lineHeight: '0.85', transform: 'rotate(-2deg)' }}>
              mochi
            </span>
            <span style={{ fontSize: '14px', lineHeight: '1.1' }}>pastel synth</span>
          </div>
        </div>

        <div class="pk-row" style={{ flex: '1', justifyContent: 'center', gap: '8px' }}>
          <button type="button" class="pk-btn pk-wob" style={{ width: '44px', height: '44px' }} aria-label="Previous preset" onClick={() => loadPreset(preset - 1)}>
            <Icon d={CHEVRON_L} size={22} sw={2.6} />
          </button>
          <div class="pk-preset" style={{ width: '340px', gap: '10px', padding: '0 14px' }} aria-live="polite">
            <Tape style={{ top: '-10px', left: '-12px', width: '52px', height: '18px', transform: 'rotate(-24deg)' }} />
            <span class="pk-preset-tag">{P.tag}</span>
            <span class="pk-preset-name">
              <span>{P.name}</span>
            </span>
            {dirty && <span class="pk-t14" style={{ flex: 'none' }}>edited*</span>}
            <span class="pk-t14" style={{ flex: 'none' }}>
              {preset + 1} / {PRESETS.length}
            </span>
          </div>
          <button type="button" class="pk-btn pk-wob2" style={{ width: '44px', height: '44px' }} aria-label="Next preset" onClick={() => loadPreset(preset + 1)}>
            <Icon d={CHEVRON_R} size={22} sw={2.6} />
          </button>
        </div>

        <div class="pk-row" style={{ width: '290px', justifyContent: 'flex-end', gap: '14px' }}>
          <div class="pk-row" style={{ gap: '2px' }}>
            {(['light', 'dark'] as const).map((t) => (
              <Chip key={t} aria={t === 'light' ? 'Light theme' : 'Dark theme'} pressed={theme.theme === t} onClick={() => theme.pick(t)} style={{ height: '36px', padding: '0 9px', fontSize: '14px' }}>
                <Icon d={t === 'light' ? SUN : MOON} size={16} />
                {t}
              </Chip>
            ))}
          </div>
          <SideKnob
            label="Volume"
            aria="Master volume"
            arc={2}
            value={p.master}
            display={fmt('master', p.master)}
            onChange={(v) => setParam('master', v)}
            onReset={() => setParam('master', P.patch.p.master)}
          />
        </div>
      </header>

      <div style={{ height: '466px', flex: 'none', display: 'flex', gap: '16px' }}>
        <section aria-label="Filter" class="m-f pk-panel" style={{ position: 'relative', width: '440px', flex: 'none', padding: '16px', gap: '12px', background: 'var(--c-f)', borderRadius: '4px 9px 5px 8px' }}>
          <Tape peach style={{ top: '-11px', left: '50%', width: '96px', marginLeft: '-48px', transform: 'rotate(-2deg)' }} />
          <div class="pk-panel-head" style={{ height: '32px' }}>
            <h2 class="pk-h" style={{ fontSize: '30px' }}>
              Filter
            </h2>
            <div class="pk-row" style={{ gap: '6px' }}>
              {FILTER_TYPES.map((t) => (
                <Chip key={t.v} aria={t.aria} pressed={patch.fType === t.v} onClick={() => setSwitch('fType', t.v)} style={{ width: '48px', height: '32px', fontSize: '16px', fontWeight: '700' }}>
                  {t.label}
                </Chip>
              ))}
            </div>
          </div>
          <button
            type="button"
            aria-label={`Filter pad: ${readout}. Arrow keys move cutoff and resonance`}
            onPointerDown={(e) => {
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // Dragging still works while over the pad.
              }
              padDrag.current = true;
              filterPadSet(e);
            }}
            onPointerMove={(e) => {
              if (padDrag.current) filterPadSet(e);
            }}
            onPointerUp={() => {
              padDrag.current = false;
            }}
            onPointerCancel={() => {
              padDrag.current = false;
            }}
            onKeyDown={(e) => {
              const st = e.shiftKey ? 0.01 : 0.04;
              let x = p.cutoff;
              let y = p.reso;
              if (e.key === 'ArrowRight') x += st;
              else if (e.key === 'ArrowLeft') x -= st;
              else if (e.key === 'ArrowUp') y += st;
              else if (e.key === 'ArrowDown') y -= st;
              else return;
              e.preventDefault();
              setXY(x, y);
            }}
            style={{
              position: 'relative',
              width: '100%',
              height: '286px',
              flex: 'none',
              padding: '0',
              overflow: 'hidden',
              cursor: 'crosshair',
              touchAction: 'none',
              backgroundColor: 'var(--sheet)',
              backgroundImage: 'linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
              border: '2px solid var(--line)',
              borderRadius: '3px 7px 4px 6px',
            }}>
            <svg width="100%" height="100%" viewBox="0 0 400 282" preserveAspectRatio="none" aria-hidden="true" style={{ position: 'absolute', left: '0', top: '0' }}>
              <path d={fp.fill} stroke="none" style={{ fill: 'var(--fill-f)' }} />
              <path d={fp.line} fill="none" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" style={{ stroke: 'var(--line)' }} />
            </svg>
            <span style={{ position: 'absolute', top: '0', bottom: '0', left: `calc(22px + (100% - 44px) * ${p.cutoff.toFixed(4)})`, borderLeft: '2px dotted var(--ink-soft)', pointerEvents: 'none' }} />
            <span style={{ position: 'absolute', left: '0', right: '0', top: `calc(22px + (100% - 44px) * ${(1 - p.reso).toFixed(4)})`, borderTop: '2px dotted var(--ink-soft)', pointerEvents: 'none' }} />
            <span class="pk-t14" style={{ position: 'absolute', left: '10px', top: '8px', pointerEvents: 'none' }}>
              ↑ resonance
            </span>
            <span class="pk-t14" style={{ position: 'absolute', right: '10px', bottom: '8px', pointerEvents: 'none' }}>
              cutoff →
            </span>
            <span class="pk-t14" style={{ position: 'absolute', right: '10px', top: '8px', padding: '3px 8px', background: 'var(--hl)', pointerEvents: 'none' }}>
              {readout}
            </span>
            <span
              style={{
                position: 'absolute',
                left: `calc(22px + (100% - 44px) * ${p.cutoff.toFixed(4)})`,
                top: `calc(22px + (100% - 44px) * ${(1 - p.reso).toFixed(4)})`,
                width: '44px',
                height: '44px',
                margin: '-22px 0 0 -22px',
                pointerEvents: 'none',
              }}>
              <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
                <path d={STAR} fill="#FFE15A" stroke-width="2.3" stroke-linejoin="round" style={{ stroke: 'var(--star)' }} />
                <circle cx="18.5" cy="23" r="1.8" fill="#2B3A67" />
                <circle cx="25.5" cy="23" r="1.8" fill="#2B3A67" />
                <path d="M19.5 27 Q 22 29.5 24.5 27" fill="none" stroke="#2B3A67" stroke-width="1.8" stroke-linecap="round" />
              </svg>
            </span>
          </button>
          <div class="pk-row" style={{ height: '84px', flex: 'none', justifyContent: 'space-around', alignItems: 'flex-start' }}>
            {knob('cutoff', 'Cutoff')}
            {knob('reso', 'Reso', 'Resonance')}
            {knob('envAmt', 'Env amt', 'Filter envelope amount')}
          </div>
        </section>

        <div style={{ flex: '1', minWidth: '0', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gridTemplateRows: 'repeat(2, minmax(0, 1fr))', gap: '16px' }}>
          <section aria-label="Oscillator A" class="m-a pk-panel" style={{ background: 'var(--c-a)', borderRadius: '5px 8px 4px 9px' }}>
            {osc('a')}
          </section>
          <section aria-label="Oscillator B" class="m-b pk-panel" style={{ background: 'var(--c-b)', borderRadius: '8px 4px 9px 5px' }}>
            {osc('b')}
          </section>

          <section aria-label="Envelope" class="m-e pk-panel" style={{ background: 'var(--c-e)', borderRadius: '4px 9px 6px 7px' }}>
            <div class="pk-panel-head">
              <h2 class="pk-h">Envelope</h2>
              <span class="pk-t14">amp + filter</span>
            </div>
            <div class="pk-screen" style={{ borderRadius: '4px 6px 3px 5px' }}>
              <svg width="100%" height="100%" viewBox="0 0 300 52" preserveAspectRatio="none" role="img" aria-label="Envelope shape">
                <path d={ep.fill} stroke="none" style={{ fill: 'var(--fill-e)' }} />
                <path d={ep.line} fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" style={{ stroke: 'var(--line)' }} />
              </svg>
            </div>
            <div class="pk-row" style={{ height: '84px', flex: 'none', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              {knob('atk', 'Attack')}
              {knob('dec', 'Decay')}
              {knob('sus', 'Sustain')}
              {knob('rel', 'Release')}
            </div>
          </section>

          <section aria-label="LFO" class="m-l pk-panel" style={{ background: 'var(--c-l)', borderRadius: '9px 5px 8px 4px' }}>
            <div class="pk-panel-head">
              <h2 class="pk-h pk-h--pink">LFO</h2>
              <div class="pk-row" style={{ gap: '2px' }}>
                {waveChips('lfoShape', 'LFO ')}
              </div>
            </div>
            <div class="pk-screen" style={{ borderRadius: '5px 4px 6px 3px' }}>
              <svg width="100%" height="100%" viewBox="0 0 300 52" preserveAspectRatio="none" role="img" aria-label="LFO shape preview">
                <path
                  d={wavePath(patch.lfoShape as Wave, 1 + p.lfoRate * 5, 0.15 + 0.85 * p.lfoDepth, 300, 52)}
                  fill="none"
                  stroke-width="2.4"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  vector-effect="non-scaling-stroke"
                  style={{ stroke: 'var(--line)' }}
                />
              </svg>
            </div>
            <div class="pk-row" style={{ height: '84px', flex: 'none', alignItems: 'flex-start', gap: '8px' }}>
              {knob('lfoRate', 'Rate', 'LFO rate', 2)}
              {knob('lfoDepth', 'Depth', 'LFO depth', 2)}
              <div style={{ flex: '1', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px', paddingTop: '4px' }}>
                <span class="pk-t14">sends to</span>
                <div class="pk-row" style={{ gap: '4px' }}>
                  {LFO_TARGETS.map((t) => (
                    <Chip key={t.v} aria={t.aria} pressed={patch.lfoTarget === t.v} onClick={() => setSwitch('lfoTarget', t.v)} style={{ height: '36px', padding: '0 12px', fontSize: '16px', fontWeight: '700' }}>
                      {t.label}
                    </Chip>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div style={{ height: '170px', flex: 'none', display: 'flex', gap: '16px' }}>
        <section aria-label="Keyboard" class="pk-panel" style={{ position: 'relative', flex: '1', minWidth: '0', padding: '12px 14px', background: 'var(--c-k)', borderRadius: '6px 4px 8px 5px' }}>
          <Tape style={{ top: '-10px', left: '-14px', width: '74px', transform: 'rotate(-32deg)' }} />
          <div class="pk-row" style={{ height: '28px', flex: 'none', gap: '14px', paddingLeft: '40px' }}>
            <h2 class="pk-h">Keys</h2>
            <span class="pk-t14" style={{ flex: '1' }}>
              drag knobs ↕ · double-click to reset
            </span>
            <button type="button" class="pk-btn pk-wob" style={{ width: '40px', height: '28px' }} aria-label="Octave down" onClick={() => shiftOctave(-1)}>
              <Icon d={MINUS} size={16} sw={3} />
            </button>
            <span class="pk-t15" style={{ width: '70px', textAlign: 'center' }}>
              C{oct} – C{oct + 2}
            </span>
            <button type="button" class="pk-btn pk-wob2" style={{ width: '40px', height: '28px' }} aria-label="Octave up" onClick={() => shiftOctave(1)}>
              <Icon d={PLUS} size={16} sw={3} />
            </button>
          </div>
          <div class="keybed" style={{ position: 'relative', height: '105px', flex: 'none', display: 'flex', background: 'var(--sheet)', border: '2px solid var(--line)', borderRadius: '3px 6px 7px 5px', overflow: 'hidden' }}>
            {white.map((k) => {
              const on = held.has(k.m);
              return (
                <button
                  key={k.m}
                  type="button"
                  aria-label={k.aria}
                  {...keyHandlers(k.m)}
                  style={{
                    flex: '1 1 0',
                    minWidth: '0',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    padding: '0 0 6px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    lineHeight: '1',
                    background: on ? 'var(--key-w-on)' : 'var(--key-w)',
                    border: 'none',
                    borderRight: '2px solid var(--line)',
                    transform: `translateY(${on ? '2px' : '0px'})`,
                    touchAction: 'none',
                  }}>
                  {k.label}
                </button>
              );
            })}
            {black.map((k) => {
              const on = held.has(k.m);
              return (
                <button
                  key={k.m}
                  type="button"
                  aria-label={k.aria}
                  {...keyHandlers(k.m)}
                  style={{
                    position: 'absolute',
                    top: '-2px',
                    left: `calc(100% / 15 * ${k.pos} - 13px)`,
                    width: '26px',
                    height: '62px',
                    padding: '0',
                    cursor: 'pointer',
                    zIndex: '1',
                    background: on ? 'var(--key-b-on)' : 'var(--key-b)',
                    border: '2px solid var(--line)',
                    borderRadius: '0 0 6px 7px',
                    transform: `translateY(${on ? '2px' : '0px'})`,
                    touchAction: 'none',
                  }}
                />
              );
            })}
          </div>
        </section>

        <div style={{ width: '360px', flex: 'none', display: 'flex', gap: '12px' }}>
          {fx('Drive', 'driveOn', 'drive', 'Drive amount', 'amount', 2, 'var(--n1)', '2px 2px 14px 2px', '-1deg')}
          {fx('Delay', 'delayOn', 'delay', 'Delay mix', 'mix', 1, 'var(--n2)', '2px 2px 2px 14px', '0.8deg')}
          {fx('Reverb', 'reverbOn', 'reverb', 'Reverb mix', 'mix', 2, 'var(--n3)', '2px 14px 2px 2px', '-0.6deg')}
        </div>
      </div>
    </div>
  );
}
