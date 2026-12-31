import { useEffect } from 'react';
import {
  DEFAULT_OG_IMAGE,
  DEFAULT_OG_IMAGE_ALT,
  SITE_NAME,
  cleanCanonicalPath,
  normalizeSiteOrigin,
  resolveAbsoluteUrl,
} from '../config/seo';

export interface PageMetaOptions {
  title: string;
  description: string;
  image?: string;
  imageAlt?: string;
  path?: string;
  type?: 'website' | 'product';
  noIndex?: boolean;
  jsonLd?: Record<string, unknown>;
}

function upsertMeta(selector: string, attrs: Record<string, string>) {
  const matches = Array.from(document.head.querySelectorAll<HTMLMetaElement>(selector));
  const el = matches[0] ?? document.createElement('meta');
  // Deduplicate any stale tags that might exist after navigation.
  for (let i = 1; i < matches.length; i += 1) {
    matches[i].remove();
  }
  if (!el.parentNode) {
    document.head.appendChild(el);
  }
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
}

function upsertCanonical(href: string | null) {
  const matches = Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel="canonical"]'));
  for (let i = 1; i < matches.length; i += 1) {
    matches[i].remove();
  }
  if (!href) {
    matches[0]?.remove();
    return;
  }
  const link = matches[0] ?? document.createElement('link');
  link.rel = 'canonical';
  link.href = href;
  if (!link.parentNode) {
    document.head.appendChild(link);
  }
}

function normalizeJsonLdImages(node: unknown, origin: string): unknown {
  if (Array.isArray(node)) {
    return node.map((item) => normalizeJsonLdImages(item, origin));
  }
  if (node && typeof node === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      if ((k === 'image' || k === 'logo') && typeof v === 'string' && !/^https?:\/\//i.test(v)) {
        out[k] = resolveAbsoluteUrl(origin, v);
      } else {
        out[k] = normalizeJsonLdImages(v, origin);
      }
    }
    return out;
  }
  return node;
}

export function usePageMeta({
  title,
  description,
  image = DEFAULT_OG_IMAGE,
  imageAlt = DEFAULT_OG_IMAGE_ALT,
  path,
  type = 'website',
  noIndex = false,
  jsonLd,
}: PageMetaOptions) {
  useEffect(() => {
    document.title = title;
    const configuredSiteOrigin = normalizeSiteOrigin(import.meta.env.VITE_SITE_ORIGIN);
    const runtimeOrigin = typeof window !== 'undefined' ? window.location.origin : '';
    const origin = configuredSiteOrigin || runtimeOrigin;
    const absImage = resolveAbsoluteUrl(origin, image);
    const normalizedPath = path
      ? cleanCanonicalPath(path)
      : typeof window !== 'undefined'
      ? cleanCanonicalPath(window.location.pathname)
      : '/';
    const canonicalUrl = origin && !noIndex ? `${origin}${normalizedPath}` : '';

    upsertMeta('meta[name="description"]', { name: 'description', content: description });
    upsertMeta('meta[name="robots"]', {
      name: 'robots',
      content: noIndex ? 'noindex, nofollow' : 'index, follow',
    });
    upsertMeta('meta[property="og:site_name"]', {
      property: 'og:site_name',
      content: SITE_NAME,
    });
    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: type });
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title });
    upsertMeta('meta[property="og:description"]', {
      property: 'og:description',
      content: description,
    });
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: absImage });
    upsertMeta('meta[property="og:image:alt"]', {
      property: 'og:image:alt',
      content: imageAlt,
    });
    if (canonicalUrl) {
      upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl });
      upsertCanonical(canonicalUrl);
    } else {
      document.head.querySelector('meta[property="og:url"]')?.remove();
      upsertCanonical(null);
    }

    upsertMeta('meta[name="twitter:card"]', {
      name: 'twitter:card',
      content: 'summary_large_image',
    });
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title });
    upsertMeta('meta[name="twitter:description"]', {
      name: 'twitter:description',
      content: description,
    });
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: absImage });
    upsertMeta('meta[name="twitter:image:alt"]', {
      name: 'twitter:image:alt',
      content: imageAlt,
    });

    const normalizedJsonLd = jsonLd ? normalizeJsonLdImages(jsonLd, origin) : null;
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
  }, [title, description, image, imageAlt, path, type, noIndex, jsonLd]);
}
