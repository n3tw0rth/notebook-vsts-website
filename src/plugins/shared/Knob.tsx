import { useRef } from 'preact/hooks';

// A hand-drawn knob. Drag up/down (shift = fine), arrow keys, Home/End, double-click to reset.
// value is 0..1; onChange receives an unclamped number, the owner clamps it.

interface KnobProps {
  value: number;
  aria: string;
  display: string;
  onChange: (v: number) => void;
  onReset: () => void;
  /** 1 = yellow arc, 2 = pink arc */
  arc?: 1 | 2;
}

const TICKS = 'M11.9 40.1 L9 43 M6 26 L2 26 M11.9 11.9 L9 9 M26 6 L26 2 M40.1 11.9 L43 9 M46 26 L50 26 M40.1 40.1 L43 43';

export function KnobButton({ value, aria, display, onChange, onReset, arc = 1 }: KnobProps) {
  const drag = useRef<{ y: number; v: number } | null>(null);

  return (
    <button
      type="button"
      role="slider"
      class="pk-knob"
      aria-label={aria}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      aria-valuetext={display}
      onPointerDown={(e) => {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Capture can fail for synthetic events; dragging still works while over the knob.
        }
        drag.current = { y: e.clientY, v: value };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (d) onChange(d.v + (d.y - e.clientY) / (e.shiftKey ? 700 : 180));
      }}
      onPointerUp={() => {
        drag.current = null;
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 0.01 : 0.04;
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') onChange(value + step);
        else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') onChange(value - step);
        else if (e.key === 'Home') onChange(0);
        else if (e.key === 'End') onChange(1);
        else return;
        e.preventDefault();
      }}
      onDblClick={onReset}>
      <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
        <circle
          cx="26"
          cy="26"
          r="18"
          fill="none"
          stroke-width="7"
          pathLength={100}
          stroke-dasharray={`${(value * 75).toFixed(2)} 100`}
          transform="rotate(135 26 26)"
          style={{ stroke: arc === 2 ? 'var(--arc2)' : 'var(--arc1)' }}
        />
        <path d={TICKS} fill="none" stroke-width="2" stroke-linecap="round" style={{ stroke: 'var(--line)' }} />
      </svg>
      <span class="pk-knob-cap" style={{ transform: `rotate(${(-135 + value * 270).toFixed(1)}deg)` }} />
    </button>
  );
}

/** Knob with its label and value printed underneath. */
export function Knob(props: KnobProps & { label: string }) {
  return (
    <div class="pk-knob-cell">
      <KnobButton {...props} />
      <span class="pk-t15">{props.label}</span>
      <span class="pk-t13">{props.display}</span>
    </div>
  );
}

/** Knob with its label and value to the left (header knobs). */
export function SideKnob(props: KnobProps & { label: string; gap?: number }) {
  return (
    <div class="pk-row" style={{ gap: `${props.gap ?? 8}px` }}>
      <div class="pk-knob-label">
        <span>{props.label}</span>
        <span class="pk-t13">{props.display}</span>
      </div>
      <KnobButton {...props} />
    </div>
  );
}
