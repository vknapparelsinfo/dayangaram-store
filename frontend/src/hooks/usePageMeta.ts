import { useEffect } from 'react';

export interface PageMetaOptions {
  title: string;
  description: string;
  image?: string;
  path?: string;
  type?: 'website' | 'product';
  noIndex?: boolean;
  jsonLd?: Record<string, unknown>;
}

function upsertMeta(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
}

export function usePageMeta({
  title,
  description,
  image = '/assets/poster.webp',
  path,
  type = 'website',
  noIndex = false,
  jsonLd,
}: PageMetaOptions) {
  useEffect(() => {
    document.title = title;
    const configuredSiteOrigin = ((import.meta.env.VITE_SITE_ORIGIN as string | undefined) ?? '')
      .trim()
      .replace(/\/+$/, '');
    const origin =
      configuredSiteOrigin || (typeof window !== 'undefined' ? window.location.origin : '');
    const absImage = image.startsWith('http') ? image : `${origin}${image}`;
    const canonicalUrl = path
      ? `${origin}${path}`
      : typeof window !== 'undefined'
      ? window.location.href
      : '';

    upsertMeta('meta[name="description"]', { name: 'description', content: description });
    upsertMeta('meta[name="robots"]', {
      name: 'robots',
      content: noIndex ? 'noindex, nofollow' : 'index, follow',
    });
    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: type });
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title });
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: description });
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: absImage });
    if (canonicalUrl) {
      upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl });
      let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'canonical';
        document.head.appendChild(link);
      }
      link.href = canonicalUrl;
    }

    upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title });
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description });
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: absImage });

    const normalizedJsonLd =
      jsonLd && typeof jsonLd.image === 'string' && !jsonLd.image.startsWith('http')
        ? { ...jsonLd, image: `${origin}${jsonLd.image}` }
        : jsonLd;

    const ldId = 'dg-jsonld';
    let scriptEl = document.getElementById(ldId) as HTMLScriptElement | null;
    if (normalizedJsonLd) {
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.id = ldId;
        scriptEl.type = 'application/ld+json';
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = JSON.stringify(normalizedJsonLd);
    } else if (scriptEl) {
      scriptEl.remove();
    }

    return () => {
      const existing = document.getElementById(ldId);
      if (existing && jsonLd) existing.remove();
    };
  }, [title, description, image, path, type, noIndex, jsonLd]);
}
