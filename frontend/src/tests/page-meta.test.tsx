import React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { usePageMeta, type PageMetaOptions } from '../hooks/usePageMeta';

const MetaHarness: React.FC<PageMetaOptions> = (props) => {
  usePageMeta(props);
  return null;
};

describe('usePageMeta', () => {
  it('writes title, OG, Twitter, canonical, and JSON-LD metadata and cleans up JSON-LD on unmount', () => {
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: 'Dayangaram Limited Edition',
      offers: { '@type': 'Offer', priceCurrency: 'INR', price: '899.00' },
    };

    const { unmount } = render(
      <MetaHarness
        title="Limited Edition — Dayangaram"
        description="Numbered white cotton tee."
        image="/assets/limited.webp"
        path="/products/limited-edition"
        type="product"
        jsonLd={jsonLd}
      />
    );

    expect(document.title).toBe('Limited Edition — Dayangaram');
    expect(document.head.querySelector('meta[property="og:type"]')?.getAttribute('content')).toBe(
      'product'
    );
    expect(document.head.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe(
      'Limited Edition — Dayangaram'
    );
    expect(document.head.querySelector('meta[property="og:image"]')?.getAttribute('content')).toContain(
      '/assets/limited.webp'
    );
    expect(
      document.head.querySelector('meta[name="twitter:card"]')?.getAttribute('content')
    ).toBe('summary_large_image');
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toContain(
      '/products/limited-edition'
    );

    const script = document.getElementById('dg-jsonld');
    expect(script).not.toBeNull();
    expect(JSON.parse(script?.textContent ?? '{}')).toEqual(jsonLd);

    unmount();
    expect(document.getElementById('dg-jsonld')).toBeNull();
  });

  it('sets noindex robots tag and resolves relative JSON-LD image URLs', () => {
    render(
      <MetaHarness
        title="Checkout — Dayangaram"
        description="Private checkout flow."
        image="/assets/fan.webp"
        path="/checkout"
        noIndex
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: 'Fan Tee',
          image: '/assets/fan.webp',
        }}
      />
    );
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex, nofollow'
    );
    const ld = JSON.parse(document.getElementById('dg-jsonld')?.textContent ?? '{}');
    expect(ld.image).toMatch(/^https?:\/\/.+\/assets\/fan\.webp$/);
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.head.querySelector('meta[property="og:url"]')).toBeNull();
  });

  it('deduplicates pre-existing meta and canonical tags and sets alt descriptions', () => {
    const dupMeta = document.createElement('meta');
    dupMeta.setAttribute('name', 'description');
    dupMeta.setAttribute('content', 'stale');
    document.head.appendChild(dupMeta);

    const dupCanonical = document.createElement('link');
    dupCanonical.setAttribute('rel', 'canonical');
    dupCanonical.setAttribute('href', 'https://old.example/x');
    document.head.appendChild(dupCanonical);

    render(
      <MetaHarness
        title="The Drop — Dayangaram"
        description="Fresh description"
        image="/assets/pair.webp"
        imageAlt="Both tees side by side"
        path="/drop?utm=ignored#top"
      />
    );

    expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toMatch(
      /\/drop$/
    );
    expect(document.head.querySelector('meta[property="og:image:alt"]')?.getAttribute('content')).toBe(
      'Both tees side by side'
    );
    expect(document.head.querySelector('meta[name="twitter:image:alt"]')?.getAttribute('content')).toBe(
      'Both tees side by side'
    );
  });
});
