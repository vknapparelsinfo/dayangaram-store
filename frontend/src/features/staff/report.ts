import type { StaffOrderRow, StaffOverview, ProductSlug, SizeCode } from '../../types/domain';
import { SIZES } from '../../config';

export const num = (n: number) => n.toLocaleString('en-IN');
export const pct = (n: number, total: number) => (total ? Math.round((n * 100) / total) : 0);
export const istDay = (iso: string) =>
  new Date(Date.parse(iso) + 330 * 60 * 1000).toISOString().slice(0, 10);
export const stages = ['Awaiting packing', 'Packed', 'In transit', 'Delivered'] as const;
export const paymentFilters = [
  'Pending payment',
  'Failed',
  'Refund pending',
  'Refunded',
  'Expired',
] as const;
export const formatDay = (s: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s)
    ? new Date(s).toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'short',
      })
    : s;
export function status(row: StaffOrderRow) {
  switch (row.paymentState) {
    case 'awaiting_payment':
    case 'verifying':
      return paymentFilters[0];
    case 'failed':
      return paymentFilters[1];
    case 'refund_pending':
      return paymentFilters[2];
    case 'refunded':
      return paymentFilters[3];
    case 'expired':
      return paymentFilters[4];
  }
  switch (row.fulfillmentState) {
    case 'cancelled':
      return 'Cancelled';
    case 'refunded':
      return 'Refunded';
    case 'delivered':
      return stages[3];
    case 'shipped':
      return stages[2];
    case 'packed':
      return stages[1];
    default:
      return row.packed ? stages[1] : stages[0];
  }
}
export function matchesLine(row: StaffOrderRow, product: ProductSlug | '', size: SizeCode | '') {
  if (!product && !size) return true;
  if (row.lines?.length)
    return row.lines.some((l) => (!product || l.productId === product) && (!size || l.size === size));
  return row.itemsSummary
    .split(',')
    .some(
      (part) =>
        (!product || part.toLowerCase().includes(product === 'fan-tee' ? 'fan' : 'limited')) &&
        (!size || new RegExp(`\\b${size}(?=\\s*[x×]|\\b)`, 'i').test(part)),
    );
}
export function filterOrders(rows: StaffOrderRow[], filter: string) {
  if (filter === 'All orders') return rows;
  if (filter === 'Paid') return rows.filter((o) => o.paymentState === 'paid');
  return rows.filter((o) => status(o) === filter);
}
export function restrictRows(rows: StaffOrderRow[], film: boolean) {
  const list = film ? rows.filter((o) => o.paymentState === 'paid') : rows;
  return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export function hasCompleteHistory(overview: StaffOverview, rows: StaffOrderRow[]) {
  const paid = filterOrders(rows, 'Paid');
  if (!paid.length || paid.length !== overview.paidOrders) return false;
  const lines = paid.flatMap((o) => o.lines ?? []);
  return (
    paid.every((o) => o.lines?.length) &&
    lines.reduce((n, l) => n + l.quantity, 0) === overview.limitedSold + overview.fanSold
  );
}
export function inPeriod(rows: StaffOrderRow[], asOf: string, days: number) {
  if (!days) return rows;
  const end = istDay(asOf),
    start = istDay(new Date(Date.parse(asOf) - (days - 1) * 86400000).toISOString());
  return rows.filter((o) => {
    const d = istDay(o.createdAt);
    return d >= start && d <= end;
  });
}
export function groupSales(rows: StaffOrderRow[]) {
  const bySize = SIZES.map((size) => ({ size, fanQty: 0, limitedQty: 0 }));
  const cityTotals = new Map<string, number>();
  const daily = new Map<string, { date: string; pieces: number; orders: number }>();
  for (const row of rows) {
    if (row.paymentState !== 'paid') continue;
    const date = istDay(row.createdAt);
    const day = daily.get(date) ?? { date, pieces: 0, orders: 0 };
    day.orders++;
    for (const line of row.lines ?? []) {
      day.pieces += line.quantity;
      const item = bySize.find((x) => x.size === line.size);
      if (item) item[line.productId === 'fan-tee' ? 'fanQty' : 'limitedQty'] += line.quantity;
      cityTotals.set(row.city, (cityTotals.get(row.city) ?? 0) + line.quantity);
    }
    daily.set(date, day);
  }
  return {
    sizeBreakdown: bySize,
    dailyTrend: Array.from(daily.values()).sort((a, b) => a.date.localeCompare(b.date)),
    cityBreakdown: Array.from(cityTotals, ([city, pieces]) => ({ city, pieces })).sort(
      (a, b) => b.pieces - a.pieces,
    ),
  };
}
export function periodReport(ov: StaffOverview, rows: StaffOrderRow[], days: number) {
  if (!days) return ov;
  const paid = filterOrders(rows, 'Paid');
  const sales = groupSales(paid);
  const dailyTrend = Array.from({ length: days }, (_, i) => {
    const date = istDay(new Date(Date.parse(ov.asOf) - (days - 1 - i) * 86400000).toISOString());
    return sales.dailyTrend.find((d) => d.date === date) ?? { date, pieces: 0, orders: 0 };
  });
  // Payouts and health come from the server for the full drop, never pro-rate them.
  return {
    ...ov,
    ...sales,
    dailyTrend,
    totalOrders: rows.length,
    paidOrders: paid.length,
    fanSold: sales.sizeBreakdown.reduce((n, s) => n + s.fanQty, 0),
    limitedSold: sales.sizeBreakdown.reduce((n, s) => n + s.limitedQty, 0),
    grossRevenuePaise: paid.reduce((n, o) => n + o.totalPaise, 0),
  };
}

export function downloadCsv(name: string, rows: (string | number)[][]) {
  const csv = rows
    .map((row) =>
      row
        .map((value) => {
          const text = String(value);
          const safe = typeof value === 'string' && /^[\s]*[=+@-]/.test(text) ? "'" + text : text;
          return '"' + safe.replaceAll('"', '""') + '"';
        })
        .join(','),
    )
    .join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `dayangaram-${name}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
