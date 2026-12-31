import type { ProductMeta, ProductSlug, StorePhase } from '../types/domain';
import { FILMS } from '../config';

export const SITE_NAME = 'Dayangaram';
export const DEFAULT_OG_IMAGE = '/assets/poster.webp';
export const DEFAULT_OG_IMAGE_ALT = 'Dayangaram official film merchandise artwork featuring VJ Siddhu';

export interface RouteSeoMeta {
  path: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  type: 'website' | 'product';
  noIndex?: boolean;
}

const DISALLOWED_HOST_PATTERN =
  /^(?:localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$|\.(?:invalid|example|local|test)$|(?:^|\.)example\.(?:com|org|net)$/i;

/**
 * Accepts only a verified public HTTPS origin (no credentials, query, hash,
 * localhost, or placeholder hosts). Returns '' otherwise so no fake or local
 * domain is ever published in canonical tags, Open Graph URLs, or sitemaps.
 */
export function normalizeSiteOrigin(raw?: string): string {
  const trimmed = (raw ?? '').trim().replace(/\/+$/, '');
  if (!trimmed || /REPLACE_WITH|<|>/i.test(trimmed)) return '';
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return '';
  }
  if (parsed.protocol !== 'https:') return '';
  if (parsed.username || parsed.password || parsed.search || parsed.hash) return '';
  if (parsed.pathname !== '/' && parsed.pathname !== '') return '';
  if (DISALLOWED_HOST_PATTERN.test(parsed.hostname)) return '';
  return parsed.origin;
}

export function cleanCanonicalPath(path?: string): string {
  const raw = (path ?? '/').split(/[?#]/)[0] || '/';
  return raw.startsWith('/') ? raw : `/${raw}`;
}

export function resolveAbsoluteUrl(origin: string, pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const clean = cleanCanonicalPath(pathOrUrl);
  return origin ? `${origin}${clean}` : clean;
}

export const PUBLIC_SEO_ROUTES = {
  home: {
    path: '/',
    title: 'Dayangaram — Official Film Merchandise · VJ Siddhu',
    description:
      'Official Dayangaram film merchandise featuring VJ Siddhu. Pre-book the Fan Tee and numbered Limited Edition tee with GST included and free India delivery.',
    image: '/assets/poster.webp',
    imageAlt: 'Dayangaram title reveal poster artwork featuring VJ Siddhu',
    type: 'website',
  },
  drop: {
    path: '/drop',
    title: 'The Drop — Dayangaram',
    description:
      'Shop the official Dayangaram Fan Tee and numbered Limited Edition tee featuring VJ Siddhu. Pre-booking open with free delivery across India.',
    image: '/assets/pair.webp',
    imageAlt: 'Dayangaram black Fan Tee and white Limited Edition tee side by side',
    type: 'website',
  },
  fanTee: {
    path: '/products/fan-tee',
    title: 'Fan Tee — Dayangaram',
    description:
      'Official Dayangaram Fan Tee featuring the halftone hand-and-watch artwork across a black cotton tee. Pre-booking with GST included and free India delivery.',
    image: '/assets/fan.webp',
    imageAlt: 'Dayangaram black Fan Tee front view',
    type: 'product',
  },
  limitedEdition: {
    path: '/products/limited-edition',
    title: 'Limited Edition — Dayangaram',
    description:
      'Numbered white cotton Dayangaram Limited Edition tee with printed VJ Siddhu signature, hologram sticker, and QR certificate verification.',
    image: '/assets/limited.webp',
    imageAlt: 'Dayangaram white Limited Edition tee front view',
    type: 'product',
  },
  film: {
    path: '/film',
    title: 'The Film — Dayangaram',
    description:
      'Explore Dayangaram, written and directed by VJ Siddhu and produced by Vels Film International — watch the official teaser, title announcement, and credits.',
    image: '/assets/first.webp',
    imageAlt: 'Dayangaram first-look film poster featuring VJ Siddhu and the Adavadi gang',
    type: 'website',
  },
  gallery: {
    path: '/gallery',
    title: 'Gallery — Dayangaram',
    description:
      'Browse official Dayangaram stills, first-look posters, halftone print details, launch moments, and behind-the-scenes frames.',
    image: '/assets/crew.webp',
    imageAlt: 'Dayangaram cast and crew behind the scenes at the Chennai launch',
    type: 'website',
  },
  terms: {
    path: '/policies/terms',
    title: 'Terms & Conditions — Dayangaram',
    description:
      'Terms and conditions for pre-booking official Dayangaram film merchandise sold by Tresora and fulfilled by VKN Apparels.',
    image: DEFAULT_OG_IMAGE,
    imageAlt: DEFAULT_OG_IMAGE_ALT,
    type: 'website',
  },
  shipping: {
    path: '/policies/shipping',
    title: 'Shipping Policy — Dayangaram',
    description:
      'Free tracked delivery across India on prepaid Dayangaram film merchandise orders. Batch printing and dispatch details.',
    image: DEFAULT_OG_IMAGE,
    imageAlt: DEFAULT_OG_IMAGE_ALT,
    type: 'website',
  },
  refund: {
    path: '/policies/refund',
    title: 'Refund & Exchange Policy — Dayangaram',
    description:
      'Pre-booking cancellation, late-payment refund, and same-size exchange eligibility for damaged or misprinted Dayangaram tees.',
    image: DEFAULT_OG_IMAGE,
    imageAlt: DEFAULT_OG_IMAGE_ALT,
    type: 'website',
  },
  privacy: {
    path: '/policies/privacy',
    title: 'Privacy Policy — Dayangaram',
    description:
      'How Dayangaram handles delivery details, GST invoicing by Tresora, and public certificate verification privacy.',
    image: DEFAULT_OG_IMAGE,
    imageAlt: DEFAULT_OG_IMAGE_ALT,
    type: 'website',
  },
  contact: {
    path: '/contact',
    title: 'Contact & Seller Details — Dayangaram',
    description:
      'Official seller and fulfilment details for Dayangaram merchandise: Tresora, VKN Apparels, and VKN Nextgen Pvt Ltd.',
    image: DEFAULT_OG_IMAGE,
    imageAlt: DEFAULT_OG_IMAGE_ALT,
    type: 'website',
  },
} as const satisfies Record<string, RouteSeoMeta>;

export function buildOrganizationJsonLd(origin: string): Record<string, unknown> {
  return {
    '@type': 'Organization',
    ...(origin ? { '@id': `${origin}/#organization`, url: `${origin}/` } : {}),
    name: SITE_NAME,
    brand: {
      '@type': 'Brand',
      name: SITE_NAME,
    },
    ...(origin ? { logo: resolveAbsoluteUrl(origin, '/assets/d.svg') } : {}),
    description:
      'Official Dayangaram film merchandise sold by Tresora and fulfilled by VKN Apparels.',
  };
}

export function buildWebSiteJsonLd(origin: string): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    ...(origin ? { '@id': `${origin}/#website`, url: `${origin}/` } : {}),
    name: SITE_NAME,
    ...(origin ? { publisher: { '@id': `${origin}/#organization` } } : {}),
  };
}

