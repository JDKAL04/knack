import { parseStatement } from '../lib/parsers/index';
import { parseTradebook, SUPPORTED_BROKERS } from '../lib/parsers/tradebook/index';
import { readTable } from '../lib/parsers/tradebook/file';
import { addStatement, addTradebook } from '../lib/uploads';
import * as XLSX from 'xlsx';

// Column names as each broker's old parser expected them. All trades are made up.
const HEADERS: Record<string, string[]> = {
  zerodha: ['symbol', 'isin', 'trade_date', 'trade_type', 'quantity', 'price'],
  angelone: ['Symbol', 'ISIN', 'Trade Date', 'Buy/Sell', 'Qty', 'Net Rate'],
  upstox: ['Symbol', 'ISIN', 'Trade Date', 'Buy/Sell', 'Quantity', 'Trade Price'],
  groww: ['Stock', 'ISIN', 'Order Date', 'Type', 'Quantity', 'Price'],
  icici_direct: ['Stock Name', 'ISIN', 'Trade Date', 'Transaction Type', 'Quantity', 'Trade Rate'],
  hdfc_sec: ['Scrip', 'ISIN', 'Trade Date', 'Buy / Sell', 'Quantity', 'Rate'],
};

describe('tradebooks', () => {
  test.each(SUPPORTED_BROKERS.map((b) => b.id))('%s: commas, date styles and both sides', (broker) => {
    const r = parseTradebook([
      ['Client: Someone'],
      HEADERS[broker],
      ['TCS', 'INE467B01029', '01-05-2026', 'BUY', '1,000', '₹3,234.50'],
      ['TCS', '', '2026-05-09', 'S', '10', '3300'],
      ['TCS', '', '12-Jun-2026', 'sell', '5', '3400'],
    ], broker);
    expect(r.parseErrors).toEqual([]);
    expect(r.trades.map((t) => [t.date, t.side, t.quantity, t.price])).toEqual([
      ['2026-05-01', 'BUY', 1000, 3234.5], ['2026-05-09', 'SELL', 10, 3300], ['2026-06-12', 'SELL', 5, 3400],
    ]);
    expect(r.trades[0].brokerage).toBeGreaterThan(0);
  });

  test('a row without a side, date, quantity or price is reported, not guessed', () => {
    const r = parseTradebook([
      HEADERS.zerodha,
      ['A', '', '2026-05-01', '', '1', '10'], ['B', '', '2026-13-01', 'buy', '1', '10'],
      ['C', '', '2026-05-01', 'buy', '', '10'], ['D', '', '2026-05-01', 'buy', '1', 'n/a'],
    ], 'zerodha');
    expect(r.trades).toEqual([]);
    expect(r.parseErrors).toHaveLength(4);
  });

  test('brokerage of zero in the file is kept', () => {
    const r = parseTradebook([[...HEADERS.angelone, 'Brokerage'], ['A', '', '2026-05-01', 'BUY', '1', '10', '0']], 'angelone');
    expect(r.trades[0].brokerage).toBe(0);
  });

  test('reads CSV and Excel files alike', async () => {
    const rows = [HEADERS.zerodha, ['TCS', '', '2026-05-01', 'buy', '1,000', '3,234.50']];
    const csv = new File([Buffer.from(rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n'))], 't.csv');
    const book = XLSX.utils.book_new();
    const sheet = XLSX.utils.aoa_to_sheet([HEADERS.zerodha, ['TCS', null, 46143, 'buy', 1000, 3234.5]]);
    sheet.C2.z = 'dd-mm-yyyy'; // 46143 is Excel's number for 1 May 2026
    XLSX.utils.book_append_sheet(book, sheet, 'Trades');
    const xlsx = new File([XLSX.write(book, { type: 'array', bookType: 'xlsx' })], 't.xlsx');
    for (const file of [csv, xlsx]) {
      const [trade] = parseTradebook(await readTable(file), 'zerodha').trades;
      expect(trade).toMatchObject({ date: '2026-05-01', quantity: 1000, price: 3234.5 });
    }
  });
});

describe('combining uploads', () => {
  const statement = (rows: string, account = '50100000001234') =>
    parseStatement(`Account No : ${account}\nOpening Balance 1,000.00\n${rows}`, 'hdfc');
  const may = statement('01/05/2026 CAFE 100.00 900.00\n20/05/2026 SHOP 100.00 800.00');
  const june = statement('01/06/2026 PAY 200.00 1,200.00');
  const trades = parseTradebook([HEADERS.zerodha, ['TCS', '', '2026-05-01', 'buy', '1', '10'], ['TCS', '', '2026-05-09', 'sell', '1', '12']], 'zerodha');

  test('bank data survives a tradebook, and the reverse', () => {
    for (const data of [addTradebook(addStatement(null, may), trades), addStatement(addTradebook(null, trades), may)]) {
      expect([data.transactions.length, data.trades.length]).toEqual([2, 2]);
      expect(data.accounts.map((a) => a.type).sort()).toEqual(['demat', 'savings']);
    }
  });

  test('uploading the same files twice changes nothing', () => {
    const once = addTradebook(addStatement(null, may), trades);
    expect(addTradebook(addStatement(once, may), trades)).toEqual(once);
  });

  test('months add up in either order, and the newest balance wins', () => {
    const [forwards, backwards] = [addStatement(addStatement(null, may), june), addStatement(addStatement(null, june), may)];
    expect(backwards).toEqual(forwards);
    expect(forwards.transactions.map((t) => t.date)).toEqual(['2026-05-01', '2026-05-20', '2026-06-01']);
    expect(forwards.accounts[0].balance).toBe(1200);
  });

  test('an overlapping statement does not count rows twice', () => {
    const longer = statement('01/05/2026 CAFE 100.00 900.00\n20/05/2026 SHOP 100.00 800.00\n25/05/2026 FEE 50.00 750.00');
    expect(addStatement(addStatement(null, may), longer).transactions).toHaveLength(3);
  });

  test('two accounts at one bank stay separate', () => {
    const data = addStatement(addStatement(null, may), statement('02/05/2026 X 1.00 999.00', '50100000009999'));
    expect(data.transactions).toHaveLength(3);
    expect(data.accounts.map((a) => a.balance)).toEqual([800, 999]);
  });
});

test('uploading a tradebook works out the holdings', () => {
  const table = [HEADERS.zerodha, ['TCS', '', '2026-05-01', 'buy', '100', '10'], ['TCS', '', '2026-05-09', 'sell', '40', '12']];
  const data = addTradebook(null, parseTradebook(table, 'zerodha'));
  expect(data.holdings).toMatchObject([{ symbol: 'TCS', quantity: 60, avgCost: 10, currentPrice: 12 }]);
});
