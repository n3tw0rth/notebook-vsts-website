import type { NoteEvent } from './theory';

// Standard MIDI file export: type 0, PPQ 480. Chords and bass on channel 1, melody on channel 2.

const PPQ = 480;
const TICKS_PER_STEP = PPQ / 4; // one step = a 16th note

interface MidiMessage {
  tick: number;
  on: boolean;
  ch: number;
  note: number;
  vel: number;
}

function varLen(n: number): number[] {
  const b = [n & 0x7f];
  n >>>= 7;
  while (n) {
    b.unshift((n & 0x7f) | 0x80);
    n >>>= 7;
  }
  return b;
}

export function midiFile(events: NoteEvent[], bpm: number): Uint8Array<ArrayBuffer> {
  const T = (steps: number) => Math.max(0, Math.round(steps * TICKS_PER_STEP));
  const msgs: MidiMessage[] = [];
  for (const e of events) {
    const ch = e.part === 'melody' ? 1 : 0;
    const on = T(e.step + e.off);
    const off = Math.max(on + 1, T(e.step + e.off + e.dur));
    msgs.push({ tick: on, on: true, ch, note: e.note, vel: Math.max(1, Math.round(Math.min(1, e.vel) * 110)) });
    msgs.push({ tick: off, on: false, ch, note: e.note, vel: 0 });
  }
  // Note-offs first when they share a tick with note-ons, so repeated notes retrigger cleanly.
  msgs.sort((a, b) => a.tick - b.tick || Number(a.on) - Number(b.on));

  const usPerQuarter = Math.round(60000000 / bpm);
  const trk = [0, 0xff, 0x51, 0x03, (usPerQuarter >> 16) & 255, (usPerQuarter >> 8) & 255, usPerQuarter & 255];
  let last = 0;
  for (const m of msgs) {
    trk.push(...varLen(m.tick - last));
    last = m.tick;
    trk.push((m.on ? 0x90 : 0x80) | m.ch, m.note & 127, m.vel & 127);
  }
  trk.push(0, 0xff, 0x2f, 0x00);

  const L = trk.length;
  const head = [
    0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, (PPQ >> 8) & 255, PPQ & 255,
    0x4d, 0x54, 0x72, 0x6b, (L >>> 24) & 255, (L >>> 16) & 255, (L >>> 8) & 255, L & 255,
  ];
  return new Uint8Array(head.concat(trk));
}

/** Hand the file to the browser as a download. Returns a short status message. */
export function downloadFile(bytes: Uint8Array<ArrayBuffer>, filename: string, type: string): string {
  try {
    const href = URL.createObjectURL(new Blob([bytes], { type }));
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 4000);
    return `saved ${filename}`;
  } catch {
    return 'export blocked here';
  }
}
