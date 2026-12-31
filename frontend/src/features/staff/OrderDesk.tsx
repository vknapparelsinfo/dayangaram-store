import { useState } from 'react';
import { Download } from 'lucide-react';
import { ASSET_PATHS, formatIstDateTime, formatMoney, SIZES } from '../../config';
import type { ProductSlug, SizeCode, StaffOrderRow } from '../../types/domain';
import { downloadCsv, filterOrders, matchesLine, num, paymentFilters, stages, status } from './report';

export type Selection = { filter: string; product?: ProductSlug; size?: SizeCode };
export function OrderItem({
  order,
  film,
  onOpen,
}: {
  order: StaffOrderRow;
  film: boolean;
  onOpen: () => void;
}) {
  const state = status(order);
  const items = order.itemsSummary.replace(/([SLMX])[x×](\d)/g, '$1 × $2');
  const color =
    state === 'Delivered'
      ? 'green'
      : state === 'In transit'
        ? 'blue'
        : ['Failed', 'Expired', 'Refund pending'].includes(state)
          ? 'red'
          : '';
  return (
    <button type="button" className="order-item" onClick={onOpen}>
      <img
        alt=""
        src={matchesLine(order, 'limited-edition', '') ? ASSET_PATHS.limited : ASSET_PATHS.fan}
      />
      <span>
        <strong>{film ? items : order.orderId}</strong>
        <small>{film ? order.city : items + ' · ' + order.city}</small>
      </span>
      <span className="order-end">
        <span className={`tag ${color}`}>{state}</span>
        <small>{film ? formatIstDateTime(order.createdAt) : formatMoney(order.totalPaise)}</small>
      </span>
    </button>
  );
}

export function OrderDetails({ order: o, film }: { order: StaffOrderRow; film: boolean }) {
  return (
    <>
      <p className="sub">
        {formatIstDateTime(o.createdAt)} IST · {o.city}
      </p>
      <h3>{o.itemsSummary}</h3>
      <div className="row entry">
        <span>Fulfilment</span>
        <b>{status(o)}</b>
      </div>
      {!film && (
        <>
          <div className="row entry">
            <span>Payment</span>
            <b>
              {o.paymentState.replaceAll('_', ' ')} · {formatMoney(o.totalPaise)}
            </b>
          </div>
          {o.customerName && (
            <div className="row entry">
              <b>{o.customerName}</b>
              <span>{o.mobileMasked}</span>
            </div>
          )}
          {o.serial && (
            <div className="row entry">
              <span>Serial</span>
              <b>{o.serial}</b>
            </div>
          )}
          {o.awbNumber && (
            <div className="row entry">
              <span>AWB</span>
              <b>{o.awbNumber}</b>
            </div>
          )}
        </>
      )}
      {o.paymentState === 'paid' && (
        <div className="steps">
          {stages.map((s, i) => (
            <span key={s} className={i <= stages.findIndex((k) => k === status(o)) ? 'done' : ''}>
              {s}
            </span>
          ))}
        </div>
      )}
    </>
  );
}
export function OrderDesk({
  rows,
  film,
  initial,
  open,
}: {
  rows: StaffOrderRow[];
  film: boolean;
  initial: Selection;
  open: (order: StaffOrderRow) => void;
}) {
  const [filter, setFilter] = useState(initial.filter);
  const [product, setProduct] = useState<ProductSlug | ''>(initial.product ?? '');
  const [size, setSize] = useState<SizeCode | ''>(initial.size ?? '');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const needle = query.toLowerCase().trim();
  const list = filterOrders(rows, filter).filter(
    (o) =>
      matchesLine(o, product, size) &&
      (!needle ||
        [o.city, o.itemsSummary, ...(film ? [] : [o.orderId, o.customerName, o.awbNumber])].some((s) =>
          s?.toLowerCase().includes(needle),
        )),
  );
  const count = 8;
  const current = Math.min(page, Math.max(Math.ceil(list.length / count) - 1, 0));
  const start = current * count;
  function exportList() {
    downloadCsv('orders', [
      ['Order', 'Time', 'Items', 'City', 'Payment', 'Fulfilment', 'Amount (INR)'],
      ...list.map((o) => [
        o.orderId,
        o.createdAt,
        o.itemsSummary,
        o.city,
        o.paymentState,
        o.fulfillmentState,
        o.totalPaise / 100,
      ]),
    ]);
  }
  return (
    <section className="card">
      <div className="row">
        <h2>{film ? 'Paid orders' : 'Order desk'}</h2>
        {!film && (
          <button type="button" className="link" disabled={!list.length} onClick={exportList}>
            <Download size={15} /> Filtered CSV
          </button>
        )}
      </div>
      <div className="toolbar flex" onChange={() => setPage(0)}>
        <input
          type="search"
          aria-label="Search orders"
          placeholder={film ? 'City or T-shirt' : 'Order ID, name, city, AWB'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select aria-label="Order status" value={filter} onChange={(e) => setFilter(e.target.value)}>
          {[
            ...(film ? [] : ['All orders']),
            'Paid',
            ...stages,
            ...(film ? [] : paymentFilters),
            'Cancelled',
          ].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <select
          aria-label="Product"
          value={product}
          onChange={(e) => setProduct(e.target.value as ProductSlug | '')}
        >
          <option value="">Both T-shirts</option>
          <option value="fan-tee">Fan Tee</option>
          <option value="limited-edition">Limited Edition</option>
        </select>
        <select
          aria-label="Size"
          value={size}
          onChange={(e) => setSize(e.target.value as SizeCode | '')}
        >
          <option value="">All sizes</option>
          {SIZES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button
          type="button"
          className="link"
          onClick={() => {
            setQuery('');
            setSize('');
            setFilter(film ? 'Paid' : 'All orders');
            setProduct('');
            setPage(0);
          }}
        >
          Clear filters
        </button>
      </div>
      <div className="row">
        <small aria-live="polite">
          {list.length
            ? `${start + 1}–${Math.min(start + count, list.length)} of ${num(list.length)} orders`
            : 'No matching orders found.'}
        </small>
        <div className="flex">
          <button type="button" disabled={!current} onClick={() => setPage(current - 1)}>
            Previous
          </button>
          <button type="button" disabled={start + count >= list.length} onClick={() => setPage(current + 1)}>
            Next
          </button>
        </div>
      </div>
      {list.slice(start, start + count).map((o) => (
        <OrderItem key={o.orderId} order={o} film={film} onOpen={() => open(o)} />
      ))}
    </section>
  );
}
