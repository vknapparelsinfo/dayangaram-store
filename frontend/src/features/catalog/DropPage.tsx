import React, { useMemo, useRef } from 'react';
import { FAQ_ITEMS } from '../../config';
import {
  PUBLIC_SEO_ROUTES,
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildGraphJsonLd,
  normalizeSiteOrigin,
} from '../../config/seo';
import { usePageMeta } from '../../hooks/usePageMeta';
import { usePublicSettings, useReducedMotion } from '../../hooks/useStoreQueries';
import { useSectionTransitions } from '../cinematic/useSectionTransitions';
import { CollectionSection } from './CollectionSection';

export const DropPage: React.FC = () => {
  const { data: settings } = usePublicSettings();
  const reducedMotion = useReducedMotion();
  const pageRef = useRef<HTMLDivElement>(null);
  useSectionTransitions(pageRef, reducedMotion);

  const brandName = settings?.brandName ?? 'Dayangaram';
  const seoOrigin = normalizeSiteOrigin(import.meta.env.VITE_SITE_ORIGIN);
  const dropJsonLd = useMemo(
    () =>
      buildGraphJsonLd([
        buildCollectionPageJsonLd(seoOrigin, PUBLIC_SEO_ROUTES.drop.description),
        buildBreadcrumbJsonLd(seoOrigin, [
          { name: 'Home', path: '/' },
          { name: 'The Drop', path: '/drop' },
        ]),
      ]),
    [seoOrigin]
  );

  usePageMeta({
    title: `The Drop — ${brandName}`,
    description: PUBLIC_SEO_ROUTES.drop.description,
    image: PUBLIC_SEO_ROUTES.drop.image,
    imageAlt: PUBLIC_SEO_ROUTES.drop.imageAlt,
    path: PUBLIC_SEO_ROUTES.drop.path,
    type: PUBLIC_SEO_ROUTES.drop.type,
    jsonLd: dropJsonLd,
  });

  return (
    <div ref={pageRef} className="dg-drop-flow">
      <CollectionSection headingLevel="h1" eagerImages />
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
    </div>
  );
};
