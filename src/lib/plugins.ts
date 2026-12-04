// The plugins, in the order the site lists them, with their screenshots (light + dark).
// The site shows plugins only as these screenshots: see CLAUDE.md.
import type { ImageMetadata } from 'astro';
import mochiLight from '../assets/shots/mochi-light.png';
import mochiDark from '../assets/shots/mochi-dark.png';
import daifukuLight from '../assets/shots/daifuku-light.png';
import daifukuDark from '../assets/shots/daifuku-dark.png';
import kinakoLight from '../assets/shots/kinako-light.png';
import kinakoDark from '../assets/shots/kinako-dark.png';
import dangoLight from '../assets/shots/dango-light.png';
import dangoDark from '../assets/shots/dango-dark.png';
import konpeitoLight from '../assets/shots/konpeito-light.png';
import konpeitoDark from '../assets/shots/konpeito-dark.png';
import warabiLight from '../assets/shots/warabi-light.png';
import warabiDark from '../assets/shots/warabi-dark.png';
import tteokbokkiLight from '../assets/shots/tteokbokki-light.png';
import tteokbokkiDark from '../assets/shots/tteokbokki-dark.png';
import kakigoriLight from '../assets/shots/kakigori-light.png';
import kakigoriDark from '../assets/shots/kakigori-dark.png';
import type { Product } from '../site';

export interface Plugin {
  id: Product;
  /** Card colour: tint-a, tint-b, … in site.css. */
  tint: 'a' | 'b' | 'e' | 'f' | 'l';
  sub: string;
  /** Face colour on the home page tabs. */
  fill: string;
  /** One line under the home page preview. */
  hint: string;
  /** Alt text for the screenshot. */
  alt: string;
  shot: { light: ImageMetadata; dark: ImageMetadata };
}

export const PLUGINS: Plugin[] = [
  {
    id: 'mochi',
    tint: 'a',
    sub: 'pastel synth',
    fill: '#FFC2D6',
    hint: 'Filter pad · two oscillators · envelope · LFO · keys · sticky-note effects',
    alt: 'The mochi synth interface: filter pad, oscillators, envelope, LFO, keyboard and effects',
    shot: { light: mochiLight, dark: mochiDark },
  },
  {
    id: 'daifuku',
    tint: 'b',
    sub: 'chords & melodies',
    fill: '#CFE6FF',
    hint: 'Key & scale · progression · piano roll · rhythm · melody · .mid export',
    alt: 'The daifuku interface: key and scale, progression, piano roll, rhythm, melody and export',
    shot: { light: daifukuLight, dark: daifukuDark },
  },
  {
    id: 'kinako',
    tint: 'l',
    sub: 'pitch correction',
    fill: '#F2DCA8',
    hint: 'Pitch graph · key & notes · tuning · voice · vibrato · tuner',
    alt: 'The kinako interface: pitch graph, key and notes, tuning, voice, vibrato and tuner',
    shot: { light: kinakoLight, dark: kinakoDark },
  },
  {
    id: 'dango',
    tint: 'e',
    sub: 'drum machine',
    fill: '#B9E4B0',
    hint: 'Steps · velocity, chance & ratchet · patterns A to D · pads · groove',
    alt: 'The dango interface: step sequencer, pattern slots, sound pads and groove controls',
    shot: { light: dangoLight, dark: dangoDark },
  },
  {
    id: 'konpeito',
    tint: 'f',
    sub: 'seed synth',
    fill: '#FFE08A',
    hint: 'Seeds · macros · peek · mutate · blend · keys',
    alt: 'The konpeito interface: seed number, macros, peek, mutate, blend and keyboard',
    shot: { light: konpeitoLight, dark: konpeitoDark },
  },
  {
    id: 'warabi',
    tint: 'b',
    sub: 'formula shaper',
    fill: '#E8E0FF',
    hint: 'Shape · formula · trigger · knobs · scope',
    alt: 'The warabi interface: shape editor, formula, trigger, knobs and scope',
    shot: { light: warabiLight, dark: warabiDark },
  },
  {
    id: 'tteokbokki',
    tint: 'a',
    sub: 'wobble bass',
    fill: '#FF6F5E',
    hint: 'Wobble · source · growl filter · dirt stack · sub · pitch · keys',
    alt: 'The tteokbokki interface: wobble shape, source, growl filter, dirt stack, sub, pitch and keyboard',
    shot: { light: tteokbokkiLight, dark: tteokbokkiDark },
  },
  {
    id: 'kakigori',
    tint: 'b',
    sub: 'spectrum analyzer',
    fill: '#C3B0FF',
    hint: 'Spectrum · target curves · snapshots · spectrogram · stereo · loudness',
    alt: 'The kakigori interface: spectrum, spectrogram, stereo scope and loudness meters',
    shot: { light: kakigoriLight, dark: kakigoriDark },
  },
];

export function plugin(id: Product): Plugin {
  const p = PLUGINS.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown plugin: ${id}`);
  return p;
}

export const windowLabel = (p: Plugin) => `${p.id} · ${p.sub}`;
