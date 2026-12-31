import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ButtonLink } from '../../components/ui/Button';
import { FAQ_ITEMS } from '../../config';
import { POLICY_NAV, ROUTES } from '../../config/navigation';
import {
  PUBLIC_SEO_ROUTES,
  buildBreadcrumbJsonLd,
  buildGraphJsonLd,
  normalizeSiteOrigin,
} from '../../config/seo';
import { usePageMeta } from '../../hooks/usePageMeta';
import { usePublicSettings } from '../../hooks/useStoreQueries';

export const PolicyPage: React.FC<{ defaultSlug?: 'terms' | 'shipping' | 'refund' | 'privacy' | 'contact' }> = ({
  defaultSlug = 'terms',
}) => {
  const { slug } = useParams();
  const { data: settings } = usePublicSettings();

  const policies = settings?.policies;
  const rawSlug = slug ?? defaultSlug;
  const activeKey =
    rawSlug === 'refund' || rawSlug === 'shipping' || rawSlug === 'privacy' || rawSlug === 'contact'
      ? rawSlug
      : 'terms';
  const active = policies?.[activeKey];
  const seoMeta = PUBLIC_SEO_ROUTES[activeKey];
  const seoOrigin = normalizeSiteOrigin(import.meta.env.VITE_SITE_ORIGIN);
  const policyJsonLd = useMemo(
    () =>
      buildGraphJsonLd([
        buildBreadcrumbJsonLd(seoOrigin, [
          { name: 'Home', path: '/' },
          { name: seoMeta.title.replace(/\s*—\s*Dayangaram$/, ''), path: seoMeta.path },
        ]),
      ]),
    [seoMeta.path, seoMeta.title, seoOrigin]
  );

  usePageMeta({
    title: seoMeta.title,
    description: seoMeta.description,
    image: seoMeta.image,
    imageAlt: seoMeta.imageAlt,
    path: seoMeta.path,
    type: seoMeta.type,
    jsonLd: policyJsonLd,
  });

  return (
    <section className="page paper">
      <div className="content">
        <h1>{active?.title ?? 'Help & policies'}</h1>
        {active && <p>{active.body}</p>}

        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', margin: '1.25rem 0' }}>
          {POLICY_NAV.map((item) => (
            <Link key={item.to} to={item.to} className="under">
              {item.label}
            </Link>
          ))}
        </div>

        <h2 style={{ marginTop: '2rem' }}>Frequently asked questions</h2>
        <div>
          {FAQ_ITEMS.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
};

export const NotFoundPage: React.FC = () => {
  usePageMeta({
    title: 'Page not found — Dayangaram',
    description: 'The requested Dayangaram page could not be found.',
    path: '/404',
    noIndex: true,
  });

  return (
    <section className="page paper">
      <div className="content">
        <h1>Page not found</h1>
        <p>The page you are looking for does not exist or has moved.</p>
        <div className="buyActions" style={{ marginTop: '1rem' }}>
          <ButtonLink variant="dark" to={ROUTES.home}>
            Home
          </ButtonLink>
          <ButtonLink variant="outline" to={ROUTES.track}>
            Track order
          </ButtonLink>
          <ButtonLink variant="outline" to={ROUTES.verify()}>
            Verify a tee
          </ButtonLink>
        </div>
      </div>
    </section>
  );
};
