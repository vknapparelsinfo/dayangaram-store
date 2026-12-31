import React, { useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { ASSET_PATHS, DEFAULT_PRODUCTS, FAQ_ITEMS, PARTNERS, formatMoney } from '../../config';
import {
  PUBLIC_SEO_ROUTES,
  buildGraphJsonLd,
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
  normalizeSiteOrigin,
} from '../../config/seo';
import { usePageMeta } from '../../hooks/usePageMeta';
import { usePublicSettings, useReducedMotion } from '../../hooks/useStoreQueries';
import { StoryStage } from '../cinematic/StoryStage';
import { useSectionTransitions } from '../cinematic/useSectionTransitions';
import { CollectionSection } from './CollectionSection';

export { CollectionSection } from './CollectionSection';

export const HomePage: React.FC = () => {
  const location = useLocation();
  const { data: settings } = usePublicSettings();
  const reducedMotion = useReducedMotion();
  const pageRef = useRef<HTMLDivElement>(null);
  useSectionTransitions(pageRef, reducedMotion);

  // Ensure cross-route /#shop navigation lands on #shop after lazy HomePage mounts.
  useEffect(() => {
    if (location.hash !== '#shop') return;
    const target = document.getElementById('shop');
    if (!target) return;
    const timer = window.setTimeout(() => {
      target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [location.hash, reducedMotion]);

  const products = settings?.products ?? DEFAULT_PRODUCTS;
  const brandName = settings?.brandName ?? 'Dayangaram';
  const seoOrigin = normalizeSiteOrigin(import.meta.env.VITE_SITE_ORIGIN);
  const homeJsonLd = useMemo(
    () =>
      buildGraphJsonLd([
        buildOrganizationJsonLd(seoOrigin),
        buildWebSiteJsonLd(seoOrigin),
      ]),
    [seoOrigin]
  );

  usePageMeta({
    title: `${brandName} — Official Film Merchandise · VJ Siddhu`,
    description: PUBLIC_SEO_ROUTES.home.description,
    image: PUBLIC_SEO_ROUTES.home.image,
    imageAlt: PUBLIC_SEO_ROUTES.home.imageAlt,
    path: PUBLIC_SEO_ROUTES.home.path,
    type: PUBLIC_SEO_ROUTES.home.type,
    jsonLd: homeJsonLd,
  });

  const marqueeTags = [
    'DAYANGARAM',
    'VJ SIDDHU',
    'ADAVADI GANG',
    `FAN TEE ${formatMoney(products['fan-tee'].pricePaise)}`,
    `LIMITED EDITION ${formatMoney(products['limited-edition'].pricePaise)}`,
    `${products['limited-edition'].cap.toLocaleString('en-IN')} NUMBERED PIECES`,
    'VELS FILM INTERNATIONAL',
  ];

  return (
    <div ref={pageRef} className="dg-home-flow">
      <StoryStage />
      <div className="dg-marquee-shell">
        <div className="marqueeBand" aria-hidden="true">
          <div className="marqueeTrack">
            {[...marqueeTags, ...marqueeTags].map((tag, i) => (
              <span className="marqueeItem" key={`${tag}-${i}`}>
                {tag}
                <i />
              </span>
            ))}
          </div>
        </div>
      </div>

      <CollectionSection />

      <section className="pad faq">
        <h2>Pre-booking</h2>
        <div>
          {FAQ_ITEMS.map(([q, a]) => (
            <div key={q} className="dg-faq-row">
              <details className="dg-faq-item">
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
              <span className="dg-faq-rule" aria-hidden="true" />
            </div>
          ))}
        </div>
      </section>

      <section className="partners">
        <div className="meta">Brought to you by</div>
        <div>
          {PARTNERS.map((p) => (
            <img key={p.key} src={ASSET_PATHS[p.key]} alt={p.name} loading="lazy" />
          ))}
        </div>
      </section>
    </div>
  );
};
