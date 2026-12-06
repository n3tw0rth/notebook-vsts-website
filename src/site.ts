// Every placeholder on the site lives here.

export type Product = 'mochi' | 'daifuku' | 'mitsu' | 'dango' | 'konpeito' | 'warabi' | 'wasabi' | 'kakigori';
export type Page = 'home' | Product;

export const site = {
  name: 'notebook vsts',
  description:
    'Eight hand-drawn VST3 plugins: a pastel synth, a chord writer, a vocal tuner, a drum machine, a seed synth, a volume shaper, a wobble bass and a spectrum analyzer.',
  company: 'Ceymmetric',

  formats: 'VST3',
  systems: 'macOS and Windows',
  systemsShort: 'macOS and Windows',
  daws: 'FL Studio',
  download: 'Installer and checksum not yet available',
  latency: 'low-latency mode for singing live, or studio mode for smoother tuning',

  // Launch prices in USD, one-time.
  prices: {
    mochi: '$10',
    daifuku: '$19',
    mitsu: '$15',
    dango: '$15',
    konpeito: 'free',
    warabi: '$10',
    wasabi: '$12',
    kakigori: 'free',
    all: '$49',
  },
  // Normal prices, shown struck through next to the launch prices. Free plugins have none.
  listPrices: {
    mochi: '$15',
    daifuku: '$29',
    mitsu: '$24',
    dango: '$24',
    warabi: '$15',
    wasabi: '$19',
    all: '$69',
  } as Partial<Record<Product | 'all', string>>,
  savings: {
    all: '$32',
  },

  // Checkout URLs. While one is empty, its buy buttons show a disabled "coming soon" (BuyButton).
  // For the free plugins these are download links.
  checkout: {
    mochi: '',
    daifuku: '',
    mitsu: '',
    dango: '',
    konpeito: '',
    warabi: '',
    wasabi: '',
    kakigori: '',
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
