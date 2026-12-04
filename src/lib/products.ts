// Product page content, extracted from the design's product pages into src/data/products/<id>.json.
import type { Product } from '../site';

type Tint = 'a' | 'b' | 'e' | 'f' | 'l';

export interface ProductData {
  id: Product;
  tag: string;
  lead: string;
  /** CSS font-size of the hero heading. */
  titleSize: string;
  heroCta: string;
  face: { viewBox: string; inner: string };
  note: { bg: string; radius: string; rotate: string; tapePeach: boolean; tapeRotate: string };
  inside: Array<[string, string]>;
  lookText: string;
  lookTapes: Array<{ peach: boolean; style: string }>;
  tour: Array<{
    title: string;
    text: string;
    radius: string;
    /** Drawing for the card: an SVG, or for `screen: false` the whole picture box. */
    art: string;
    tint?: Tint;
    screenRadius?: string;
    screen?: boolean;
    note?: { bg: string; rotate: string };
  }>;
  presets?: { heading: string; items: Array<[string, string, string]> };
  banner?: { title: string; text: string };
  buy: {
    details: Array<[string, string]>;
    tint: Tint;
    rotate: string;
    tape: { peach: boolean; rotate: string };
    note: string;
    button: string;
    alt: string | null;
    foot: string;
    footIcon: string;
  };
  pair: { other: Product; text: string };
}

const files = import.meta.glob<ProductData>('../data/products/*.json', { eager: true, import: 'default' });

export const PRODUCTS: ProductData[] = Object.values(files);
