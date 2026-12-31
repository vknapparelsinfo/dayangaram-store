import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE_NAME = 'Dayangaram';
const DEFAULT_IMAGE = '/assets/poster.webp';
const DEFAULT_IMAGE_ALT = 'Dayangaram official film merchandise artwork featuring VJ Siddhu';

const DISALLOWED_HOST_PATTERN =
  /^(?:localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$|\.(?:invalid|example|local|test)$|(?:^|\.)example\.(?:com|org|net)$/i;

export function normalizeSiteOrigin(raw) {
  const trimmed = String(raw ?? '').trim().replace(/\/+$/, '');
  if (!trimmed || /REPLACE_WITH|<|>/i.test(trimmed)) return '';
  let parsed;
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

export const STATIC_PUBLIC_ROUTES = [
  {
    path: '/',
    title: 'Dayangaram — Official Film Merchandise · VJ Siddhu',
    description:
      'Official Dayangaram film merchandise featuring VJ Siddhu. Pre-book the Fan Tee and numbered Limited Edition tee with GST included and free India delivery.',
    image: '/assets/poster.webp',
    imageAlt: 'Dayangaram title reveal poster artwork featuring VJ Siddhu',
    type: 'website',
    breadcrumb: [{ name: 'Home', path: '/' }],
  },
  {
    path: '/drop',
    title: 'The Drop — Dayangaram',
    description:
      'Shop the official Dayangaram Fan Tee and numbered Limited Edition tee featuring VJ Siddhu. Pre-booking open with free delivery across India.',
    image: '/assets/pair.webp',
    imageAlt: 'Dayangaram black Fan Tee and white Limited Edition tee side by side',
    type: 'website',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'The Drop', path: '/drop' },
    ],
  },
  {
    path: '/products/fan-tee',
    title: 'Fan Tee — Dayangaram',
    description:
      'Official Dayangaram Fan Tee featuring the halftone hand-and-watch artwork across a black cotton tee. Pre-booking with GST included and free India delivery.',
    image: '/assets/fan.webp',
    imageAlt: 'Dayangaram black Fan Tee front view',
    type: 'product',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'The Drop', path: '/drop' },
      { name: 'Fan Tee', path: '/products/fan-tee' },
    ],
  },
  {
    path: '/products/limited-edition',
    title: 'Limited Edition — Dayangaram',
    description:
      'Numbered white cotton Dayangaram Limited Edition tee with printed VJ Siddhu signature, hologram sticker, and QR certificate verification.',
    image: '/assets/limited.webp',
    imageAlt: 'Dayangaram white Limited Edition tee front view',
    type: 'product',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'The Drop', path: '/drop' },
      { name: 'Limited Edition', path: '/products/limited-edition' },
    ],
  },
  {
    path: '/film',
    title: 'The Film — Dayangaram',
    description:
      'Explore Dayangaram, written and directed by VJ Siddhu and produced by Vels Film International — watch the official teaser, title announcement, and credits.',
    image: '/assets/first.webp',
    imageAlt: 'Dayangaram first-look film poster featuring VJ Siddhu and the Adavadi gang',
    type: 'website',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'The Film', path: '/film' },
    ],
  },
  {
    path: '/gallery',
    title: 'Gallery — Dayangaram',
    description:
      'Browse official Dayangaram stills, first-look posters, halftone print details, launch moments, and behind-the-scenes frames.',
    image: '/assets/crew.webp',
    imageAlt: 'Dayangaram cast and crew behind the scenes at the Chennai launch',
    type: 'website',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Gallery', path: '/gallery' },
    ],
  },
  {
    path: '/policies/terms',
    title: 'Terms & Conditions — Dayangaram',
    description:
      'Terms and conditions for pre-booking official Dayangaram film merchandise sold by Tresora and fulfilled by VKN Apparels.',
    image: DEFAULT_IMAGE,
    imageAlt: DEFAULT_IMAGE_ALT,
    type: 'website',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Terms & Conditions', path: '/policies/terms' },
    ],
  },
  {
    path: '/policies/shipping',
    title: 'Shipping Policy — Dayangaram',
    description:
      'Free tracked delivery across India on prepaid Dayangaram film merchandise orders. Batch printing and dispatch details.',
    image: DEFAULT_IMAGE,
    imageAlt: DEFAULT_IMAGE_ALT,
    type: 'website',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Shipping Policy', path: '/policies/shipping' },
    ],
  },
  {
    path: '/policies/refund',
    title: 'Refund & Exchange Policy — Dayangaram',
    description:
      'Pre-booking cancellation, late-payment refund, and same-size exchange eligibility for damaged or misprinted Dayangaram tees.',
    image: DEFAULT_IMAGE,
    imageAlt: DEFAULT_IMAGE_ALT,
    type: 'website',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Refund & Exchange Policy', path: '/policies/refund' },
    ],
  },
  {
    path: '/policies/privacy',
    title: 'Privacy Policy — Dayangaram',
    description:
      'How Dayangaram handles delivery details, GST invoicing by Tresora, and public certificate verification privacy.',
    image: DEFAULT_IMAGE,
    imageAlt: DEFAULT_IMAGE_ALT,
    type: 'website',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Privacy Policy', path: '/policies/privacy' },
    ],
  },
  {
    path: '/contact',
    title: 'Contact & Seller Details — Dayangaram',
    description:
      'Official seller and fulfilment details for Dayangaram merchandise: Tresora, VKN Apparels, and VKN Nextgen Pvt Ltd.',
    image: DEFAULT_IMAGE,
    imageAlt: DEFAULT_IMAGE_ALT,
    type: 'website',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Contact', path: '/contact' },
    ],
  },
];

