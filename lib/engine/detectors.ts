// Behavioural detectors B1–B6. Deterministic TypeScript. Describe patterns; never diagnose.

import type { Trade, Transaction } from './models';
import { matchLots } from './lots';

export type { Trade };

// ── B1: Lifestyle inflation ──────────────────────────────────────────────────

export interface B1Result {
  detected: boolean;
  slope: number; // INR/month increase in discretionary spend
  baseMonthlyDiscretionary: number;
  latestMonthlyDiscretionary: number;
  windowMonths: number;
}

export const DISCRETIONARY = ['Dining', 'Entertainment', 'Shopping', 'Travel', 'Subscriptions', 'Personal Care'];

export function b1LifestyleInflation(transactions: Transaction[]): B1Result {
  const byMonth = groupByMonth(transactions);
  const keys = Object.keys(byMonth).sort();

  if (keys.length < 2) {
    return { detected: false, slope: 0, baseMonthlyDiscretionary: 0, latestMonthlyDiscretionary: 0, windowMonths: 0 };
  }

  const monthlyDiscretionary = keys.map((k) =>
    Math.abs(sum(byMonth[k].filter((t) => t.amount < 0 && DISCRETIONARY.includes(t.category)).map((t) => t.amount)))
  );

  const slope = linearSlope(monthlyDiscretionary);

  return {
    detected: slope > 500,
    slope,
    baseMonthlyDiscretionary: monthlyDiscretionary[0],
    latestMonthlyDiscretionary: monthlyDiscretionary[monthlyDiscretionary.length - 1],
    windowMonths: keys.length,
  };
}

// ── B2: Active subscriptions ─────────────────────────────────────────────────
// A statement shows what is charged, not what is used, so this lists what is still being
// paid for and says nothing about whether it is used.

export interface Subscription {
  description: string;
  category: string;
  monthlyAmount: number; // the latest charge
  charges: number;
  lastCharged: string; // ISO
}

export interface B2Result {
  subscriptions: Subscription[]; // largest first
  monthlyTotal: number;
}

// Regular payments that nobody would cancel as a subscription.
const NOT_SUBSCRIPTIONS = [
  'Income', 'Salary', 'Rent', 'EMI', 'Loan', 'Insurance', 'Utilities', 'Groceries', 'Fuel', 'Transport',
  'Transportation', 'Dining', 'Travel', 'Health', 'Education', 'Investment', 'Transfers', 'ATM / Cash',
];

const PAYMENT_WORDS = /\b(to|by|from|transfer|payment|upi|neft|imps|rtgs|nach|ach|pos|vpa|dr|cr|p2a|p2m)\b/g;

export function b2Subscriptions(transactions: Transaction[]): B2Result {
  // Measured from the end of the data, because statements are often uploaded months later.
  const end = transactions.reduce((latest, t) => (t.date > latest ? t.date : latest), '');

  const byPayee: Record<string, Transaction[]> = {};
  for (const t of transactions) {
    if (t.amount >= 0 || NOT_SUBSCRIPTIONS.includes(t.category)) continue;
    // Leave out how it was paid, and compare letters only because reference numbers change.
    const payee = t.description.toLowerCase().replace(PAYMENT_WORDS, ' ').replace(/[^a-z]/g, '').slice(0, 20);
    if (payee) (byPayee[payee] ??= []).push(t);
  }

  const subscriptions = Object.values(byPayee).flatMap((group) => {
    const charges = [...group].sort((a, b) => a.date.localeCompare(b.date));
    const last = charges[charges.length - 1];
    const sizes = charges.map((t) => -t.amount);
    const monthly = charges.length >= 2
      && charges.slice(1).every((t, i) => {
        const gap = daysBetween(charges[i].date, t.date);
        return gap >= 25 && gap <= 35;
      });
    const steady = Math.max(...sizes) <= Math.min(...sizes) * 1.25; // allows a price rise
    const active = daysBetween(last.date, end) <= 35;
    if (!monthly || !steady || !active) return [];
    return [{
      description: last.description,
      category: last.category,
      monthlyAmount: -last.amount,
      charges: charges.length,
      lastCharged: last.date,
    }];
  }).sort((a, b) => b.monthlyAmount - a.monthlyAmount);

  return { subscriptions, monthlyTotal: sum(subscriptions.map((s) => s.monthlyAmount)) };
}

// ── B3: Disposition effect ───────────────────────────────────────────────────

export interface B3Result {
  avgWinnerHoldDays: number;
  avgLoserHoldDays: number;
  dispositionGapDays: number; // positive = held losers longer (classic disposition)
  realisedLoss: number; // INR lost on the losing sales, before charges
  tradesAnalysed: number;
}

export function b3DispositionEffect(trades: Trade[]): B3Result {
  const pairs = matchLots(trades).closed;

  const winners = pairs.filter((p) => p.pnl > 0);
  const losers = pairs.filter((p) => p.pnl <= 0);

  const avgWinnerHold = avg(winners.map((p) => p.holdDays));
  const avgLoserHold = avg(losers.map((p) => p.holdDays));
  // Without both winners and losers there is nothing to compare.
  const gap = winners.length && losers.length ? avgLoserHold - avgWinnerHold : 0;

  return {
    avgWinnerHoldDays: avgWinnerHold,
    avgLoserHoldDays: avgLoserHold,
    dispositionGapDays: gap,
    realisedLoss: Math.abs(sum(losers.map((p) => p.pnl))),
    tradesAnalysed: pairs.length,
  };
}

// ── B4: Overtrading ──────────────────────────────────────────────────────────

