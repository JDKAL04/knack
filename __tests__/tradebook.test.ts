import { parseTradebook, type SupportedBroker } from '../lib/parsers/tradebook/index';

// Made-up trades in the column layouts each broker exports.
const read = (broker: SupportedBroker, rows: string[][]) => {
  const { trades, parseErrors } = parseTradebook(rows, broker);
  return { parseErrors, trades: trades.map((t) => [t.symbol, t.date, t.side, t.quantity, t.price]), brokerage: trades.map((t) => t.brokerage) };
};

test('Zerodha', () => {
  const r = read('zerodha', [
    ['symbol', 'isin', 'trade_date', 'exchange', 'segment', 'series', 'trade_type', 'auction', 'quantity', 'price', 'trade_id', 'order_id', 'order_execution_time'],
    ['INFY', 'INE009A01021', '2026-01-02', 'NSE', 'EQ', 'EQ', 'buy', 'false', '10.000000', '1500.500000', '1', '2', '2026-01-02T10:00:00'],
  ]);
  expect(r).toMatchObject({ parseErrors: [], trades: [['INFY', '2026-01-02', 'BUY', 10, 1500.5]] });
});

test('Groww: price is value over quantity, cancelled orders are left out', () => {
  const r = read('groww', [
    ['Name', 'Someone'], [],
    ['Stock name', 'Symbol', 'ISIN', 'Type', 'Quantity', 'Value', 'Exchange', 'Exchange Order Id', 'Execution date and time', 'Order status'],
    ['EXAMPLE LTD', 'EXMPL', 'INE000A01011', 'BUY', '10.0', '4355.12', 'NSE', '11', '02-01-2026 10:00 AM', 'Executed'],
    ['EXAMPLE LTD', 'EXMPL', 'INE000A01011', 'SELL', '10.0', '5000', 'NSE', '12', '03-01-2026 10:00 AM', 'Cancelled'],
  ]);
  expect(r).toMatchObject({ parseErrors: [], trades: [['EXMPL', '2026-01-02', 'BUY', 10, 435.512]] });
});

test('Upstox: shares are read, options are left out and counted', () => {
  const rows = [
    ['Date', 'Company', 'Amount', 'Exchange', 'Segment', 'Scrip Code', 'Instrument Type', 'Strike Price', 'Expiry', 'Trade Num', 'Trade Time', 'Side', 'Quantity', 'Price'],
    ['2026-08-28', 'TEST CO', '1243.7', 'NSE', 'EQ', '500001', 'Equity', '0', '', '1', '11:52:13', 'Buy', '2', '621.85'],
    ['2026-08-28', 'NIFTY', '2470', 'FON', 'FO', 'NIFTY', 'European Put', '24000', '01-09-2026', '2', '11:37:22', 'Buy', '65', '38'],
    ['2026-08-28', 'NIFTY', '2470', 'FON', 'FO', 'NIFTY', 'European Call', '24000', '01-09-2026', '3', '11:37:22', 'Sell', '65', '38'],
    ['A footnote about the broker.'],
  ];
  expect(read('upstox', rows)).toMatchObject({ parseErrors: [], trades: [['TEST CO', '2026-08-28', 'BUY', 2, 621.85]] });
  expect(parseTradebook(rows, 'upstox').derivatives).toBe(2);
});

test('Angel One: a price column per side, and brokerage on its own row', () => {
  const r = read('angelone', [
    ['TradeBook And Charges'],
    ['Scrip/Contract', 'Buy/Sell', 'Buy Price', 'Sell Price', 'Quantity', 'Brokerage', 'Segment', 'Order ID', 'Trade ID', 'Date'],
    ['TEST LTD', 'Buy', '17.65', '', '65', '0', 'CAPITAL', '1', '8', '2026-08-25'],
    ['TEST LTD', 'Sell', '', '32.9', '65', '0.5', 'CAPITAL', '2', '9', '2026-08-26'],
    ['TEST LTD', 'Buy', '0', '', '0', '20', 'CAPITAL', '1', '', '2026-08-25'],
    [], ['NOTE: Data Accurate Till', '2026-08-31'],
  ]);
  expect(r).toEqual({
    parseErrors: [], brokerage: [20, 0.5],
    trades: [['TEST LTD', '2026-08-25', 'BUY', 65, 17.65], ['TEST LTD', '2026-08-26', 'SELL', 65, 32.9]],
  });
});

test.each([
  ['NIFTY2560524750PE', 'FO', 0], ['OPTIDX NIFTY Aug 25 2026 24150.00 PE (BT)', 'FUTURES', 0],
  ['NIFTY25JUNFUT', '', 0], ['RELIANCE25JUNFUT', 'FO', 0], ['BANKNIFTY26JAN50000CE', '', 0], ['PERSISTENT', 'EQ', 1], ['CEATLTD', 'CAPITAL', 1], ['3MINDIA', '', 1],
])('%s in segment "%s" gives %i share trades', (symbol, segment, count) => {
  const r = parseTradebook([['symbol', 'segment', 'trade_date', 'trade_type', 'quantity', 'price'], [symbol, segment, '2026-01-02', 'buy', '10', '5']], 'zerodha');
  expect([r.trades.length, r.derivatives]).toEqual([count, 1 - count]);
});

test('a trade that cannot be read is reported', () => {
  const r = read('zerodha', [['symbol', 'trade_date', 'trade_type', 'quantity', 'price'], ['INFY', '2026-01-02', 'buy', '10', 'abc']]);
  expect(r).toMatchObject({ trades: [], parseErrors: ['INFY, 2026-01-02, buy, 10, abc'] });
});
