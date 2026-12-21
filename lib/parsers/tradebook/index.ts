// Tradebook parser. Brokers export the same facts under different column names.
// All parsing runs in the browser — raw trade data never leaves the device.

import type { Trade } from '@/lib/engine/detectors';
import { parseDate } from '../values';

export type SupportedBroker =
  | 'zerodha'
  | 'angelone'
  | 'upstox'
  | 'groww'
  | 'icici_direct'
  | 'hdfc_sec';

export const SUPPORTED_BROKERS: { id: SupportedBroker; label: string; fileHint: string }[] = [
  { id: 'zerodha',     label: 'Zerodha',         fileHint: 'Console → Reports → Tradebook → Download CSV' },
  { id: 'angelone',   label: 'Angel One',        fileHint: 'Reports → Trade Book → Export' },
  { id: 'upstox',     label: 'Upstox',           fileHint: 'Reports → Trade History → Download CSV' },
  { id: 'groww',      label: 'Groww',            fileHint: 'Reports → Stocks → Trade History → Download' },
  { id: 'icici_direct',label: 'ICICI Direct',    fileHint: 'Reports → Trade History → Download Excel' },
  { id: 'hdfc_sec',   label: 'HDFC Securities',  fileHint: 'Reports → Trade Confirmation → Export' },
];

export interface TradebookParseResult {
  broker: SupportedBroker;
  trades: Trade[];
  parseErrors: string[];
  tradeCount: number;
  derivatives: number; // futures and options left out
}

// Used only when the file has no brokerage column, as a share of the trade's value.
const ESTIMATED_BROKERAGE: Record<SupportedBroker, number> = {
  zerodha: 0.0003,
  angelone: 0.0003,
  upstox: 0.0005,
  groww: 0.0001,
  icici_direct: 0.0055,
  hdfc_sec: 0.005,
};

// Column names the brokers use, best first. Compared without case, spaces or punctuation.
const COLUMNS = {
  symbol: ['symbol', 'scripname', 'scrip', 'scripcontract', 'stockname', 'stock', 'company', 'instrument'],
  isin: ['isin'],
  date: ['tradedate', 'date', 'orderdate', 'orderexecutiontime', 'executiondateandtime'],
  side: ['tradetype', 'buysell', 'transactiontype', 'bs', 'transaction', 'side', 'type'],
  quantity: ['quantity', 'qty'],
  price: ['netrate', 'tradeprice', 'traderate', 'price', 'rate'],
  buyPrice: ['buyprice'], // Angel One has a price column for each side
  sellPrice: ['sellprice'],
  value: ['value'], // Groww gives what the order cost, not its price
  brokerage: ['brokerage'],
  order: ['orderid'],
  status: ['orderstatus'],
  segment: ['segment'],
  expiry: ['expiry', 'expirydate'],
};
type Column = keyof typeof COLUMNS;

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

function findColumns(row: string[]): Record<Column, number> {
  const headers = row.map(plain);
  const find = (names: string[]) => names.map((n) => headers.indexOf(n)).find((i) => i >= 0) ?? -1;
  return Object.fromEntries(Object.entries(COLUMNS).map(([key, names]) => [key, find(names)])) as Record<Column, number>;
}

/** "₹1,234.50" is 1234.5. NaN when it isn't a number. */
function parseNumber(text: string): number {
  const cleaned = text.replace(/[₹,\s]/g, '');
  return cleaned ? Number(cleaned) : NaN;
}

function parseSide(text: string): 'BUY' | 'SELL' | null {
  const side = plain(text);
  if (['b', 'buy', 'bought', 'purchase'].includes(side)) return 'BUY';
  if (['s', 'sell', 'sold', 'sale'].includes(side)) return 'SELL';
  return null;
}

// Futures and options expire and can be sold before they are bought, so matching sales to purchases
// and the tax rate, both made for shares, would give wrong answers.
const DERIVATIVE_SEGMENT = /^(fo|fno|nfo|bfo|futures|options|cd|cds|com|mcx)$/;
const DERIVATIVE_SYMBOL = /\d\s*(CE|PE)\b|\d[A-Z]{3}FUT$|^(OPT|FUT)(IDX|STK)\b/i;

/** Reads a table of cells. Rows above the header, such as the client's name, are ignored. */
export function parseTradebook(table: string[][], broker: SupportedBroker): TradebookParseResult {
  const trades: Trade[] = [];
  const parseErrors: string[] = [];
  let derivatives = 0;
  const firstOfOrder = new Map<string, Trade>();
  const orderBrokerage: { order: string; amount: number; line: string }[] = [];

  const headerAt = table.findIndex((row) => {
    const c = findColumns(row);
    return [c.symbol, c.date, c.side, c.quantity, Math.max(c.price, c.buyPrice, c.value)].every((i) => i >= 0);
  });
  if (headerAt >= 0) {
    const columns = findColumns(table[headerAt]);
    for (const row of table.slice(headerAt + 1)) {
      const cell = (key: Column) => (row[columns[key]] ?? '').trim();
      if (!parseSide(cell('side')) && !cell('quantity')) continue; // blank line or footnote
      if (/cancel|reject|fail/i.test(cell('status'))) continue;

      const symbol = cell('symbol');
      if (cell('expiry') || DERIVATIVE_SEGMENT.test(plain(cell('segment'))) || DERIVATIVE_SYMBOL.test(symbol)) {
        if (parseNumber(cell('quantity')) !== 0) derivatives++; // zero is a brokerage row
        continue;
      }
      const date = parseDate(cell('date'));
      const side = parseSide(cell('side'));
      const quantity = parseNumber(cell('quantity'));
      const stated = parseNumber(cell('brokerage'));
      const line = row.join(', ').slice(0, 80);
      if (quantity === 0 && stated > 0) { // Angel One lists an order's brokerage on a row of its own
        orderBrokerage.push({ order: cell('order'), amount: stated, line });
        continue;
      }
      const price = [cell('price'), cell(side === 'BUY' ? 'buyPrice' : 'sellPrice')].map(parseNumber).find((p) => p > 0)
        ?? parseNumber(cell('value')) / quantity;
      if (!symbol || !date || !side || !(quantity > 0) || !(price > 0)) {
        parseErrors.push(line);
        continue;
      }
      const trade: Trade = {
        symbol, isin: cell('isin') || undefined, date, side, quantity, price,
        brokerage: Number.isNaN(stated) ? price * quantity * ESTIMATED_BROKERAGE[broker] : Math.abs(stated),
      };
      trades.push(trade);
      if (!firstOfOrder.has(cell('order'))) firstOfOrder.set(cell('order'), trade);
    }
    for (const { order, amount, line } of orderBrokerage) {
      const trade = order && firstOfOrder.get(order);
      if (trade) trade.brokerage += amount;
      else parseErrors.push(line);
    }
  }

  return { broker, trades, parseErrors, tradeCount: trades.length, derivatives };
}