function escapeAttr(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function escapeText(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function safeJsonLd(value) {
  return JSON.stringify(value).replaceAll('<', '\\u003c');
}

function stripManagedHeadTags(html) {
  return html
    .replace(/<title>[\s\S]*?<\/title>\s*/gi, '')
    .replace(/<meta\s+(?:name="(?:description|robots|twitter:[^"]+)"|property="og:[^"]+")[^>]*>\s*/gi, '')
    .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, '')
    .replace(/<link\s+rel="(?:preload|modulepreload)"\s+data-dg-route="true"[^>]*>\s*/gi, '')
    .replace(/<script\s+id="dg-jsonld"[^>]*>[\s\S]*?<\/script>\s*/gi, '');
}

function findHomeChunkAssets(distDir) {
  const assetsDir = path.join(distDir, 'assets');
  if (!existsSync(assetsDir)) return [];
  return readdirSync(assetsDir)
    .filter((f) => /^(?:HomePage|motion|useSectionTransitions|CollectionSection|usePageMeta)-.*\.js$/i.test(f))
    .map((f) => `/assets/${f}`);
}

function buildRoutePreloads(routePath, homeChunks) {
  const tags = [];
  if (routePath === '/') {
    tags.push(
      '<link rel="preload" data-dg-route="true" href="/assets/lead.webp" as="image" media="(max-width: 860px)" fetchpriority="high" />',
      '<link rel="preload" data-dg-route="true" href="/assets/vjlight.webp" as="image" media="(min-width: 861px)" fetchpriority="high" />',
      '<link rel="preload" data-dg-route="true" href="/assets/shaka.webp" as="image" fetchpriority="high" />',
      '<link rel="preload" data-dg-route="true" href="/assets/head.webp" as="image" fetchpriority="high" />'
    );
    for (const chunk of homeChunks) {
      tags.push(`<link rel="modulepreload" data-dg-route="true" href="${escapeAttr(chunk)}" />`);
    }
  } else if (routePath === '/drop' || routePath === '/products/fan-tee') {
    tags.push(
      '<link rel="preload" data-dg-route="true" href="/assets/fan.webp" as="image" fetchpriority="high" />'
    );
  } else if (routePath === '/products/limited-edition') {
    tags.push(
      '<link rel="preload" data-dg-route="true" href="/assets/limited.webp" as="image" fetchpriority="high" />'
    );
  }
  return tags;
}

