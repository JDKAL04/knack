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
  symbol: ['symbol', 'scripname', 'scrip', 'stockname', 'stock', 'instrument'],
  isin: ['isin'],
  date: ['tradedate', 'date', 'orderdate', 'orderexecutiontime'],
  side: ['tradetype', 'buysell', 'transactiontype', 'bs', 'transaction', 'type'],
  quantity: ['quantity', 'qty'],
  price: ['netrate', 'tradeprice', 'traderate', 'price', 'rate'],
  brokerage: ['brokerage'],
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

/** Reads a table of cells. Rows above the header, such as the client's name, are ignored. */
export function parseTradebook(table: string[][], broker: SupportedBroker): TradebookParseResult {
  const trades: Trade[] = [];
  const parseErrors: string[] = [];

  const headerAt = table.findIndex((row) => {
    const c = findColumns(row);
    return [c.symbol, c.date, c.side, c.quantity, c.price].every((i) => i >= 0);
  });
  if (headerAt >= 0) {
    const columns = findColumns(table[headerAt]);
    for (const row of table.slice(headerAt + 1)) {
      const cell = (key: Column) => (row[columns[key]] ?? '').trim();
      if (!row.some((c) => c.trim())) continue;

      const symbol = cell('symbol');
      const date = parseDate(cell('date'));
      const side = parseSide(cell('side'));
      const quantity = parseNumber(cell('quantity'));
      const price = parseNumber(cell('price'));
      if (!symbol || !date || !side || !(quantity > 0) || !(price > 0)) {
        parseErrors.push(row.join(', ').slice(0, 80));
        continue;
      }
      const stated = parseNumber(cell('brokerage'));
      trades.push({
        symbol, isin: cell('isin') || undefined, date, side, quantity, price,
        brokerage: Number.isNaN(stated) ? price * quantity * ESTIMATED_BROKERAGE[broker] : Math.abs(stated),
      });
    }
  }

  return { broker, trades, parseErrors, tradeCount: trades.length };
}
