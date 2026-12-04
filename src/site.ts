// Every placeholder on the site lives here. Values in [BRACKETS] still need real content.

export type Product = 'mochi' | 'daifuku' | 'kinako' | 'dango' | 'konpeito' | 'warabi' | 'tteokbokki' | 'kakigori';
export type Page = 'home' | Product;

export const site = {
  name: 'notebook vsts',
  description:
    'Eight hand-drawn VST3 plugins: a pastel synth, a chord writer, a vocal tuner, a drum machine, a seed synth, a volume shaper, a wobble bass and a spectrum analyzer.',
  company: 'Ceymmetric',

  formats: 'VST3',
  systems: '[macOS / Windows versions]',
  systemsShort: '[macOS / Windows]',
  daws: '[DAW LIST]',
  download: '[SIGNED INSTALLER · SHA-256 CHECKSUM]',
  latency: '[LATENCY, e.g. low enough to track live?]',

  // One-time prices in USD.
  prices: {
    mochi: '$5',
    daifuku: '$10',
    kinako: '$10',
    dango: 'free',
    konpeito: '$5',
    warabi: 'free',
    tteokbokki: '$5',
    kakigori: 'free',
    pair: '$12',
    all: '$20',
  },
  savings: {
    pair: '$3',
    all: '$5',
  },

  // Checkout URLs. While empty, buy buttons link to the pricing section of the page.
  // For the free plugins these are download links.
  checkout: {
    mochi: '',
    daifuku: '',
    kinako: '',
    dango: '',
    konpeito: '',
    warabi: '',
    tteokbokki: '',
    kakigori: '',
    pair: '',
    all: '',
  },

  // URL that receives the newsletter form as a POST (form field: "email").
  // While empty, the form tells visitors that sign-up is not connected yet.
  newsletterEndpoint: '',

  links: {
    support: '#',
    privacy: '#',
    terms: '#',
  },
} as const;
