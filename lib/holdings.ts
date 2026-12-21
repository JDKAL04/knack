// What the user still owns, worked out from their trades.

import { matchLots } from './engine/lots';
import type { Holding, Trade } from './types';

/** The same holding at a new price. priceDate marks a price that is only the last trade's. */
export function atPrice(holding: Holding, price: number, priceDate?: string): Holding {
  const cost = holding.avgCost * holding.quantity;
  const currentValue = price * holding.quantity;
  return {
    ...holding,
    currentPrice: price,
    priceDate,
    currentValue,
    unrealisedPnL: currentValue - cost,
    unrealisedPnLPct: cost > 0 ? ((currentValue - cost) / cost) * 100 : 0,
  };
}

export function holdingsFromTrades(trades: Trade[]): Holding[] {
  const bySymbol = new Map<string, { quantity: number; cost: number; isin: string }>();
  for (const lot of matchLots(trades).open) {
    const h = bySymbol.get(lot.symbol) ?? { quantity: 0, cost: 0, isin: '' };
    bySymbol.set(lot.symbol, {
      quantity: h.quantity + lot.quantity,
      cost: h.cost + lot.quantity * lot.price,
      isin: h.isin || lot.isin || '',
    });
  }

  return [...bySymbol].map(([symbol, { quantity, cost, isin }]) => {
    const last = trades.filter((t) => t.symbol === symbol).reduce((a, b) => (b.date >= a.date ? b : a));
    const holding: Holding = {
      id: `holding-${symbol}`, symbol, name: symbol, isin, quantity, avgCost: cost / quantity,
      currentPrice: 0, currentValue: 0, unrealisedPnL: 0, unrealisedPnLPct: 0,
      assetClass: 'equity', sector: '', // a tradebook has neither
    };
    return atPrice(holding, last.price, last.date);
  }).sort((a, b) => b.currentValue - a.currentValue);
}
