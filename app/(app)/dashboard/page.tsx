'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, Cell,
} from 'recharts';
import { TrendingUp, TrendingDown, Wallet } from 'lucide-react';
import { useApp } from '@/lib/context';
import Link from 'next/link';

const INR = (n: number) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.abs(n));
const PCT = (n: number) => `${(n * 100).toFixed(1)}%`;

function SkeletonCard() {
  return <div className="skeleton h-28 rounded-xl" />;
}

function StatCard({ label, value, sub, positive }: { label: string; value: string; sub?: string; positive?: boolean }) {
  return (
    <div className="card p-5">
      <p className="text-xs mb-1" style={{ color: 'var(--text-faint)' }}>{label}</p>
      <p className="text-2xl font-bold tabular-nums mb-1"
        style={{ color: positive === true ? 'var(--positive)' : positive === false ? 'var(--negative)' : 'var(--text-primary)' }}>
        {value}
      </p>
      {sub && <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{sub}</p>}
    </div>
  );
}

const CATEGORY_COLORS = [
  '#6C5CE7', '#4ECDC4', '#F59E0B', '#EF4444', '#22C55E',
  '#3B82F6', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316',
];

const STAGGER = {
  show: { transition: { staggerChildren: 0.06 } },
};
const FADE_UP = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

