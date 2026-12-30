import React, { useRef } from 'react';
import { ASSET_PATHS, DEFAULT_PRODUCTS, FAQ_ITEMS, PARTNERS, formatMoney } from '../../config';
import { usePageMeta } from '../../hooks/usePageMeta';
import { usePublicSettings, useReducedMotion } from '../../hooks/useStoreQueries';
import { StoryStage } from '../cinematic/StoryStage';
import { useSectionTransitions } from '../cinematic/useSectionTransitions';
import { CollectionSection } from './CollectionSection';

export { CollectionSection } from './CollectionSection';

export const HomePage: React.FC = () => {
  const { data: settings } = usePublicSettings();
  const reducedMotion = useReducedMotion();
  const pageRef = useRef<HTMLDivElement>(null);
  useSectionTransitions(pageRef, reducedMotion);

  const products = settings?.products ?? DEFAULT_PRODUCTS;
  const brandName = settings?.brandName ?? 'Dayangaram';

  usePageMeta({
    title: `${brandName} — Official Film Merchandise · VJ Siddhu`,
    description:
      'Official Dayangaram film merchandise featuring VJ Siddhu. Pre-book the Fan Tee and numbered Limited Edition tee with GST included and free India delivery.',
    image: '/assets/poster.webp',
    path: '/',
    type: 'website',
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
