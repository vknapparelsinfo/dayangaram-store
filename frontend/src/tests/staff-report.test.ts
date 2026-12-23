import { it, expect } from 'vitest';
import { api } from '../api';
import {
  filterOrders,
  groupSales,
  hasCompleteHistory,
  inPeriod,
  matchesLine,
  restrictRows,
} from '../features/staff/report';

it('reconciles staff sales, products, and days against paid orders', async () => {
  const overview = await api.getStaffOverview('admin');
  const rows = await api.getStaffOrders('admin');
  const paid = filterOrders(rows, 'Paid');
  expect(hasCompleteHistory(overview, rows)).toBe(true);
  expect(hasCompleteHistory(overview, paid.slice(1))).toBe(false);
  expect(paid.reduce((n, row) => n + row.totalPaise, 0)).toBe(overview.grossRevenuePaise);
  const report = groupSales(rows);
  expect(report.sizeBreakdown.reduce((n, s) => n + s.limitedQty, 0)).toBe(overview.limitedSold);
  expect(report.dailyTrend.reduce((n, d) => n + d.orders, 0)).toBe(overview.paidOrders);
  expect(restrictRows(rows, true)).toHaveLength(paid.length);
});

it('uses India midnight and matches the size on the same item', async () => {
  const row = (await api.getStaffOrders('film')).find((o) => o.orderId === 'DG-7F3A91C2')!;
  expect(row.customerName).toBeUndefined();
  expect(matchesLine(row, 'limited-edition', 'L')).toBe(true);
  expect(matchesLine(row, 'limited-edition', 'M')).toBe(false);
  const before = { ...row, createdAt: '2026-12-21T18:29:59Z' };
  const after = { ...row, createdAt: '2026-12-21T18:30:00Z' };
  expect(inPeriod([before, after], '2026-12-22T03:00:00Z', 1)).toEqual([after]);
});