// Securities transaction tax on delivery trades, charged on both the purchase and the sale.
// Intraday trades pay less, but a tradebook doesn't say which trades were intraday.
const STT_RATE = 0.001;

export interface B4Result {
  totalTrades: number;
  totalBrokerage: number; // from the file, or estimated from the broker's usual rate
  totalStt: number;
  totalTradingCost: number;
}

export function b4Overtrading(trades: Trade[]): B4Result {
  const totalBrokerage = sum(trades.map((t) => t.brokerage));
  const totalStt = sum(trades.map((t) => t.price * t.quantity)) * STT_RATE;
  return { totalTrades: trades.length, totalBrokerage, totalStt, totalTradingCost: totalBrokerage + totalStt };
}

// ── B5: Recency / panic clustering ───────────────────────────────────────────

export interface IndexMove {
  date: string; // ISO
  changePercent: number;
}

export interface B5Result {
  checked: boolean; // false without trades or index prices, so "none found" would be misleading
  panicSellEvents: Array<{ date: string; tradesCount: number; indexChange: number }>;
  totalPanicSells: number;
}

export function b5PanicClustering(trades: Trade[], indexMoves: IndexMove[]): B5Result {
  const sellsByDate = trades
    .filter((t) => t.side === 'SELL')
    .reduce<Record<string, Trade[]>>((acc, t) => {
      const d = t.date.slice(0, 10);
      if (!acc[d]) acc[d] = [];
      acc[d].push(t);
      return acc;
    }, {});

  const sharpMoves = indexMoves.filter((m) => m.changePercent < -2.0); // >2% drop = "sharp"

  const events = sharpMoves
    .map((m) => {
      const d = m.date.slice(0, 10);
      const nearby = collectNearby(sellsByDate, d, 2);
      return {
        date: d,
        tradesCount: nearby.length,
        indexChange: m.changePercent,
        trades: nearby,
      };
    })
    .filter((e) => e.tradesCount > 0);

  return {
    checked: trades.length > 0 && indexMoves.length > 0,
    panicSellEvents: events.map(({ date, tradesCount, indexChange }) => ({ date, tradesCount, indexChange })),
    totalPanicSells: new Set(events.flatMap((e) => e.trades)).size, // one sale can be near two drops
  };
}

function collectNearby(
  sellsByDate: Record<string, Trade[]>,
  center: string,
  windowDays: number
): Trade[] {
  const centerTime = new Date(center).getTime();
  return Object.entries(sellsByDate)
    .filter(([d]) => {
      const diff = Math.abs(new Date(d).getTime() - centerTime) / 86400000;
      return diff <= windowDays;
    })
    .flatMap(([, trades]) => trades);
}

// ── B6: Cross-domain summary ──────────────────────────────────────────────────

export interface B6Summary {
  spendingFlags: string[];
  investingFlags: string[];
  totalIdentifiedCostINR: number;
  descriptiveSummary: string;
}

export function b6CrossDomain(
  b1: B1Result,
  b2: B2Result,
  b3: B3Result,
  b4: B4Result,
  b5: B5Result
): B6Summary {
  const spendingFlags: string[] = [];
  const investingFlags: string[] = [];

  if (b1.detected) {
    spendingFlags.push(`Discretionary spend rose ₹${Math.round(b1.slope)}/month over ${b1.windowMonths} months.`);
  }
  if (b2.monthlyTotal > 0) {
    spendingFlags.push(`₹${Math.round(b2.monthlyTotal)}/month on ${b2.subscriptions.length} active subscription(s).`);
  }
  if (b3.dispositionGapDays > 20) {
    investingFlags.push(`Losers held ${Math.round(b3.dispositionGapDays)} days longer than winners on average.`);
  }
  if (b4.totalTradingCost > 5000) {
    investingFlags.push(`About ₹${Math.round(b4.totalTradingCost)} paid in brokerage and transaction tax.`);
  }
  if (b5.totalPanicSells > 0) {
    investingFlags.push(`${b5.totalPanicSells} sell trade(s) clustered within 2 days of index drops >2%.`);
  }

  // Only money that is really paid: a year of subscriptions and the trading costs so far.
  const totalCost = b2.monthlyTotal * 12 + b4.totalTradingCost;

  const summary =
    spendingFlags.length === 0 && investingFlags.length === 0
      ? 'No notable behavioural patterns detected in the data provided.'
      : `Spending data shows ${spendingFlags.length} pattern(s). Investing data shows ${investingFlags.length} pattern(s). A year of subscriptions plus trading costs so far comes to ₹${Math.round(totalCost)}.`;

  return {
    spendingFlags,
    investingFlags,
    totalIdentifiedCostINR: totalCost,
    descriptiveSummary: summary,
  };
}

// ── Shared helpers ────────────────────────────────────────────────────────────

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
}

function groupByMonth(txns: Transaction[]): Record<string, Transaction[]> {
  return txns.reduce<Record<string, Transaction[]>>((acc, t) => {
    const key = t.date.slice(0, 7);
    if (!acc[key]) acc[key] = [];
    acc[key].push(t);
    return acc;
  }, {});
}

function sum(vals: number[]): number {
  return vals.reduce((a, b) => a + b, 0);
}

function avg(vals: number[]): number {
  return vals.length === 0 ? 0 : sum(vals) / vals.length;
}

function linearSlope(vals: number[]): number {
  const n = vals.length;
  if (n < 2) return 0;
  const xs = vals.map((_, i) => i);
  const xm = avg(xs);
  const ym = avg(vals);
  const num = sum(xs.map((x, i) => (x - xm) * (vals[i] - ym)));
  const den = sum(xs.map((x) => (x - xm) ** 2));
  return den === 0 ? 0 : num / den;
}