function buildHeadTags(route, origin, noIndex = false, homeChunks = []) {
  const imageUrl = origin ? `${origin}${route.image}` : route.image;
  const canonicalUrl = origin ? `${origin}${route.path}` : '';
  const tags = [
    `<title>${escapeText(route.title)}</title>`,
    `<meta name="description" content="${escapeAttr(route.description)}" />`,
    `<meta name="robots" content="${noIndex ? 'noindex, nofollow' : 'index, follow'}" />`,
    ...(!noIndex ? buildRoutePreloads(route.path, homeChunks) : []),
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:type" content="${escapeAttr(route.type)}" />`,
    `<meta property="og:title" content="${escapeAttr(route.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(route.description)}" />`,
    `<meta property="og:image" content="${escapeAttr(imageUrl)}" />`,
    `<meta property="og:image:alt" content="${escapeAttr(route.imageAlt)}" />`,
  ];

  if (canonicalUrl && !noIndex) {
    tags.push(`<meta property="og:url" content="${escapeAttr(canonicalUrl)}" />`);
    tags.push(`<link rel="canonical" href="${escapeAttr(canonicalUrl)}" />`);
  }

  tags.push(
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${escapeAttr(route.title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(route.description)}" />`,
    `<meta name="twitter:image" content="${escapeAttr(imageUrl)}" />`,
    `<meta name="twitter:image:alt" content="${escapeAttr(route.imageAlt)}" />`
  );

  // Static build-time JSON-LD intentionally omits volatile prices/stock.
  if (!noIndex) {
    const graph = [
      {
        '@type': 'Organization',
        ...(origin ? { '@id': `${origin}/#organization`, url: `${origin}/` } : {}),
        name: SITE_NAME,
        brand: { '@type': 'Brand', name: SITE_NAME },
        ...(origin ? { logo: `${origin}/assets/d.svg` } : {}),
        description:
          'Official Dayangaram film merchandise sold by Tresora and fulfilled by VKN Apparels.',
      },
      {
        '@type': 'WebSite',
        ...(origin ? { '@id': `${origin}/#website`, url: `${origin}/` } : {}),
        name: SITE_NAME,
        ...(origin ? { publisher: { '@id': `${origin}/#organization` } } : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: route.breadcrumb.map((b, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: b.name,
          ...(origin ? { item: `${origin}${b.path}` } : {}),
        })),
      },
    ];
    if (route.path === '/drop') {
      graph.push({
        '@type': 'CollectionPage',
        name: route.title,
        description: route.description,
        ...(origin ? { url: `${origin}/drop` } : {}),
      });
    }
    tags.push(
      `<script id="dg-jsonld" type="application/ld+json">${safeJsonLd({
        '@context': 'https://schema.org',
        '@graph': graph,
      })}</script>`
    );
  }

  return tags.map((line) => `    ${line}`).join('\n');
}

function injectHead(baseHtml, route, origin, noIndex = false, homeChunks = []) {
  const cleaned = stripManagedHeadTags(baseHtml);
  const block = buildHeadTags(route, origin, noIndex, homeChunks);
  return cleaned.replace(/<\/head>/i, `${block}\n  </head>`);
}

function readEnvFileSiteOrigin(projectDir) {
  for (const file of ['.env.production.local', '.env.production', '.env.local', '.env']) {
    const envPath = path.join(projectDir, file);
    if (!existsSync(envPath)) continue;
    const match = readFileSync(envPath, 'utf8').match(/^\s*VITE_SITE_ORIGIN\s*=\s*(.*)\s*$/m);
    if (match?.[1]) {
      return match[1].replace(/^['"]|['"]$/g, '').trim();
    }
  }
  return '';
}

export function generateSeoArtifacts({ distDir, siteOriginRaw }) {
  const indexPath = path.join(distDir, 'index.html');
  if (!existsSync(indexPath)) {
    throw new Error(`[dayangaram-seo] Missing ${indexPath}`);
  }
  const baseHtml = readFileSync(indexPath, 'utf8');
  const origin = normalizeSiteOrigin(siteOriginRaw);
  const homeChunks = findHomeChunkAssets(distDir);

  for (const route of STATIC_PUBLIC_ROUTES) {
    const html = injectHead(baseHtml, route, origin, false, homeChunks);
    const outPath =
      route.path === '/'
        ? indexPath
        : path.join(distDir, route.path.replace(/^\/+/, ''), 'index.html');
    mkdirSync(path.dirname(outPath), { recursive: true });
    writeFileSync(outPath, html, 'utf8');
  }

  const notFoundRoute = {
    path: '/404',
    title: 'Page not found — Dayangaram',
    description: 'The requested Dayangaram page could not be found.',
    image: DEFAULT_IMAGE,
    imageAlt: DEFAULT_IMAGE_ALT,
    type: 'website',
    breadcrumb: [],
  };
  writeFileSync(path.join(distDir, '404.html'), injectHead(baseHtml, notFoundRoute, origin, true), 'utf8');

  const sitemapPath = path.join(distDir, 'sitemap.xml');
  const robotsPath = path.join(distDir, 'robots.txt');
  const robotsBase = [
    '# Private, transactional, tracking, verification, and staff routes are excluded',
    '# from search indexing via X-Robots-Tag headers and <meta name="robots" content="noindex, nofollow">.',
    '# robots.txt is not used as access control; crawlers are allowed to fetch those headers.',
    'User-agent: *',
    'Allow: /',
  ];

  if (origin) {
    const urls = STATIC_PUBLIC_ROUTES.map(
      (r) => `  <url><loc>${escapeText(`${origin}${r.path}`)}</loc></url>`
    ).join('\n');
    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
    writeFileSync(sitemapPath, sitemap, 'utf8');
    robotsBase.push('', `Sitemap: ${origin}/sitemap.xml`);
  } else if (existsSync(sitemapPath)) {
    rmSync(sitemapPath);
  }
  writeFileSync(robotsPath, `${robotsBase.join('\n')}\n`, 'utf8');

  return {
    origin,
    routesWritten: STATIC_PUBLIC_ROUTES.length,
    sitemapGenerated: Boolean(origin),
  };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const rawOrigin = process.env.VITE_SITE_ORIGIN ?? readEnvFileSiteOrigin(frontendDir);
  const result = generateSeoArtifacts({
    distDir: path.join(frontendDir, 'dist'),
    siteOriginRaw: rawOrigin,
  });
  console.log(
    `[dayangaram-seo] Generated ${result.routesWritten} static route heads + 404.html (sitemap: ${
      result.sitemapGenerated ? result.origin : 'omitted — no verified HTTPS VITE_SITE_ORIGIN'
    })`
  );
}
