// Matches sales to purchases, first in first out, which is how Indian demat accounts are taxed.

import type { Trade } from './models';

/** Shares bought in one trade and sold in another. One sale can close several of these. */
export interface ClosedLot {
  symbol: string;
  quantity: number;
  holdDays: number;
  pnl: number; // before charges
}

export interface OpenLot {
  symbol: string;
  isin?: string;
  quantity: number;
  price: number;
}

const DAY = 86400000;

export function matchLots(trades: Trade[]): { closed: ClosedLot[]; open: OpenLot[] } {
  const closed: ClosedLot[] = [];
  const queues = new Map<string, (OpenLot & { date: string })[]>();

  // Files don't always list a day in time order, so take that day's purchases first.
  const inOrder = [...trades].sort((a, b) =>
    a.date.localeCompare(b.date) || Number(a.side === 'SELL') - Number(b.side === 'SELL'));

  for (const t of inOrder) {
    if (!queues.has(t.symbol)) queues.set(t.symbol, []);
    const queue = queues.get(t.symbol)!;
    if (t.side === 'BUY') {
      queue.push({ symbol: t.symbol, isin: t.isin, quantity: t.quantity, price: t.price, date: t.date });
      continue;
    }
    // Shares sold beyond those bought in the file were bought earlier, so their cost is unknown.
    let left = t.quantity;
    while (left > 0 && queue.length) {
      const lot = queue[0];
      const quantity = Math.min(left, lot.quantity);
      closed.push({
        symbol: t.symbol,
        quantity,
        holdDays: Math.round((Date.parse(t.date) - Date.parse(lot.date)) / DAY),
        pnl: (t.price - lot.price) * quantity,
      });
      left -= quantity;
      lot.quantity -= quantity;
      if (lot.quantity <= 0) queue.shift();
    }
  }

  const open = [...queues.values()].flat().map(({ symbol, isin, quantity, price }) => ({ symbol, isin, quantity, price }));
  return { closed, open };
}
