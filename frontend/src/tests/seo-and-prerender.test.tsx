import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { generateSeoArtifacts, STATIC_PUBLIC_ROUTES } from '../../build/prerenderSeo.mjs';
import vercel from '../../vercel.json';
import { DEFAULT_PRODUCTS } from '../config';
import {
  buildFilmVideosJsonLd,
  buildProductJsonLd,
  mapOfferAvailability,
  normalizeSiteOrigin,
} from '../config/seo';
import { ProductDetailPage } from '../features/catalog/ProductDetailPage';
import { PolicyPage } from '../features/catalog/PolicyPages';
import { renderWithProviders } from './testUtils';

const tempDirs: string[] = [];

function createTempDist(): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'dg-seo-test-'));
  tempDirs.push(dir);
  writeFileSync(
    path.join(dir, 'index.html'),
    '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" /><title>Base</title><meta name="description" content="Base" /><meta property="og:title" content="Base" /></head><body><div id="root"></div><script type="module" src="/assets/index.js"></script></body></html>',
    'utf8'
  );
  return dir;
}

afterEach(() => {
  while (tempDirs.length) {
    rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('SEO configuration & JSON-LD helpers', () => {
  it('accepts only verified public HTTPS origins', () => {
    expect(normalizeSiteOrigin('https://store.dayangaram.in/')).toBe('https://store.dayangaram.in');
    for (const bad of [
      '',
      'http://store.dayangaram.in',
      'https://localhost:5173',
      'https://127.0.0.1:4173',
      'https://REPLACE_WITH_PRODUCTION_DOMAIN',
      'https://api.example.test',
      'https://user@store.dayangaram.in',
      'https://store.dayangaram.in?x=1',
      'https://store.dayangaram.in/shop',
    ]) {
      expect(normalizeSiteOrigin(bad), bad).toBe('');
    }
  });

  it('maps product Offer availability across every store phase', () => {
    expect(mapOfferAvailability('OPEN', false)).toBe('https://schema.org/PreOrder');
    expect(mapOfferAvailability('COMING_SOON', false)).toBe('https://schema.org/PreOrder');
    expect(mapOfferAvailability('CLOSED', false)).toBe('https://schema.org/Discontinued');
    expect(mapOfferAvailability('ALL_SOLD_OUT', false)).toBe('https://schema.org/OutOfStock');
    expect(mapOfferAvailability('OPEN', true)).toBe('https://schema.org/OutOfStock');
  });

  it('builds factual Product and VideoObject JSON-LD without fake ratings or dates', () => {
    const prod = buildProductJsonLd({
      origin: 'https://store.dayangaram.in',
      brandName: 'Dayangaram',
      slug: 'limited-edition',
      product: DEFAULT_PRODUCTS['limited-edition'],
      phase: 'OPEN',
      soldOut: false,
    });
    expect(prod.aggregateRating).toBeUndefined();
    expect(prod.review).toBeUndefined();
    expect((prod.offers as Record<string, unknown>).price).toBe('899.00');
    expect((prod.offers as Record<string, unknown>).priceCurrency).toBe('INR');
    expect((prod.offers as Record<string, unknown>).url).toBe(
      'https://store.dayangaram.in/products/limited-edition'
    );

    const videos = buildFilmVideosJsonLd();
    expect(videos.length).toBe(2);
    for (const v of videos) {
      expect(v.uploadDate).toBeUndefined();
      expect(v.duration).toBeUndefined();
      expect(String(v.embedUrl)).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\//);
    }
  });
});

describe('Build-time static head & sitemap generator', () => {
  it('omits sitemap and Sitemap directive when VITE_SITE_ORIGIN is missing or invalid', () => {
    const dir = createTempDist();
    writeFileSync(path.join(dir, 'sitemap.xml'), '<stale/>', 'utf8');

    const res = generateSeoArtifacts({ distDir: dir, siteOriginRaw: 'http://localhost:4173' });
    expect(res.sitemapGenerated).toBe(false);
    expect(existsSync(path.join(dir, 'sitemap.xml'))).toBe(false);
    expect(readFileSync(path.join(dir, 'robots.txt'), 'utf8')).not.toContain('Sitemap:');
    expect(readFileSync(path.join(dir, '404.html'), 'utf8')).toContain('noindex, nofollow');

    const fanHtml = readFileSync(path.join(dir, 'products', 'fan-tee', 'index.html'), 'utf8');
    expect(fanHtml.match(/<title>/gi)?.length).toBe(1);
    expect(fanHtml.match(/meta name="description"/gi)?.length).toBe(1);
    expect(fanHtml).not.toContain('priceCurrency');
  });

  it('generates canonical public-only sitemap.xml and absolute OG tags for verified HTTPS origin', () => {
    const dir = createTempDist();
    const origin = 'https://store.dayangaram.in';
    const res = generateSeoArtifacts({ distDir: dir, siteOriginRaw: `${origin}/` });
    expect(res.sitemapGenerated).toBe(true);
    expect(res.routesWritten).toBe(STATIC_PUBLIC_ROUTES.length);

    const sitemap = readFileSync(path.join(dir, 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain(`<loc>${origin}/products/fan-tee</loc>`);
    expect(sitemap).toContain(`<loc>${origin}/products/limited-edition</loc>`);
    expect(sitemap).not.toMatch(/\/(track|verify|cart|checkout|payment|confirmation|orders|waiting-room|staff)/);
    expect(readFileSync(path.join(dir, 'robots.txt'), 'utf8')).toContain(`Sitemap: ${origin}/sitemap.xml`);

    const dropHtml = readFileSync(path.join(dir, 'drop', 'index.html'), 'utf8');
    expect(dropHtml).toContain(`content="${origin}/assets/pair.webp"`);
    expect(dropHtml).toContain(`href="${origin}/drop"`);
    expect(dropHtml).toContain('property="og:image:alt"');
  });

  it('preserves CSP headers and adds X-Robots-Tag noindex for private routes in vercel.json', () => {
    const globalHeaders = vercel.headers.find((r) => r.source === '/(.*)')!.headers;
    expect(globalHeaders.some((h) => h.key === 'Content-Security-Policy')).toBe(true);
    expect(globalHeaders.some((h) => h.key === 'Content-Security-Policy-Report-Only')).toBe(true);
    const noIndexRule = vercel.headers.find((r) => r.headers.some((h) => h.key === 'X-Robots-Tag'));
    expect(noIndexRule).toBeDefined();
    expect(noIndexRule?.headers[0].value).toBe('noindex, nofollow');
    for (const seg of ['staff', 'cart', 'checkout', 'waiting-room', 'payment', 'confirmation', 'orders', 'track', 'verify']) {
      expect(noIndexRule?.source).toContain(seg);
    }
  });
});

describe('Route canonicalization & contact policy fix', () => {
  const LocationProbe = () => {
    const loc = useLocation();
    return <span data-testid="loc">{loc.pathname}</span>;
  };

  it('redirects /products/fan and /products/limited aliases to canonical URLs', async () => {
    renderWithProviders(
      <>
        <LocationProbe />
        <Routes>
          <Route path="/products/:slug" element={<ProductDetailPage />} />
        </Routes>
      </>,
      { route: '/products/fan', path: '*' }
    );
    expect(await screen.findByTestId('loc')).toHaveTextContent('/products/fan-tee');
  });

  it('renders Contact & Seller Details on /contact instead of Terms', async () => {
    renderWithProviders(<PolicyPage defaultSlug="contact" />, { route: '/contact', path: '/contact' });
    expect(await screen.findByRole('heading', { name: /Contact & Seller Details/i })).toBeVisible();
  });
});
