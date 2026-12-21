import { b3DispositionEffect, b4Overtrading, b5PanicClustering } from '../lib/engine/detectors';
import { matchLots } from '../lib/engine/lots';
import { atPrice, holdingsFromTrades } from '../lib/holdings';
import type { Trade } from '../lib/types';

const trade = (side: 'BUY' | 'SELL', date: string, quantity: number, price: number, symbol = 'TCS'): Trade => ({
  id: `${symbol}-${date}-${side}-${quantity}`, symbol, name: symbol, isin: '', side, date, quantity, price,
  amount: quantity * price, brokerage: 10,
});

describe('matching sales to purchases', () => {
  test('selling 100 shares in two halves is two matched sales', () => {
    const { closed, open } = matchLots([
      trade('BUY', '2026-01-01', 100, 10), trade('SELL', '2026-01-11', 50, 12), trade('SELL', '2026-01-21', 50, 8),
    ]);
    expect(closed.map((c) => [c.quantity, c.holdDays, c.pnl])).toEqual([[50, 10, 100], [50, 20, -100]]);
    expect(open).toEqual([]);
  });

  test('one sale can use several purchases, oldest first', () => {
    const { closed, open } = matchLots([
      trade('BUY', '2026-01-01', 30, 10), trade('BUY', '2026-01-05', 30, 20), trade('SELL', '2026-01-11', 40, 25),
    ]);
    expect(closed.map((c) => [c.quantity, c.pnl])).toEqual([[30, 450], [10, 50]]);
    expect(open).toMatchObject([{ quantity: 20, price: 20 }]);
  });

  test('selling shares bought before the file does not invent a profit or a holding', () => {
    expect(matchLots([trade('SELL', '2026-01-01', 10, 50)])).toEqual({ closed: [], open: [] });
    const { closed, open } = matchLots([trade('BUY', '2026-01-01', 5, 10), trade('SELL', '2026-01-02', 8, 12)]);
    expect([closed.length, closed[0].quantity, open.length]).toEqual([1, 5, 0]);
  });

  test('a file listing the newest trade first gives the same result', () => {
    const trades = [trade('BUY', '2026-01-01', 10, 10), trade('SELL', '2026-01-01', 10, 11)];
    expect(matchLots([...trades].reverse())).toEqual(matchLots(trades));
  });
});

describe('holdings', () => {
  test('average cost of what is left, priced at the last trade', () => {
    const [h, ...rest] = holdingsFromTrades([
      trade('BUY', '2026-01-01', 10, 100), trade('BUY', '2026-02-01', 10, 200), trade('SELL', '2026-03-01', 5, 220),
      trade('BUY', '2026-01-01', 1, 50, 'SOLD'), trade('SELL', '2026-01-02', 1, 60, 'SOLD'),
    ]);
    expect(rest).toEqual([]);
    expect(h).toMatchObject({ symbol: 'TCS', quantity: 15, currentPrice: 220, priceDate: '2026-03-01', currentValue: 3300 });
    expect(h.avgCost).toBeCloseTo(2500 / 15);
    expect(h.unrealisedPnL).toBeCloseTo(800);
  });

  test('a live price replaces the dated one', () => {
    const [h] = holdingsFromTrades([trade('BUY', '2026-01-01', 10, 100)]);
    expect(atPrice(h, 90)).toMatchObject({ currentPrice: 90, priceDate: undefined, unrealisedPnL: -100, unrealisedPnLPct: -10 });
  });
});

describe('costs are money really paid', () => {
  const trades = [trade('BUY', '2026-01-01', 100, 100), trade('SELL', '2026-02-01', 100, 90)];

  test('transaction tax is 0.1% of both sides, plus brokerage', () => {
    expect(b4Overtrading(trades)).toEqual({ totalTrades: 2, totalBrokerage: 20, totalStt: 19, totalTradingCost: 39 });
  });

  test('losing sales report the actual loss, and no gap without winners', () => {
    expect(b3DispositionEffect(trades)).toMatchObject({ realisedLoss: 1000, tradesAnalysed: 1, dispositionGapDays: 0 });
  });

  test('a sale near two market drops is counted once', () => {
    const moves = [{ date: '2026-02-01', changePercent: -3 }, { date: '2026-02-02', changePercent: -3 }];
    expect(b5PanicClustering(trades, moves)).toMatchObject({ totalPanicSells: 1 });
  });
});