export function buildBreadcrumbJsonLd(
  origin: string,
  items: ReadonlyArray<{ name: string; path: string }>
): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      ...(origin ? { item: resolveAbsoluteUrl(origin, item.path) } : {}),
    })),
  };
}

export function mapOfferAvailability(phase: StorePhase, soldOut?: boolean): string {
  if (phase === 'CLOSED') return 'https://schema.org/Discontinued';
  if (phase === 'ALL_SOLD_OUT' || soldOut) return 'https://schema.org/OutOfStock';
  return 'https://schema.org/PreOrder';
}

export function buildProductJsonLd(params: {
  origin: string;
  brandName: string;
  slug: ProductSlug;
  product: ProductMeta;
  phase: StorePhase;
  soldOut?: boolean;
}): Record<string, unknown> {
  const { origin, brandName, slug, product, phase, soldOut } = params;
  const canonicalPath = `/products/${slug}`;
  const productUrl = origin ? resolveAbsoluteUrl(origin, canonicalPath) : undefined;
  const image = resolveAbsoluteUrl(origin, product.images[0] ?? DEFAULT_OG_IMAGE);
  const availability = mapOfferAvailability(phase, soldOut);

  return {
    '@type': 'Product',
    name: `${brandName} ${product.name}`,
    description: product.description,
    image,
    sku: slug,
    color: product.color,
    material: product.material,
    brand: {
      '@type': 'Brand',
      name: brandName,
    },
    offers: {
      '@type': 'Offer',
      ...(productUrl ? { url: productUrl } : {}),
      priceCurrency: 'INR',
      price: (product.pricePaise / 100).toFixed(2),
      availability,
      seller: {
        '@type': 'Organization',
        name: 'Tresora',
      },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: '0',
          currency: 'INR',
        },
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: 'IN',
        },
      },
    },
  };
}

export function buildCollectionPageJsonLd(
  origin: string,
  description: string
): Record<string, unknown> {
  return {
    '@type': 'CollectionPage',
    name: `The Drop — ${SITE_NAME}`,
    description,
    ...(origin ? { url: resolveAbsoluteUrl(origin, '/drop') } : {}),
  };
}

/**
 * Only verified fields from FILMS are emitted; unverified uploadDate and
 * duration values are intentionally omitted rather than invented.
 */
export function buildFilmVideosJsonLd(): Array<Record<string, unknown>> {
  return FILMS.map((film) => ({
    '@type': 'VideoObject',
    name: `Dayangaram — ${film.title}`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${film.id}`,
    url: `https://www.youtube.com/watch?v=${film.id}`,
    publisher: {
      '@type': 'Organization',
      name: film.channel,
    },
  }));
}

export function buildGraphJsonLd(
  items: Array<Record<string, unknown> | null | undefined>
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': items.filter((item): item is Record<string, unknown> => Boolean(item)),
  };
}
