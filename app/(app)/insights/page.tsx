'use client';

import { motion } from 'framer-motion';
import { Brain, ShoppingBag, TrendingUp } from 'lucide-react';
import { useApp } from '@/lib/context';

const INR = (n: number) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.abs(n));

const STAGGER = { show: { transition: { staggerChildren: 0.07 } } };
const FADE_UP = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

const STATUS = {
  'Detected': { background: 'var(--negative-bg)', color: 'var(--negative)' },
  'Clear': { background: 'var(--positive-bg)', color: 'var(--positive)' },
  'Not checked': { background: 'rgba(160,160,171,0.1)', color: 'var(--text-muted)' },
};
const statusOf = (item: { checked: boolean; detected: boolean }) =>
  !item.checked ? 'Not checked' : item.detected ? 'Detected' : 'Clear';

export default function InsightsPage() {
  const { findings, isLoading } = useApp();

  if (isLoading || !findings) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-48 rounded-lg" />
        {[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-28 rounded-xl" />)}
      </div>
    );
  }

  const { b1, b2, b3, b4, b5, b6 } = findings;
  const totalCost = b6.totalIdentifiedCostINR;

  const behaviourItems = [
    {
      id: 'B1',
      icon: ShoppingBag,
      title: 'Lifestyle Inflation',
      domain: 'Spending',
      checked: b1.windowMonths > 0,
      detected: b1.detected,
      detail: b1.detected
        ? `Discretionary spend rose ₹${INR(b1.slope)}/month over ${b1.windowMonths} months. If it keeps rising like this, you would be spending ₹${INR(b1.slope * 12)} a month more in a year's time.`
        : b1.windowMonths > 0
          ? 'No significant lifestyle inflation detected in the period.'
          : 'Needs at least two months of bank transactions.',
    },
    {
      id: 'B2',
      icon: ShoppingBag,
      title: 'Active Subscriptions',
      domain: 'Spending',
      checked: b1.windowMonths > 0, // both need at least two months
      detected: b2.monthlyTotal > 0,
      detail: b2.monthlyTotal > 0
        ? `₹${INR(b2.monthlyTotal)}/month across ${b2.subscriptions.length} subscription(s) still being charged, or ₹${INR(b2.monthlyTotal * 12)} a year. A statement shows what is charged, not what is used.`
        : b1.windowMonths > 0
          ? 'No active subscriptions found.'
          : 'Needs at least two months of bank transactions.',
      cost: b2.monthlyTotal > 0 ? `₹${INR(b2.monthlyTotal * 12)} a year` : undefined,
    },
    {
      id: 'B3',
      icon: TrendingUp,
      title: 'Disposition Effect',
      domain: 'Investing',
      checked: b3.tradesAnalysed > 0,
      detected: b3.dispositionGapDays > 20,
      detail: b3.tradesAnalysed > 0
        ? `Winners held avg ${b3.avgWinnerHoldDays.toFixed(0)} days vs losers ${b3.avgLoserHoldDays.toFixed(0)} days, over ${b3.tradesAnalysed} matched sales. Losing sales cost ₹${INR(b3.realisedLoss)} in total.`
        : 'Needs shares that were both bought and sold in your trades.',
    },
    {
      id: 'B4',
      icon: TrendingUp,
      title: 'Trading Costs',
      domain: 'Investing',
      checked: b4.totalTrades > 0,
      detected: b4.totalTradingCost > 10000,
      detail: b4.totalTrades > 0
        ? `${b4.totalTrades} trades: about ₹${INR(b4.totalBrokerage)} brokerage and ₹${INR(b4.totalStt)} transaction tax (0.1% delivery rate). Brokerage is estimated if your file doesn't include it.`
        : 'Needs a tradebook.',
      cost: b4.totalTrades > 0 ? `₹${INR(b4.totalTradingCost)} so far` : undefined,
    },
    {
      id: 'B5',
      icon: Brain,
      title: 'Panic-Sell Clustering',
      domain: 'Investing',
      checked: b5.checked,
      detected: b5.totalPanicSells > 0,
      detail: b5.totalPanicSells > 0
        ? `${b5.totalPanicSells} sell trade(s) within 2 days of Nifty drops >2%.`
        : b5.checked
          ? 'No panic-sell clustering detected.'
          : 'This needs your trades and daily Nifty 50 prices. Knack has no index prices for uploaded data yet.',
    },
  ];

  return (
    <motion.div initial="hidden" animate="show" variants={STAGGER} className="space-y-6">

      {/* Header */}
      <motion.div variants={FADE_UP}>
        <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>Insights</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Cross-domain behavioural summary — spending + investing unified
        </p>
      </motion.div>

      {/* Total cost card */}
      <motion.div variants={FADE_UP} className="card p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'var(--indigo-glow)' }}>
            <Brain size={22} style={{ color: 'var(--indigo)' }} />
          </div>
          <div>
            <p className="text-xs mb-1" style={{ color: 'var(--text-faint)' }}>A year of subscriptions plus trading costs so far</p>
            <p className="text-3xl font-bold tabular-nums mb-2"
              style={{ color: totalCost > 0 ? 'var(--negative)' : 'var(--positive)' }}>
              {totalCost > 0 ? `₹${INR(totalCost)}` : '₹0'}
            </p>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              {b6.descriptiveSummary}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Behavioural findings */}
      <motion.div variants={FADE_UP} className="space-y-3">
        <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Detected Patterns</h2>

        {behaviourItems.map(item => (
          <div key={item.id} className="card p-5">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                style={{ background: STATUS[statusOf(item)].background }}>
                <item.icon size={15}
                  style={{ color: STATUS[statusOf(item)].color }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="text-xs font-mono px-1.5 py-0.5 rounded"
                    style={{ background: 'rgba(160,160,171,0.1)', color: 'var(--text-faint)' }}>
                    {item.id}
                  </span>
                  <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {item.title}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--text-faint)' }}>{item.domain}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full font-medium ml-auto"
                    style={STATUS[statusOf(item)]}>
                    {statusOf(item)}
                  </span>
                </div>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{item.detail}</p>
                {'cost' in item && item.cost && (
                  <p className="text-xs mt-1.5 font-medium" style={{ color: 'var(--negative)' }}>
                    Cost: {item.cost}
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </motion.div>

      {/* Spending vs investing cross-domain */}
      {(b6.spendingFlags.length > 0 || b6.investingFlags.length > 0) && (
        <motion.div variants={FADE_UP} className="grid sm:grid-cols-2 gap-4">
          <div className="card p-5">
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <ShoppingBag size={15} style={{ color: 'var(--caution)' }} />
              Spending patterns
            </h3>
            {b6.spendingFlags.length > 0 ? (
              <ul className="space-y-2">
                {b6.spendingFlags.map((f, i) => (
                  <li key={i} className="text-sm flex items-start gap-2" style={{ color: 'var(--text-muted)' }}>
                    <span className="mt-1.5 w-1 h-1 rounded-full shrink-0" style={{ background: 'var(--caution)' }} />
                    {f}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm" style={{ color: 'var(--text-faint)' }}>No spending flags.</p>
            )}
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <TrendingUp size={15} style={{ color: 'var(--negative)' }} />
              Investing patterns
            </h3>
            {b6.investingFlags.length > 0 ? (
              <ul className="space-y-2">
                {b6.investingFlags.map((f, i) => (
                  <li key={i} className="text-sm flex items-start gap-2" style={{ color: 'var(--text-muted)' }}>
                    <span className="mt-1.5 w-1 h-1 rounded-full shrink-0" style={{ background: 'var(--negative)' }} />
                    {f}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm" style={{ color: 'var(--text-faint)' }}>No investing flags.</p>
            )}
          </div>
        </motion.div>
      )}

    </motion.div>
  );
}
