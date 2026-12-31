import { useState } from 'react';
import { AreaChart, Area, CartesianGrid, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';
import { Box, Shirt, ShoppingBag, Wallet } from 'lucide-react';
import { ASSET_PATHS, DEFAULT_PRODUCTS, formatMoney } from '../../config';
import type { StaffOverview, ProductSlug, PublicSettings } from '../../types/domain';
import { formatDay, num, pct } from './report';
import type { Selection } from './OrderDesk';

type Report = { ov: StaffOverview };
type Browse = { browse: (selection: Selection) => void };
const products = ['fan-tee', 'limited-edition'] as const;
export function Track({
  value,
  total,
  color = 'var(--gold)',
}: {
  value: number;
  total: number;
  color?: string;
}) {
  return (
    <div className="sales-track">
      <div style={{ width: `${Math.min(100, Math.max(0, pct(value, total)))}%`, background: color }} />
    </div>
  );
}
function Spark({ points, color }: { points: number[]; color: string }) {
  const max = Math.max(...points, 1);
  if (points.length < 2) return null;
  return (
    <svg className="spark" aria-hidden="true" viewBox="0 0 100 36">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2.6"
        strokeLinejoin="round"
        points={points
          .map((v, i) => `${(i * 98) / (points.length - 1) + 1},${34 - (32 * v) / max}`)
          .join(' ')}
      />
    </svg>
  );
}
export function Metrics({
  ov,
  base,
  film,
  browse,
  showMoney,
  showProducts,
}: Report &
  Browse & { base: StaffOverview; film: boolean; showMoney: () => void; showProducts: () => void }) {
  const sold = pct(base.limitedSold, base.limitedCap);
  return (
    <div className="grid kpis">
      <button type="button" className="card metric spotlight" onClick={showMoney}>
        <span className="flex">
          <Wallet size={18} />
          {film ? 'Royalty · full drop' : 'Gross sales'}
        </span>
        <b>
          {film
            ? base.royaltyPaise == null
              ? 'Pending'
              : formatMoney(base.royaltyPaise)
            : formatMoney(ov.grossRevenuePaise)}
        </b>
        <small>{film ? 'View breakdown' : 'Payment summary'}</small>
        {film ? (
          <img alt="" src={ASSET_PATHS.vjlight} />
        ) : (
          <span aria-hidden="true" className="receipt">
            <em>DAYANGARAM</em>
            <i />
            <i />
            <strong>PAID</strong>
            <u />
          </span>
        )}
      </button>
      <button type="button" className="card metric" onClick={showProducts}>
        <span className="flex">
          <Shirt size={18} />
          T-shirts sold
        </span>
        <b>{num(ov.fanSold + ov.limitedSold)}</b>
        <small>
          {num(ov.fanSold)} Fan · {num(ov.limitedSold)} LE
        </small>
        <Spark points={ov.dailyTrend.map((d) => d.pieces)} color="#17805a" />
      </button>
      <button type="button" className="card metric" onClick={() => browse({ filter: 'Paid' })}>
        <span className="flex">
          <ShoppingBag size={18} />
          Paid orders
        </span>
        <b>{num(ov.paidOrders)}</b>
        <small>
          {ov.paidOrders ? ((ov.fanSold + ov.limitedSold) / ov.paidOrders).toFixed(2) : '—'} tees / order
        </small>
        <Spark points={ov.dailyTrend.map((d) => d.orders)} color="#ed9322" />
      </button>
      <button
        type="button"
        className="card metric"
        onClick={() => browse({ filter: 'Paid', product: 'limited-edition' })}
      >
        <span className="flex">
          <Box size={18} />
          Limited Edition left
        </span>
        <b>{num(Math.max(0, base.limitedCap - base.limitedSold))}</b>
        <small>
          {num(base.limitedSold)} of {num(base.limitedCap)} sold
        </small>
        <span className="ring" style={{ background: `conic-gradient(var(--red) ${sold}%,#f2ede5 0)` }}>
          <span>{sold}%</span>
        </span>
      </button>
    </div>
  );
}
export function Cities({ ov }: Report) {
  const cities = [...(ov.cityBreakdown ?? [])].sort((a, b) => b.pieces - a.pieces).slice(0, 6);
  return (
    <section className="card">
      <div className="row">
        <h2>Top cities</h2>
        <small>T-shirts sold</small>
      </div>
      {cities.length ? (
        cities.map((c) => (
          <div className="geo row" key={c.city}>
            <span>{c.city}</span>
            <Track value={c.pieces} total={cities[0].pieces} />
            <b>{num(c.pieces)}</b>
          </div>
        ))
      ) : (
        <p className="sub">No city totals available.</p>
      )}
    </section>
  );
}
export function Trend({ ov, openCities }: Report & { openCities: () => void }) {
  const [metric, setMetric] = useState<'pieces' | 'orders'>('pieces');
  const peak = ov.dailyTrend.reduce<StaffOverview['dailyTrend'][number] | undefined>(
    (max, d) => (!max || d[metric] > max[metric] ? d : max),
    undefined,
  );
  const city = ov.cityBreakdown?.reduce(
    (best, c) => (c.pieces > best.pieces ? c : best),
    ov.cityBreakdown[0],
  );
  return (
    <section className="card">
      <div className="row">
        <h2>Sales trend</h2>
        <div className="tabs">
          {(['pieces', 'orders'] as const).map((k) => (
            <button type="button" key={k} aria-pressed={metric === k} onClick={() => setMetric(k)}>
              {k === 'pieces' ? 'T-shirts' : 'Orders'}
            </button>
          ))}
        </div>
      </div>
      {peak ? (
        <>
          <p className="sub">
            Peak · <b>{num(peak[metric])}</b> on {formatDay(peak.date)}
          </p>
          <div className="plot">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={ov.dailyTrend}
                margin={{ left: 0, right: 16, top: 18, bottom: 0 }}
                accessibilityLayer
              >
                <defs>
                  <linearGradient id="staff-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="#ffb41a" stopOpacity=".5" />
                    <stop offset="1" stopColor="#ffb41a" stopOpacity=".02" />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="#e9e5dc" />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatDay}
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                  minTickGap={12}
                />
                <YAxis
                  width={42}
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                  allowDecimals={false}
                />
                <Tooltip
                  labelFormatter={(v) => formatDay(String(v))}
                  contentStyle={{
                    background: '#22201c',
                    color: '#fff',
                    borderRadius: 9,
                    border: 'none',
                  }}
                  itemStyle={{ color: '#ffcd5b' }}
                />
                <Area
                  dataKey={metric}
                  name={metric === 'pieces' ? 'T-shirts' : 'Orders'}
                  type="monotone"
                  strokeWidth={3}
                  stroke="#e99500"
                  fill="url(#staff-fill)"
                  dot={{ r: 4, fill: '#f4ab14', stroke: 'white', strokeWidth: 1.5 }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      ) : (
        <p className="sub">No sales history yet.</p>
      )}
      {city && (
        <button type="button" className="insight row" onClick={openCities}>
          <span>
            Top city · <b>{city.city}</b>
          </span>
          <span>{num(city.pieces)} tees</span>
        </button>
      )}
    </section>
  );
}

export function Products({
  ov,
  browse,
  stock = false,
  settings,
}: Report & Browse & { stock?: boolean; settings?: PublicSettings }) {
  const [view, setView] = useState('All');
  const sizes = ov.sizeBreakdown.map((s) => ({
    name: s.size,
    n: (view === 'Limited' ? 0 : s.fanQty) + (view === 'Fan' ? 0 : s.limitedQty),
  }));
  const max = Math.max(1, ...sizes.map((s) => s.n)),
    total = sizes.reduce((n, s) => n + s.n, 0);
  return (
    <section className="card">
      <div className="row">
        <h2>{stock ? 'Stock remaining' : 'Product mix'}</h2>
        <small>{stock ? 'Full drop' : 'Units sold'}</small>
      </div>
      {products.map((t) => {
        const meta = settings?.products[t] ?? DEFAULT_PRODUCTS[t],
          fan = t === 'fan-tee';
        const cap = fan ? ov.fanCap : ov.limitedCap,
          sold = fan ? ov.fanSold : ov.limitedSold;
        const n = stock ? Math.max(0, cap - sold) : sold,
          base = stock ? cap : ov.fanSold + ov.limitedSold;
        return (
          <button
            type="button"
            key={t}
            className="product flex"
            onClick={() => browse({ filter: 'Paid', product: t })}
          >
            <img className="photo" src={meta.images[0]} alt="" />
            <div>
              <div className="row">
                <strong>{meta.name}</strong>
                <b>{num(n)}</b>
              </div>
              <Track value={n} total={base} color={fan ? 'var(--gold)' : 'var(--red)'} />
              <div className="row">
                <small>{formatMoney(meta.pricePaise)} each</small>
                <small>{stock ? `of ${num(base)}` : `${pct(n, base)}% of units`}</small>
              </div>
            </div>
          </button>
        );
      })}
      {!stock && (
        <>
          <div className="size-heading row">
            <strong>Size demand</strong>
            <div className="tabs">
              {['All', 'Fan', 'Limited'].map((v) => (
                <button type="button" key={v} aria-pressed={view === v} onClick={() => setView(v)}>
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div className="size-bars">
            {sizes.map((s) => (
              <div key={s.name} title={`${s.n} sold`}>
                <b>{pct(s.n, total)}%</b>
                <i
                  style={{
                    height: (49 * s.n) / max,
                    background: s.n === max ? 'var(--gold)' : '#e8e5db',
                  }}
                />
                {s.name}
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export function SizeMatrix({ ov, browse }: Report & Browse) {
  return (
    <section className="card">
      <h2>Units sold by size</h2>
      <p className="sub">Select a size to view its paid orders.</p>
      <div className="matrix">
        <small>Size</small>
        <b>Fan Tee</b>
        <b>Limited Edition</b>
        {ov.sizeBreakdown.map((s) => (
          <div className="matrixline" key={s.size}>
            <b>{s.size}</b>
            {products.map((t: ProductSlug) => {
              const n = t === 'fan-tee' ? s.fanQty : s.limitedQty;
              return (
                <button
                  type="button"
                  key={t}
                  aria-label={`${DEFAULT_PRODUCTS[t].name} ${s.size}, ${n} sold`}
                  onClick={() => browse({ filter: 'Paid', product: t, size: s.size })}
                  style={{
                    background: `rgba(255,187,30,${0.12 + (0.7 * n) / Math.max(1, s.fanQty, s.limitedQty)})`,
                  }}
                >
                  {num(n)}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
