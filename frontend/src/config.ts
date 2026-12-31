import type { ProductMeta, ProductSlug, SizeCode } from './types/domain';

const rawApiOrigin = ((import.meta.env.VITE_API_ORIGIN as string | undefined) ?? '').trim();

const resolvedApiMode: 'mock' | 'live' =
  import.meta.env.VITE_API_MODE === 'live'
    ? 'live'
    : import.meta.env.VITE_API_MODE === 'mock'
    ? 'mock'
    : import.meta.env.DEV
    ? 'mock'
    : 'live';

export const ENV = {
  apiMode: resolvedApiMode,
  apiModeExplicit:
    import.meta.env.VITE_API_MODE === 'mock' || import.meta.env.VITE_API_MODE === 'live',
  apiOrigin: rawApiOrigin,
  supabaseUrl: (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '',
  supabaseAnonKey: (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '',
  razorpayKeyId: (import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined) ?? '',
  turnstileSiteKey: (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) ?? '',
  sentryDsn: ((import.meta.env.VITE_SENTRY_DSN as string | undefined) ?? '').trim(),
  sentryEnvironment:
    ((import.meta.env.VITE_SENTRY_ENVIRONMENT as string | undefined) ?? '').trim() ||
    (import.meta.env.PROD ? 'production' : 'development'),
  sentryRelease: ((import.meta.env.VITE_SENTRY_RELEASE as string | undefined) ?? '').trim(),
  sentryTracesSampleRate:
    (import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE as string | undefined) ?? '0.05',
  demoMode: import.meta.env.VITE_DEMO_MODE === 'true',
} as const;

export const SIZES: SizeCode[] = ['S', 'M', 'L', 'XL', 'XXL'];

export const ASSET_PATHS = {
  apparel: '/assets/apparel.webp',
  back: '/assets/back.webp',
  cast: '/assets/cast.webp',
  crew: '/assets/crew.webp',
  d: '/assets/d.svg',
  drop: '/assets/drop.webm',
  fan: '/assets/fan.webp',
  first: '/assets/first.webp',
  firstSmall: '/assets/first-small.webp',
  firstThumb: '/assets/thumbs/first-thumb.webp',
  firstThumb3x: '/assets/thumbs/first-thumb-3x.webp',
  grain: '/assets/grain.svg',
  head: '/assets/head.webp',
  introMp3: '/assets/intro.mp3',
  launch: '/assets/launch.webp',
  lead: '/assets/lead.webp',
  leadThumb: '/assets/thumbs/lead-thumb.webp',
  limited: '/assets/limited.webp',
  next: '/assets/next.webp',
  pair: '/assets/pair.webp',
  poster: '/assets/poster.webp',
  shaka: '/assets/shaka.webp',
  shakaThumb: '/assets/thumbs/shaka-thumb.webp',
  sid: '/assets/sid.webp',
  tresora: '/assets/tresora.webp',
  vels: '/assets/vels.webp',
  vjlight: '/assets/vjlight.webp',
  vlogs: '/assets/vlogs.webp',
  weave: '/assets/weave.webp',
  weaveThumb: '/assets/thumbs/weave-thumb.webp',
} as const;

export const DEFAULT_PRODUCTS: Record<ProductSlug, ProductMeta> = {
  'fan-tee': {
    id: 'fan-tee',
    legacyKey: 'fan',
    name: 'Fan Tee',
    pricePaise: 49900,
    cap: 14000,
    perPhoneLimit: null,
    royaltyPercent: 15,
    color: 'Black',
    material: 'Cotton',
    description:
      'The film’s hand-and-watch artwork in a halftone print, with the Dayangaram title across the chest and a plain black back.',
    sizes: SIZES,
    extras: [],
    images: [ASSET_PATHS.fan, ASSET_PATHS.back, ASSET_PATHS.weave],
  },
  'limited-edition': {
    id: 'limited-edition',
    legacyKey: 'limited',
    name: 'Limited Edition',
    pricePaise: 89900,
    cap: 1000,
    perPhoneLimit: 1,
    royaltyPercent: 20,
    color: 'White',
    material: 'Cotton',
    description:
      'A numbered white tee with a printed signature, hologram sticker and QR certificate. One piece per mobile number.',
    sizes: SIZES,
    extras: ['Numbered piece', 'Printed signature', 'Hologram with secret QR'],
    images: [ASSET_PATHS.limited, ASSET_PATHS.limited, ASSET_PATHS.weave],
  },
};

export const FILMS = [
  { id: 'WClCQbWnnvQ', title: 'Official teaser', channel: 'Vels Music International' },
  { id: 'NKitkaIi7vY', title: 'Title announcement', channel: 'Vels Film International' },
] as const;

export const PARTNERS = [
  { key: 'vels' as const, name: 'Vels Film International' },
  { key: 'vlogs' as const, name: 'VJ Siddhu Vlogs' },
  { key: 'tresora' as const, name: 'Tresora' },
  { key: 'apparel' as const, name: 'VKN Apparels' },
  { key: 'next' as const, name: 'VKN Nextgen' },
];

export const FAQ_ITEMS: Array<[string, string]> = [
  [
    'How does pre-booking work?',
    'Pick a tee and your size, then check out as a guest. Printing starts once bookings close. All tees ship together after packing.',
  ],
  [
    'What makes the Limited Edition different?',
    'Each of the 1,000 white tees carries its own number, a printed signature and a hologram with a QR code. Scan it to check the certificate. Each mobile number can book one.',
  ],
  [
    'How do I choose my size?',
    'Lay a tee you like flat and measure from armpit to armpit. Double that number and compare it with the chest measurement in the size guide on each product page.',
  ],
  [
    'Where do you ship?',
    'Free delivery across India. Orders are prepaid. International delivery and cash on delivery are unavailable.',
  ],
  [
    'Can I exchange a tee?',
    'Damaged or misprinted shirts are eligible for exchange in the same size. Check the size chart before booking.',
  ],
];

export const GALLERY_FRAMES: Array<{ key: keyof typeof ASSET_PATHS; name: string; desc: string }> = [
  { key: 'sid', name: 'VJ Siddhu', desc: 'Dayangaram' },
  { key: 'first', name: 'First look', desc: 'The Adavadi gang' },
  { key: 'poster', name: 'Title reveal', desc: 'The hand and the watch' },
  { key: 'weave', name: 'Print detail', desc: 'Halftone concept' },
  { key: 'fan', name: 'Fan Tee', desc: 'The halftone print' },
  { key: 'limited', name: 'Limited Edition', desc: 'Numbered white tee' },
  { key: 'launch', name: 'First clap', desc: 'Dayangaram · Chennai' },
  { key: 'crew', name: 'Behind the scenes', desc: 'The team at the launch' },
];

export const formatMoney = (moneyOrPaise: { amountPaise: number; currency?: string } | number): string => {
  const paise = typeof moneyOrPaise === 'number' ? moneyOrPaise : moneyOrPaise.amountPaise;
  const rupees = paise / 100;
  return '₹' + rupees.toLocaleString('en-IN', { maximumFractionDigits: 2 });
};

export const formatSerial = (n: number | string): string => String(n).padStart(4, '0');

export const formatIstDateTime = (iso: string): string => {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Kolkata',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
};
