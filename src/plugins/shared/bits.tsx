import type { ComponentChildren } from 'preact';

// Small shared pieces of the plugin UIs.

export const SUN =
  'M16.5 12 A4.5 4.5 0 1 1 7.5 12 A4.5 4.5 0 1 1 16.5 12 Z M12 2 V4.5 M12 19.5 V22 M2 12 H4.5 M19.5 12 H22 M4.9 4.9 L6.7 6.7 M17.3 17.3 L19.1 19.1 M4.9 19.1 L6.7 17.3 M17.3 6.7 L19.1 4.9';
export const MOON = 'M20 14.5 A8.5 8.5 0 1 1 9.5 4 A7 7 0 0 0 20 14.5 Z';

export function Icon({ d, size, sw = 2.2, vb = 24 }: { d: string; size: number; sw?: number; vb?: number }) {
  return (
    <svg width={size} height={size} viewBox={`0 0 ${vb} ${vb}`} aria-hidden="true">
      <path d={d} fill="none" stroke-width={sw} stroke-linecap="round" stroke-linejoin="round" style={{ stroke: 'var(--line)' }} />
    </svg>
  );
}

export const CHEVRON_L = 'M15 5 L8 12 L15 19';
export const CHEVRON_R = 'M9 5 L16 12 L9 19';
export const MINUS = 'M6 12 H18';
export const PLUS = 'M6 12 H18 M12 6 V18';

/** Hand-drawn tick box; the tick shows when the parent .pk-tick is pressed. */
export function TickBox({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden="true">
      <path d="M3 4 L19 3 L19.5 19 L3.5 19.5 Z" stroke-width="2" stroke-linejoin="round" style={{ fill: 'var(--sheet)', stroke: 'var(--line)' }} />
      <path class="tick" d="M6 11 L10 16 L20 3" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style={{ stroke: 'var(--line)' }} />
    </svg>
  );
}

export function Dice() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 5 L19 4 L20 19 L5 20 Z" stroke-width="2" stroke-linejoin="round" style={{ fill: 'var(--sheet)', stroke: 'var(--line)' }} />
      <circle cx="9" cy="9" r="1.6" style={{ fill: 'var(--line)' }} />
      <circle cx="15" cy="15" r="1.6" style={{ fill: 'var(--line)' }} />
      <circle cx="12" cy="12" r="1.6" style={{ fill: 'var(--line)' }} />
    </svg>
  );
}

export function Tape({ style, peach }: { style: Record<string, string>; peach?: boolean }) {
  return <span aria-hidden="true" class={peach ? 'pk-tape pk-tape--peach' : 'pk-tape'} style={style} />;
}

/** An option chip; highlighted and tilted when pressed. */
export function Chip(props: {
  pressed: boolean;
  onClick: () => void;
  aria?: string;
  style?: Record<string, string>;
  children: ComponentChildren;
}) {
  return (
    <button type="button" class="pk-chip" aria-label={props.aria} aria-pressed={props.pressed} onClick={props.onClick} style={props.style}>
      {props.children}
    </button>
  );
}

export const WAVE_ICONS = {
  sine: 'M2 8 C 5 0, 9 0, 12 8 S 19 16, 22 8',
  triangle: 'M2 12 L7 4 L12 12 L17 4 L22 12',
  sawtooth: 'M2 13 L11 3 L11 13 L20 3 L20 13',
  square: 'M2 12 L2 4 L9 4 L9 12 L16 12 L16 4 L22 4',
} as const;

export function WaveIcon({ d }: { d: string }) {
  return (
    <svg width="24" height="16" viewBox="0 0 24 16" aria-hidden="true">
      <path d={d} fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style={{ stroke: 'var(--line)' }} />
    </svg>
  );
}

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
