import React, { useRef } from 'react';
import { FAQ_ITEMS } from '../../config';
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
  usePageMeta({
    title: `The Drop — ${brandName}`,
    description:
      'Shop the official Dayangaram Fan Tee and numbered Limited Edition tee. Pre-booking open with free delivery across India.',
    image: '/assets/pair.webp',
    path: '/drop',
    type: 'website',
  });

  return (
    <div ref={pageRef} className="dg-drop-flow">
      <CollectionSection headingLevel="h1" />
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
