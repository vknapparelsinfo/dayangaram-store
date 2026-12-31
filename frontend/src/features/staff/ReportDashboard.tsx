import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Download, X } from 'lucide-react';
import { formatIstDateTime, formatMoney } from '../../config';
import { usePublicSettings, usePublicStock } from '../../hooks/useStoreQueries';
import type { StaffOrderRow, StaffOverview } from '../../types/domain';
import { Cities, Metrics, Products, SizeMatrix, Trend } from './SalesPanels';
import { OrderDesk, OrderDetails, OrderItem, type Selection } from './OrderDesk';
import {
  downloadCsv,
  filterOrders,
  hasCompleteHistory,
  inPeriod,
  num,
  paymentFilters,
  pct,
  periodReport,
  restrictRows,
  stages,
} from './report';

const sections = ['Overview', 'Orders', 'Inventory', 'Payments', 'Store activity', 'Controls'];
const colors = ['#ffb91d', '#e66c3c', '#5386c6', '#22966b'];
type View = { ov: StaffOverview; rows: StaffOrderRow[]; film: boolean; children?: ReactNode };
type Panel = 'cities' | 'products' | 'payout' | StaffOrderRow;

function Dialog({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div>
        <div className="row">
          <h2>{title}</h2>
          <button type="button" aria-label="Close" onClick={close}>
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

function Payout({ ov, expand }: { ov: StaffOverview; expand?: () => void }) {
  const { royaltyPaise: royalty, tdsPaise: tax } = ov;
  const net = royalty != null && tax != null ? royalty - tax : null;
  return (
    <section className="card payout">
      <div className="row">
        <h2>Team payout</h2>
        {expand && (
          <button type="button" className="link" onClick={expand}>
            Breakdown
          </button>
        )}
      </div>
      <p className="money">{net == null ? 'Pending' : formatMoney(net)}</p>
      <small>Full drop · after TDS</small>
      {net != null && royalty != null && royalty > 0 && (
        <div className="stack">
          <div style={{ width: `${pct(net, royalty)}%`, background: 'var(--gold)' }} />
        </div>
      )}
      <div className="row entry">
        Royalty earned <strong>{royalty == null ? 'Pending' : formatMoney(royalty)}</strong>
      </div>
      <div className="row entry">
        TDS <strong>{tax == null ? 'Pending' : formatMoney(tax)}</strong>
      </div>
      {!expand && (
        <>
          <div className="row entry">
            Fan Tee sold <b>{num(ov.fanSold)}</b>
          </div>
          <div className="row entry">
            Limited Edition sold <b>{num(ov.limitedSold)}</b>
          </div>
        </>
      )}
    </section>
  );
}

function Activity({ ov }: { ov: StaffOverview }) {
  const stock = usePublicStock(),
    settings = usePublicSettings();
  return (
    <div className="grid thirds">
      <section className="card">
        <h2>Store health</h2>
        <p className="money">{num(ov.liveTraffic)}</p>
        <small>Visitors online</small>
        <div className="row entry">
          Service{' '}
          <b className={ov.siteHealth === 'healthy' ? 'tag green' : 'tag red'}>{ov.siteHealth}</b>
        </div>
        <div className="row entry">
          Store phase <b>{stock.data?.phase ?? 'Unavailable'}</b>
        </div>
        <div className="row entry">
          Waiting room{' '}
          <b>{settings.data ? (settings.data.queueEnabled ? 'Enabled' : 'Off') : 'Unavailable'}</b>
        </div>
      </section>
      <section className="card">
        <h2>Production</h2>
        <p className="money">{ov.printedTodayPieces ?? '—'}</p>
        <small>Printed today</small>
        <div className="row entry">
          Daily target <b>{ov.dailyTargetPieces ?? '—'}</b>
        </div>
        <div className="row entry">
          Packed today <b>{ov.packedTodayPieces ?? '—'}</b>
        </div>
        <div className="row entry">
          Dispatched orders <b>{num(ov.dispatchedOrders)}</b>
        </div>
      </section>
      <Cities ov={ov} />
    </div>
  );
}

export function ReportDashboard({ ov: base, rows: source, film, children }: View) {
  const { data: settings } = usePublicSettings();
  const [section, setSection] = useState('Overview');
  const [days, setDays] = useState(0);
  const [selection, setSelection] = useState<Selection>({ filter: film ? 'Paid' : 'All orders' });
  const [panel, setPanel] = useState<Panel | null>(null);
  const all = useMemo(() => restrictRows(source, film), [source, film]);
  const canFilter = useMemo(() => hasCompleteHistory(base, all), [base, all]);
  const range = canFilter ? days : 0;
  const rows = useMemo(() => inPeriod(all, base.asOf, range), [all, base.asOf, range]);
  const ov = useMemo(() => periodReport(base, rows, range), [base, rows, range]);
  const counts = stages.map((s) => filterOrders(rows, s).length);
  const paid = filterOrders(rows, 'Paid');
  function go(to: string) {
    setPanel(null);
    setSection(to);
    if (to === 'Orders') setSelection({ filter: film ? 'Paid' : 'All orders' });
    window.scrollTo(0, 0);
  }
  function browse(next: Selection) {
    go('Orders');
    setSelection(next);
  }
  function exportSummary() {
    downloadCsv(film ? 'vj-team' : 'operations', [
      ['Day', 'T-shirts sold', 'Orders'],
      ...ov.dailyTrend.map((d) => [d.date, d.pieces, d.orders]),
      [],
      ['Product', 'Units', 'Remaining (full drop)'],
      ['Fan Tee', ov.fanSold, Math.max(0, base.fanCap - base.fanSold)],
      ['Limited Edition', ov.limitedSold, Math.max(0, base.limitedCap - base.limitedSold)],
      [],
      ['Full drop', 'INR'],
      ['Royalty', base.royaltyPaise == null ? '' : base.royaltyPaise / 100],
      ['TDS', base.tdsPaise == null ? '' : base.tdsPaise / 100],
      ...(!film ? [['Gross sales', base.grossRevenuePaise / 100]] : []),
    ]);
  }
  const journey = (
    <section className="card flow">
      <div className="row">
        <h2>Order journey</h2>
        <span className="tag green">{pct(counts[3], paid.length)}% delivered</span>
      </div>
      <div className="stack">
        {counts.map((n, i) => (
          <div
            key={stages[i]}
            style={{ width: `${paid.length ? (n * 100) / paid.length : 0}%`, background: colors[i] }}
          />
        ))}
      </div>
      {stages.map((name, i) => (
        <button type="button" key={name} className="listing" onClick={() => browse({ filter: name })}>
          <span>
            <i className="dot" style={{ background: colors[i] }} />
            {name}
          </span>
          <b>{num(counts[i])}</b>
        </button>
      ))}
      {ov.paidOrders !== paid.length && <small>Based on {num(paid.length)} loaded paid orders.</small>}
    </section>
  );
  const payout = <Payout ov={base} expand={() => setPanel('payout')} />;
  const products = <Products ov={ov} browse={browse} settings={settings} />;
  const stock = <Products ov={base} browse={browse} settings={settings} stock />;
  const trend = <Trend ov={ov} openCities={() => setPanel('cities')} />;
  const alerts = (
    <section className="card alerts">
      <div className="row">
        <h2>Needs attention</h2>
        <button type="button" className="link" onClick={() => go('Payments')}>
          Payments
        </button>
      </div>
      {[stages[0], ...paymentFilters].map((key, i) => (
        <button
          type="button"
          key={key}
          className={['', 'amber', 'red', 'blue', '', ''][i]}
          onClick={() => browse({ filter: key })}
        >
          <span>{key}</span>
          <b>{num(filterOrders(rows, key).length)}</b>
        </button>
      ))}
    </section>
  );
  return (
    <div className={film ? 'report team' : 'report ops'}>
      <div className="row top">
        <div>
          <h1>{film ? 'VJ Team · Drop overview' : 'Store operations'}</h1>
          <small>
            {film ? 'View only' : 'Super admin'} · {formatIstDateTime(base.asOf)} IST
          </small>
        </div>
        <div className="flex">
          {canFilter && (
            <select aria-label="Sales period" value={range} onChange={(e) => setDays(+e.target.value)}>
              <option value={0}>Full drop</option>
              <option value={7}>Last 7 days</option>
              <option value={3}>Last 3 days</option>
              <option value={1}>Today</option>
            </select>
          )}
          <button type="button" className="dark" onClick={exportSummary}>
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>
      <div className="sections tabs">
        {(film ? sections.slice(0, 2) : sections).map((s) => (
          <button type="button" key={s} aria-pressed={section === s} onClick={() => go(s)}>
            {s}
          </button>
        ))}
      </div>
      {section === 'Overview' && (
        <>
          <Metrics
            ov={ov}
            base={base}
            film={film}
            browse={browse}
            showMoney={() => (film ? setPanel('payout') : go('Payments'))}
            showProducts={() => setPanel('products')}
          />
          <div className="grid split">
            {trend}
            {film ? products : alerts}
          </div>
          <div className="grid thirds">
            {film ? (
              <section className="card">
                <div className="row">
                  <h2>Recent orders</h2>
                  <button type="button" className="link" onClick={() => go('Orders')}>
                    View all
                  </button>
                </div>
                {paid.slice(0, 4).map((o) => (
                  <OrderItem key={o.orderId} order={o} film onOpen={() => setPanel(o)} />
                ))}
                {!paid.length && <p className="sub">No paid orders yet.</p>}
              </section>
            ) : (
              stock
            )}
            {journey}
            {film ? payout : <Cities ov={ov} />}
          </div>
        </>
      )}
      {section === 'Orders' && (
        <OrderDesk key={range} rows={rows} film={film} initial={selection} open={setPanel} />
      )}
      {!film && section === 'Inventory' && (
        <>
          <div className="grid split">
            <SizeMatrix ov={ov} browse={browse} />
            {products}
          </div>
          <div className="grid half">
            {stock}
            <Cities ov={ov} />
          </div>
        </>
      )}
      {!film && section === 'Payments' && (
        <>
          <div className="grid split">
            {trend}
            <section className="card">
              <div className="row">
                <h2>Payment status</h2>
                <b className="tag green">{base.paymentSuccessRate}% success · full drop</b>
              </div>
              {['Paid', ...paymentFilters].map((filter) => {
                const items = filterOrders(rows, filter);
                return (
                  <button type="button" key={filter} className="listing entry" onClick={() => browse({ filter })}>
                    <span>
                      {filter} · {num(items.length)}
                    </span>
                    <b>{formatMoney(items.reduce((n, o) => n + o.totalPaise, 0))}</b>
                  </button>
                );
              })}
            </section>
          </div>
          <div className="grid half">
            {payout}
            <section className="card">
              <h2>Sales breakdown</h2>
              <div className="row entry">
                Gross sales <b>{formatMoney(ov.grossRevenuePaise)}</b>
              </div>
              <div className="row entry">
                Average paid order{' '}
                <b>
                  {ov.paidOrders ? formatMoney(Math.round(ov.grossRevenuePaise / ov.paidOrders)) : '—'}
                </b>
              </div>
              <div className="row entry">
                Invoiced · full drop <b>{num(base.invoicedOrders)}</b>
              </div>
            </section>
          </div>
        </>
      )}
      {!film && section === 'Store activity' && <Activity ov={base} />}
      {!film && section === 'Controls' && children}
      {panel && (
        <Dialog
          title={
            panel === 'products'
              ? 'T-shirts sold'
              : panel === 'cities'
                ? 'Sales by city'
                : panel === 'payout'
                  ? 'Royalty statement'
                  : film
                    ? 'Order details'
                    : panel.orderId
          }
          close={() => setPanel(null)}
        >
          {panel === 'products' ? (
            products
          ) : panel === 'cities' ? (
            <Cities ov={ov} />
          ) : panel === 'payout' ? (
            <Payout ov={base} />
          ) : (
            <OrderDetails film={film} order={panel} />
          )}
        </Dialog>
      )}
    </div>
  );
}
