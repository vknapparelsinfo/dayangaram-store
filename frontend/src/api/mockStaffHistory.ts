import { DEFAULT_PRODUCTS, SIZES } from '../config';
import type { StaffOrderRow } from '../types/domain';

// Expand the existing mock totals into anonymous history for staff reporting only.
// The two orders used by tracking and scan-to-pack are added by mockServer.
export { groupSales as mockBreakdowns } from '../features/staff/report';
const cities = ['Chennai', 'Bengaluru', 'Coimbatore', 'Madurai', 'Salem', 'Kochi'];
const anchor = Date.now();
const counts = [157, 236, 121, 254, 137, 283, 202];
const history: StaffOrderRow[] = [];
let index = 0;
for (const [day, count] of counts.entries()) {
  for (let i = 0; i < count + (day === 6 ? 18 : 0); i++) {
    const id = index++;
    const paid = i < count;
    const limited = paid && (id * 37) % 1390 < 182;
    const productId = limited ? 'limited-edition' : 'fan-tee';
    const quantity = paid && (id * 37) % 1390 >= 1352 ? 2 : 1;
    const size = SIZES[[0, 1, 1, 1, 2, 2, 2, 3, 3, 4][(id * 7) % 10]];
    const packed = paid && id < 960;
    const paymentState = paid ? 'paid' : (['failed', 'awaiting_payment', 'refunded'] as const)[id % 3];
    const createdAt = new Date(
      anchor - ((6 - day) * 86400 + (count + 18 - i) * 150) * 1000,
    ).toISOString();
    history.push({
      orderId: `DEMO-${id + 1000}`,
      createdAt,
      paymentState,
      fulfillmentState: !paid
        ? paymentState === 'refunded'
          ? 'refunded'
          : 'pending_payment'
        : id < 590
          ? 'delivered'
          : id < 820
            ? 'shipped'
            : packed
              ? 'packed'
              : 'printing',
      packed,
      city: cities[(id % 9) % cities.length],
      lines: [{ productId, size, quantity }],
      itemsSummary: `${limited ? 'Limited' : 'Fan'} ${size}x${quantity}`,
      totalPaise: DEFAULT_PRODUCTS[productId].pricePaise * quantity,
    });
  }
}

export function withHistory(rows: StaffOrderRow[]) {
  return [...rows, ...history].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
