'use client';

import { useMemo, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis } from 'recharts';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useApp } from '@/lib/context';
import { DEMO_ONLY } from '@/lib/demo-only';

const INR = (n: number) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.abs(n));
const PCT = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;

const PRICE_CONSENT = 'knack_live_prices';

const SECTOR_COLORS: Record<string, string> = {
  Banking: '#6C5CE7',
  Technology: '#4ECDC4',
  'Oil & Gas': '#F59E0B',
  Fintech: '#EF4444',
  'Consumer Tech': '#22C55E',
};

const STAGGER = { show: { transition: { staggerChildren: 0.07 } } };
const FADE_UP = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

export default function PortfolioPage() {
  const { dataSet, findings, isLoading, mode, updateHoldingPrices } = useApp();
  const [refreshing, setRefreshing] = useState(false);
  const [pricesAt, setPricesAt] = useState<string | null>(null);
  const [priceProblem, setPriceProblem] = useState('');
  const [asking, setAsking] = useState(false);

  const refreshPrices = useCallback(async () => {
    if (!dataSet?.holdings.length || mode === 'demo') return;
    setRefreshing(true);
    try {
      const symbols = [...new Set(dataSet.holdings.map(h => h.symbol))];
      const res = await fetch('/api/market', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbols }),
      });
      if (res.ok) {
        const { prices, fetchedAt } = await res.json() as { prices: Record<string, number>; fetchedAt: string };
        if (Object.keys(prices).length) {
          updateHoldingPrices(prices);
          setPricesAt(fetchedAt);
        }
        const missing = symbols.filter(s => !(s in prices));
        setPriceProblem(missing.length ? `No live price found for ${missing.join(', ')}.` : '');
      } else {
        setPriceProblem('Live prices are not available right now.');
      }
    } catch {
      setPriceProblem('Live prices are not available right now.');
    } finally {
      setRefreshing(false);
    }
  }, [dataSet, mode, updateHoldingPrices]);

  // Symbols leave the device, so nothing is sent until the user has agreed once in this browser.
  const askOrRefresh = () => {
    if (localStorage.getItem(PRICE_CONSENT) === '1') refreshPrices();
    else setAsking(true);
  };
  const agree = () => {
    localStorage.setItem(PRICE_CONSENT, '1');
    setAsking(false);
    refreshPrices();
  };

  const totalValue = useMemo(() =>
    dataSet?.holdings.reduce((s, h) => s + h.currentValue, 0) ?? 0,
    [dataSet]);

  const totalCost = useMemo(() =>
    dataSet?.holdings.reduce((s, h) => s + h.avgCost * h.quantity, 0) ?? 0,
    [dataSet]);

  const totalPnL = totalValue - totalCost;

  const allocationData = useMemo(() => {
    if (!dataSet) return [];
    const colors = Object.values(SECTOR_COLORS); // for stocks whose sector isn't known
    return dataSet.holdings.map((h, i) => ({
      name: h.symbol,
      value: h.currentValue,
      pct: (h.currentValue / totalValue) * 100,
      color: SECTOR_COLORS[h.sector] ?? colors[i % colors.length],
    }));
  }, [dataSet, totalValue]);

  const concentrated = dataSet?.holdings.filter(h => (h.currentValue / totalValue) > 0.35) ?? [];

  const pnlByStock = useMemo(() => {
    if (!dataSet) return [];
    return dataSet.holdings.map(h => ({
      symbol: h.symbol,
      pnl: Math.round(h.unrealisedPnL),
      pct: h.unrealisedPnLPct,
    })).sort((a, b) => b.pnl - a.pnl);
  }, [dataSet]);

  if (isLoading || !dataSet || !findings) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-40 rounded-lg" />
        <div className="grid grid-cols-3 gap-3">{[1,2,3].map(i => <div key={i} className="skeleton h-24 rounded-xl" />)}</div>
        <div className="skeleton h-64 rounded-xl" />
      </div>
    );
  }

  if (!dataSet.holdings.length) {
    return (
      <div className="card p-8 text-center">
        <h1 className="text-xl font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>No holdings yet</h1>
        <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
          {dataSet.trades.length
            ? 'Your uploaded trades have been fully sold.'
            : 'Upload a tradebook and Knack will work out what you still own.'}
        </p>
        <Link href="/connect" className="text-sm font-medium" style={{ color: 'var(--indigo)' }}>Upload a tradebook →</Link>
      </div>
    );
  }

  const { b3, b4, b5 } = findings;
  const oldPrices = dataSet.holdings.some(h => h.priceDate);

  return (
    <motion.div initial="hidden" animate="show" variants={STAGGER} className="space-y-6">

      {/* Header */}
      <motion.div variants={FADE_UP} className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>Portfolio</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {dataSet.holdings.length} holdings
            {pricesAt && <span style={{ color: 'var(--text-faint)' }}> · prices refreshed {new Date(pricesAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>}
          </p>
        </div>
        {mode === 'mydata' && !DEMO_ONLY && (
          <button
            onClick={askOrRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border shrink-0 transition-colors disabled:opacity-50"
            style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
          >
            <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'Refreshing…' : 'Live prices'}
          </button>
        )}
      </motion.div>

      {asking && (
        <section aria-labelledby="price-notice" className="card p-5 space-y-3 text-sm" style={{ borderColor: 'var(--indigo)', color: 'var(--text-muted)' }}>
          <h2 id="price-notice" className="font-semibold" style={{ color: 'var(--text-primary)' }}>Before looking up live prices</h2>
          <p>
            <strong style={{ color: 'var(--text-primary)' }}>Sent:</strong> only the symbols of the stocks you hold ({dataSet.holdings.slice(0, 3).map(h => h.symbol).join(', ')}{dataSet.holdings.length > 3 ? ` and ${dataSet.holdings.length - 3} more` : ''}). They go through Knack&apos;s server to Yahoo Finance to fetch prices, and Knack doesn&apos;t save them.
          </p>
          <p>
            <strong style={{ color: 'var(--text-primary)' }}>Stays in this browser:</strong> your files, how many shares you own, what you paid, and all your bank data.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button onClick={agree} autoFocus className="px-4 py-2 rounded-lg font-medium" style={{ background: '#6350e0', color: '#fff' }}>Send symbols and get prices</button>
            <button onClick={() => setAsking(false)} className="px-4 py-2 rounded-lg border" style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}>Not now</button>
          </div>
        </section>
      )}

      {mode === 'mydata' && (
        <motion.div variants={FADE_UP} className="card p-4 text-xs space-y-1" style={{ color: 'var(--text-muted)' }}>
          <p>Worked out from your uploaded trades. Shares bought before them, bonus issues and splits are not included.</p>
          {oldPrices && <p style={{ color: 'var(--caution)' }}>Prices with a date are from your last trade in that stock, not today&apos;s price.</p>}
          {priceProblem && <p style={{ color: 'var(--negative)' }}>{priceProblem}</p>}
        </motion.div>
      )}

      {/* KPI cards */}
      <motion.div variants={FADE_UP} className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="card p-5">
          <p className="text-xs mb-1" style={{ color: 'var(--text-faint)' }}>Portfolio Value</p>
          <p className="text-2xl font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>₹{INR(totalValue)}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs mb-1" style={{ color: 'var(--text-faint)' }}>Unrealised P&L</p>
          <p className="text-2xl font-bold tabular-nums" style={{ color: totalPnL >= 0 ? 'var(--positive)' : 'var(--negative)' }}>
            {totalPnL >= 0 ? '+' : '-'}₹{INR(totalPnL)}
          </p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {PCT(((totalValue - totalCost) / totalCost) * 100)} overall
          </p>
        </div>
        <div className="card p-5 col-span-2 sm:col-span-1">
          <p className="text-xs mb-1" style={{ color: 'var(--text-faint)' }}>Holdings</p>
          <p className="text-2xl font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>{dataSet.holdings.length}</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {dataSet.holdings.filter(h => h.unrealisedPnL >= 0).length} winners · {dataSet.holdings.filter(h => h.unrealisedPnL < 0).length} losers
          </p>
        </div>
      </motion.div>

      {/* Alerts */}
      {concentrated.length > 0 && (
        <motion.div variants={FADE_UP} className="space-y-2">
          {concentrated.map(h => (
            <div key={h.id} className="flex items-start gap-3 p-4 rounded-xl border"
              style={{ background: 'var(--caution-bg)', borderColor: 'rgba(245,158,11,0.25)' }}>
              <AlertTriangle size={16} style={{ color: 'var(--caution)', flexShrink: 0, marginTop: 2 }} />
              <div className="min-w-0">
                <p className="text-sm font-medium" style={{ color: 'var(--caution)' }}>
                  {h.symbol} at {((h.currentValue / totalValue) * 100).toFixed(0)}% of your portfolio
                </p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  More than a third of the value is in this one stock.
                </p>
              </div>
            </div>
          ))}
        </motion.div>
      )}

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Allocation donut */}
        <motion.div variants={FADE_UP} className="card p-5">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Allocation</h2>
          <div className="flex items-center gap-4">
            <div style={{ width: 160, height: 160, flexShrink: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={allocationData} cx="50%" cy="50%" innerRadius={50} outerRadius={72} dataKey="value" stroke="none">
                    {allocationData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                    formatter={(v: unknown) => [`₹${INR(v as number)}`]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 flex-1 min-w-0">
              {allocationData.map(d => (
                <div key={d.name} className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ background: d.color }} />
                  <span className="text-xs flex-1 truncate" style={{ color: 'var(--text-muted)' }}>{d.name}</span>
                  <span className="text-xs font-medium tabular-nums" style={{ color: 'var(--text-primary)' }}>{d.pct.toFixed(0)}%</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* P&L by stock */}
        <motion.div variants={FADE_UP} className="card p-5">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Unrealised P&L by Stock</h2>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pnlByStock} layout="vertical" margin={{ left: 4, right: 16 }}>
                <XAxis type="number" tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 10, fill: 'var(--text-faint)' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="symbol" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} width={72} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                  formatter={(v: unknown) => { const n = v as number; return [`${n >= 0 ? '+' : ''}₹${INR(n)}`, 'P&L']; }}
                />
                <Bar dataKey="pnl" radius={[0, 4, 4, 0]}>
                  {pnlByStock.map((entry, i) => (
                    <Cell key={i} fill={entry.pnl >= 0 ? 'var(--positive)' : 'var(--negative)'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Holdings table */}
      <motion.div variants={FADE_UP} className="card overflow-hidden">
        <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Holdings</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--border)' }}>
                {['Stock', 'Qty', 'Avg Cost', 'CMP', 'Current Value', 'P&L', '%'].map(h => (
                  <th key={h} className="text-left py-3 px-4 text-xs font-medium" style={{ color: 'var(--text-faint)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dataSet.holdings.map(h => {
                const pct = (h.currentValue / totalValue) * 100;
                return (
                  <tr key={h.id} className="border-b last:border-0 hover:bg-white/[0.02] transition-colors"
                    style={{ borderColor: 'var(--border)' }}>
                    <td className="py-3 px-4">
                      <div>
                        <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{h.symbol}</p>
                        <p className="text-xs" style={{ color: 'var(--text-faint)' }}>{h.sector}</p>
                      </div>
                    </td>
                    <td className="py-3 px-4 tabular-nums" style={{ color: 'var(--text-muted)' }}>{h.quantity}</td>
                    <td className="py-3 px-4 tabular-nums" style={{ color: 'var(--text-muted)' }}>₹{INR(h.avgCost)}</td>
                    <td className="py-3 px-4 tabular-nums" style={{ color: 'var(--text-primary)' }}>
                      ₹{INR(h.currentPrice)}
                      {h.priceDate && <span className="block text-xs" style={{ color: 'var(--text-faint)' }}>{h.priceDate}</span>}
                    </td>
                    <td className="py-3 px-4 tabular-nums" style={{ color: 'var(--text-primary)' }}>
                      ₹{INR(h.currentValue)}
                      <span className="ml-1 text-xs" style={{ color: 'var(--text-faint)' }}>{pct.toFixed(0)}%</span>
                    </td>
                    <td className="py-3 px-4 tabular-nums" style={{ color: h.unrealisedPnL >= 0 ? 'var(--positive)' : 'var(--negative)' }}>
                      {h.unrealisedPnL >= 0 ? '+' : '-'}₹{INR(h.unrealisedPnL)}
                    </td>
                    <td className="py-3 px-4 tabular-nums" style={{ color: h.unrealisedPnLPct >= 0 ? 'var(--positive)' : 'var(--negative)' }}>
                      {h.unrealisedPnLPct >= 0 ? '+' : ''}{h.unrealisedPnLPct.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Investing behaviour */}
      <motion.div variants={FADE_UP} className="card p-5 space-y-4">
        <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Investing Behaviour</h2>

        {b3.tradesAnalysed > 0 && (
          <div className="flex items-start gap-3 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
            <div className="flex-1">
              <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Disposition effect</p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Winners held avg {b3.avgWinnerHoldDays.toFixed(0)} days · Losers held avg {b3.avgLoserHoldDays.toFixed(0)} days
                · Gap: {b3.dispositionGapDays.toFixed(0)} days
              </p>
            </div>
            <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: b3.dispositionGapDays > 20 ? 'var(--negative-bg)' : 'var(--positive-bg)', color: b3.dispositionGapDays > 20 ? 'var(--negative)' : 'var(--positive)' }}>
              {b3.dispositionGapDays > 20 ? 'Detected' : 'Normal'}
            </span>
          </div>
        )}

        {b4.totalTrades > 0 && (
          <div className="flex items-start gap-3 py-3 border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
            <div className="flex-1">
              <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Trading costs</p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {b4.totalTrades} trades · Brokerage about ₹{INR(b4.totalBrokerage)} · Transaction tax about ₹{INR(b4.totalStt)}
              </p>
            </div>
          </div>
        )}

        {b5.totalPanicSells > 0 && (
          <div className="flex items-start gap-3 py-3">
            <div className="flex-1">
              <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Panic-sell clustering</p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {b5.totalPanicSells} sell(s) within 2 days of Nifty drops &gt;2%
              </p>
            </div>
            <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--negative-bg)', color: 'var(--negative)' }}>
              {b5.panicSellEvents.length} events
            </span>
          </div>
        )}
      </motion.div>

    </motion.div>
  );
}
