// Every placeholder on the site lives here. Values in [BRACKETS] still need real content.

export type Page = 'home' | 'mochi' | 'daifuku';

export const site = {
  name: 'notebook vsts',
  description:
    'mochi is a soft, pastel synth. daifuku writes chords and melodies for you. Two hand-drawn VST plugins with light and dark themes.',
  studio: '[STUDIO NAME]',

  formats: '[FORMATS]',
  systems: '[macOS / Windows versions]',
  daws: '[DAW LIST]',
  trialTerms: '[TRIAL TERMS]',
  licenseTerms: '[LICENSE TERMS — computers per license, activation, transfers]',
  updatesPolicy: '[UPDATES POLICY]',
  paymentProvider: '[PAYMENT PROVIDER]',
  refundPolicy: '[REFUND POLICY]',
  download: '[SIGNED INSTALLER · SHA-256 CHECKSUM]',

  prices: {
    mochi: '[PRICE]',
    daifuku: '[PRICE]',
    bundle: '[BUNDLE PRICE]',
  },

  // Checkout URLs. While empty, buy buttons link to the pricing section of the page.
  checkout: {
    mochi: '',
    daifuku: '',
    bundle: '',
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