export default function DashboardPage() {
  const { dataSet, findings, isLoading, mode } = useApp();

  const categorySpend = useMemo(() => {
    if (!dataSet) return [];
    return Object.entries(
      dataSet.transactions
        .filter(t => t.amount < 0)
        .reduce<Record<string, number>>((acc, t) => {
          acc[t.category] = (acc[t.category] ?? 0) + Math.abs(t.amount);
          return acc;
        }, {})
    )
      .map(([name, value]) => ({ name, value: Math.round(value) }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [dataSet]);

  const monthlyTrend = useMemo(() => {
    if (!dataSet) return [];
    const grouped = dataSet.transactions.reduce<Record<string, { income: number; expense: number }>>((acc, t) => {
      const key = t.date.slice(0, 7);
      if (!acc[key]) acc[key] = { income: 0, expense: 0 };
      if (t.amount > 0) acc[key].income += t.amount;
      else acc[key].expense += Math.abs(t.amount);
      return acc;
    }, {});
    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, vals]) => ({
        month: month.slice(2), // YY-MM
        income: Math.round(vals.income),
        expense: Math.round(vals.expense),
      }));
  }, [dataSet]);

  const cashFlowChart = useMemo(() => {
    if (!findings) return [];
    const cf = findings.cashFlow;
    return [
      { label: 'Now', balance: 0 },
      { label: '+30d', balance: Math.round(cf.day30) },
      { label: '+60d', balance: Math.round(cf.day60) },
      { label: '+90d', balance: Math.round(cf.day90) },
    ];
  }, [findings]);

  if (isLoading || !findings || !dataSet) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-48 rounded-lg" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map(i => <SkeletonCard key={i} />)}
        </div>
        <div className="skeleton h-64 rounded-xl" />
      </div>
    );
  }

  const { cashFlow, savingsRate, b1, b2 } = findings;
  const months = [...new Set(dataSet.transactions.map(t => t.date.slice(0, 7)))].sort();
  const monthName = (m: string) => new Date(`${m}-01`).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  const period = !months.length ? 'No bank transactions yet'
    : months.length === 1 ? monthName(months[0])
    : `${months.length} months · ${monthName(months[0])} – ${monthName(months[months.length - 1])}`;

  return (
    <motion.div initial="hidden" animate="show" variants={STAGGER} className="space-y-6">

      {/* Header */}
      <motion.div variants={FADE_UP} className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
            {mode === 'demo' ? "Arjun's Dashboard" : 'My Dashboard'}
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {period}
          </p>
        </div>
      </motion.div>

      {/* KPI cards */}
      <motion.div variants={FADE_UP} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          label="Avg Monthly Income"
          value={`₹${INR(cashFlow.avgMonthlyIncome)}`}
          positive={true}
        />
        <StatCard
          label="Avg Monthly Spend"
          value={`₹${INR(cashFlow.avgMonthlyExpenses)}`}
        />
        <StatCard
          label="Savings Rate"
          value={PCT(savingsRate.rate)}
          sub="of gross income"
          positive={savingsRate.rate > 0.2}
        />
        <StatCard
          label="Costs Found"
          value={`₹${INR(findings.b6.totalIdentifiedCostINR)}`}
          sub="yearly subscriptions + trading"
          positive={false}
        />
      </motion.div>

      {/* Behavioural findings strip */}
      {(b1.detected || b2.monthlyTotal > 0) && (
        <motion.div variants={FADE_UP} className="space-y-2">
          {b1.detected && (
            <div className="flex items-start gap-3 p-4 rounded-xl border"
              style={{ background: 'var(--caution-bg)', borderColor: 'rgba(245,158,11,0.25)' }}>
              <TrendingUp size={16} style={{ color: 'var(--caution)', marginTop: 2, flexShrink: 0 }} />
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--caution)' }}>Lifestyle inflation detected</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Discretionary spend rose ~₹{INR(b1.slope)}/month over {b1.windowMonths} months.
                  Base: ₹{INR(b1.baseMonthlyDiscretionary)} → Now: ₹{INR(b1.latestMonthlyDiscretionary)}.
                </p>
              </div>
            </div>
          )}
          {b2.monthlyTotal > 0 && (
            <div className="flex items-start gap-3 p-4 rounded-xl border"
              style={{ background: 'var(--negative-bg)', borderColor: 'rgba(239,68,68,0.25)' }}>
              <TrendingDown size={16} style={{ color: 'var(--negative)', marginTop: 2, flexShrink: 0 }} />
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--negative)' }}>Active subscriptions</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  ₹{INR(b2.monthlyTotal)}/month across {b2.subscriptions.length} subscription{b2.subscriptions.length > 1 ? 's' : ''} that {b2.subscriptions.length > 1 ? 'are' : 'is'} still being charged.
                </p>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Charts row */}
      <div className="grid md:grid-cols-2 gap-4">

        {/* Spend by category */}
        <motion.div variants={FADE_UP} className="card p-5">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Spend by Category</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categorySpend} layout="vertical" margin={{ left: 4, right: 16 }}>
                <XAxis type="number" tickFormatter={v => `₹${INR(v)}`} tick={{ fontSize: 10, fill: 'var(--text-faint)' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} width={88} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                  formatter={(v: unknown) => [`₹${INR(v as number)}`, 'Total']}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {categorySpend.map((_, i) => (
                    <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Monthly income vs expense */}
        <motion.div variants={FADE_UP} className="card p-5">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Monthly Income vs Spend</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrend} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-faint)' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 10, fill: 'var(--text-faint)' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                  formatter={(v: unknown) => [`₹${INR(v as number)}`]}
                />
                <Bar dataKey="income" name="Income" fill="#22C55E" radius={[3, 3, 0, 0]} />
                <Bar dataKey="expense" name="Spend" fill="#EF4444" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Cash flow projection */}
      <motion.div variants={FADE_UP} className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Cash Flow Projection</h2>
          <span className="text-xs" style={{ color: 'var(--text-faint)' }}>Based on avg monthly pattern</span>
        </div>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={cashFlowChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-faint)' }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={v => `₹${INR(v)}`} tick={{ fontSize: 10, fill: 'var(--text-faint)' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                formatter={(v: unknown) => [`₹${INR(v as number)}`, 'Est. balance']}
              />
              <Line type="monotone" dataKey="balance" stroke="var(--indigo)" strokeWidth={2.5} dot={{ fill: 'var(--indigo)', r: 4 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Subscriptions */}
      {b2.subscriptions.length > 0 && (
        <motion.div variants={FADE_UP} className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Active Subscriptions</h2>
            <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--negative-bg)', color: 'var(--negative)' }}>
              ₹{INR(b2.monthlyTotal)}/mo
            </span>
          </div>
          <div className="space-y-2">
            {b2.subscriptions.map((c, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b last:border-0"
                style={{ borderColor: 'var(--border)' }}>
                <div>
                  <p className="text-sm" style={{ color: 'var(--text-primary)' }}>{c.description}</p>
                  <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
                    Charged {c.charges} times · last on {c.lastCharged}
                  </p>
                </div>
                <span className="tabular-nums text-sm font-medium" style={{ color: 'var(--negative)' }}>
                  ₹{INR(c.monthlyAmount)}/mo
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Summary card */}
      <motion.div variants={FADE_UP} className="card p-5">
        <div className="flex items-start gap-3">
          <Wallet size={18} style={{ color: 'var(--indigo)', flexShrink: 0, marginTop: 2 }} />
          <div>
            <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
              {findings.b6.descriptiveSummary}
            </p>
            <div className="mt-3 flex gap-3">
              <Link href="/insights" className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Full insights →
              </Link>
            </div>
          </div>
        </div>
      </motion.div>

    </motion.div>
  );
}
