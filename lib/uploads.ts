// Adds an uploaded file to the data already stored, so bank and trade data can be analysed together.

import type { ParseResult } from './parsers/index';
import type { TradebookParseResult } from './parsers/tradebook/index';
import { holdingsFromTrades } from './holdings';
import type { Account, DataSet, Trade } from './types';

const EMPTY: DataSet = {
  user: { name: 'You', email: '' }, accounts: [], transactions: [], holdings: [], trades: [], indexMoves: [],
};

const byDate = <T extends { date: string }>(items: T[]) => [...items].sort((a, b) => a.date.localeCompare(b.date));

/** Keeps items outside the period the new file covers. The file is complete for that period, so it wins. */
function outside<T extends { date: string }>(items: T[], covered: { date: string }[]): T[] {
  const dates = covered.map((c) => c.date).sort();
  return items.filter((item) => item.date < dates[0] || item.date > dates.at(-1)!);
}

const withAccount = (accounts: Account[], account: Account) =>
  [...accounts.filter((a) => a.id !== account.id), account];

export function addStatement(stored: DataSet | null, statement: ParseResult): DataSet {
  const data = stored ?? EMPTY;
  const last4 = statement.accountNumber?.slice(-4);
  const id = `${statement.bank}-${last4 ?? 'account'}`;
  const others = data.transactions.filter((t) => t.accountId !== id);
  const earlier = data.transactions.filter((t) => t.accountId === id);
  const kept = outside(earlier, statement.transactions);

  // An older statement must not replace the balance from a newer one.
  const isLatest = kept.every((t) => t.date <= statement.transactions.at(-1)!.date);
  const known = data.accounts.find((a) => a.id === id);
  const balance = isLatest || !known ? statement.closingBalance ?? 0 : known.balance;

  return {
    ...data,
    accounts: withAccount(data.accounts, {
      id, name: `${statement.bank.toUpperCase()} Account${last4 ? ` ••${last4}` : ''}`,
      type: 'savings', balance, currency: 'INR',
    }),
    transactions: byDate([
      ...others,
      ...kept,
      ...statement.transactions.map((t, i) => ({ ...t, id: `${id}-${t.date}-${i}`, accountId: id })),
    ]),
  };
}

export function addTradebook(stored: DataSet | null, tradebook: TradebookParseResult): DataSet {
  const data = stored ?? EMPTY;
  const id = `${tradebook.broker}-demat`;
  const mine = (tradeId: string) => tradeId.startsWith(`${id}-`);

  const trades: Trade[] = byDate([
    ...data.trades.filter((t) => !mine(t.id)),
    ...outside(data.trades.filter((t) => mine(t.id)), tradebook.trades),
    ...tradebook.trades.map((t, i) => ({
      ...t, id: `${id}-${t.date}-${i}`, name: t.symbol, isin: t.isin ?? '', amount: t.price * t.quantity,
    })),
  ]);

  return {
    ...data,
    accounts: withAccount(data.accounts, {
      id, name: `${tradebook.broker} Demat`, type: 'demat', balance: 0, currency: 'INR',
    }),
    trades,
    holdings: holdingsFromTrades(trades),
  };
}
