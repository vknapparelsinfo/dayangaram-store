import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ButtonLink } from '../../components/ui/Button';
import { FAQ_ITEMS } from '../../config';
import { POLICY_NAV, ROUTES } from '../../config/navigation';
import { usePublicSettings } from '../../hooks/useStoreQueries';

export const PolicyPage: React.FC = () => {
  const { slug = 'terms' } = useParams();
  const { data: settings } = usePublicSettings();

  const policies = settings?.policies;
  const activeKey =
    slug === 'refund' || slug === 'shipping' || slug === 'privacy' || slug === 'contact'
      ? slug
      : 'terms';
  const active = policies?.[activeKey];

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

export const NotFoundPage: React.FC = () => (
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
