'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, TrendingUp, Brain, Target, Shield, Zap, BarChart2 } from 'lucide-react';
import { useApp } from '@/lib/context';
import { DEMO_ONLY } from '@/lib/demo-only';
import { getDemoDataSet } from '@/lib/demo-data';
import { b2Subscriptions } from '@/lib/engine/detectors';
import { m1CashFlow, m2SavingsRate } from '@/lib/engine/models';

const INR = (n: number) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);

// The preview shows what the demo really calculates.
const demoTransactions = getDemoDataSet().transactions;
const demo = {
  ...m1CashFlow(demoTransactions),
  ...m2SavingsRate(demoTransactions, 0),
  subscriptions: b2Subscriptions(demoTransactions).monthlyTotal,
};

const FADE_UP = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45 } },
};

const FEATURES = [
  {
    icon: Brain,
    title: 'Behavioural engine',
    desc: 'Detects lifestyle inflation, active subscriptions, disposition effect, trading costs, and panic-sell clustering.',
  },
  {
    icon: Target,
    title: 'Describes, never advises',
    desc: 'Every pattern comes from your own numbers, shown with the figures behind it. Knack never tells you what to buy, sell or cancel.',
  },
  {
    icon: BarChart2,
    title: 'Spending + investing, unified',
    desc: 'One read across both domains. Behavioural patterns that show up in your spending often show up in your trades too.',
  },
  {
    icon: TrendingUp,
    title: 'Portfolio clarity',
    desc: 'Holdings, allocation, and profit and loss, worked out from your trades.',
  },
  {
    icon: Zap,
    title: 'Instant demo',
    desc: 'Try on a curated sample dataset instantly — no login, no uploads. The demo is a real preview of the product.',
  },
  {
    icon: Shield,
    title: 'Private by design',
    desc: 'Your data stays yours. Files are read in your browser and never uploaded. The demo uses a fictional person.',
  },
];

export default function LandingPage() {
  const router = useRouter();
  const { setMode } = useApp();

  const handleDemo = () => {
    setMode('demo');
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Nav */}
      <header className="border-b sticky top-0 z-50 backdrop-blur-md" style={{ borderColor: 'var(--border)', background: 'rgba(11,11,15,0.85)' }}>
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <span className="font-bold text-lg tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Knack
          </span>
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              onClick={handleDemo}
              className="text-sm px-4 py-1.5 rounded-lg border transition-colors"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
            >
              Try demo
            </Link>
            {!DEMO_ONLY && <Link
              href="/connect"
              className="text-sm px-4 py-1.5 rounded-lg font-medium transition-colors"
              style={{ background: 'var(--indigo)', color: '#fff' }}
            >
              Use my data
            </Link>}
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-6 pt-20 pb-24 text-center">
          <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.08 } } }}>
            <motion.div variants={FADE_UP} className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mb-6" style={{ background: 'var(--indigo-glow)', color: 'var(--indigo)', border: '1px solid rgba(108,92,231,0.3)' }}>
              <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: 'var(--indigo)' }} />
              Demo available — no login required
            </motion.div>

            <motion.h1 variants={FADE_UP} className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight mb-6 leading-tight" style={{ color: 'var(--text-primary)' }}>
              Everyone has a tell.
              <br />
              <span style={{ color: 'var(--indigo)' }}>Knack finds yours.</span>
            </motion.h1>

            <motion.p variants={FADE_UP} className="text-lg sm:text-xl max-w-2xl mx-auto mb-10 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              One dashboard that reads across your spending and investing, and shows the habits in it, with the numbers behind each one.
            </motion.p>

            <motion.div variants={FADE_UP} className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={handleDemo}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-base font-semibold transition-all hover:opacity-90 active:scale-95"
                style={{ background: 'var(--indigo)', color: '#fff' }}
              >
                Try the demo
                <ArrowRight size={16} />
              </button>
              {!DEMO_ONLY && <Link
                href="/connect"
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-base font-medium border transition-all hover:border-zinc-500"
                style={{ borderColor: 'var(--border)', color: 'var(--text-muted)', background: 'var(--surface)' }}
              >
                Use my data
              </Link>}
            </motion.div>
          </motion.div>
        </section>

        {/* Demo preview strip */}
        <section className="max-w-6xl mx-auto px-6 pb-16">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.6 }}
            className="rounded-2xl overflow-hidden border"
            style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
          >
            {/* Fake browser chrome */}
            <div className="flex items-center gap-1.5 px-4 py-3 border-b" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
              <div className="w-3 h-3 rounded-full bg-red-500/60" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
              <div className="w-3 h-3 rounded-full bg-green-500/60" />
              <div className="ml-3 flex-1 rounded-md px-3 py-1 text-xs text-center" style={{ background: 'var(--bg)', color: 'var(--text-faint)' }}>
                knack / dashboard
              </div>
              <span className="badge-demo ml-2">Demo data</span>
            </div>
            {/* Mini dashboard preview */}
            <div className="p-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Avg Monthly Income', value: `₹${INR(demo.avgMonthlyIncome)}`, positive: true },
                { label: 'Avg Monthly Spend', value: `₹${INR(demo.avgMonthlyExpenses)}`, positive: false },
                { label: 'Savings Rate', value: `${(demo.rate * 100).toFixed(1)}%`, positive: true },
                { label: 'Subscriptions / yr', value: `₹${INR(demo.subscriptions * 12)}`, positive: false, warn: true },
              ].map(s => (
                <div key={s.label} className="rounded-xl p-4 border" style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}>
                  <p className="text-xs mb-1" style={{ color: 'var(--text-faint)' }}>{s.label}</p>
                  <p className="text-xl font-bold tabular-nums" style={{ color: s.warn ? 'var(--negative)' : s.positive ? 'var(--positive)' : 'var(--text-primary)' }}>
                    {s.value}
                  </p>
                </div>
              ))}
            </div>
            <div className="px-6 pb-4 flex items-center gap-2 text-xs" style={{ color: 'var(--text-faint)' }}>
              <span className="badge-demo">Demo data</span>
              <span>These figures come from the demo&apos;s made-up data.</span>
              <button
                onClick={handleDemo}
                className="ml-auto text-xs font-medium"
                style={{ color: 'var(--indigo)' }}
              >
                See full demo →
              </button>
            </div>
          </motion.div>
        </section>

        {/* Features grid */}
        <section className="max-w-6xl mx-auto px-6 pb-24">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.07, duration: 0.45 }}
                className="card card-hover p-6"
              >
                <div className="w-9 h-9 rounded-lg flex items-center justify-center mb-4" style={{ background: 'var(--indigo-glow)' }}>
                  <f.icon size={18} style={{ color: 'var(--indigo)' }} />
                </div>
                <h3 className="font-semibold mb-2 text-sm" style={{ color: 'var(--text-primary)' }}>{f.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* CTA strip */}
        <section className="border-t" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
          <div className="max-w-6xl mx-auto px-6 py-16 text-center">
            <h2 className="text-3xl font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
              See what your data says about you
            </h2>
            <p className="text-base mb-8 max-w-xl mx-auto" style={{ color: 'var(--text-muted)' }}>
              Start with the demo. No login needed.
            </p>
            <button
              onClick={handleDemo}
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl text-base font-semibold transition-all hover:opacity-90"
              style={{ background: 'var(--indigo)', color: '#fff' }}
            >
              Try the demo
              <ArrowRight size={16} />
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t py-6" style={{ borderColor: 'var(--border)' }}>
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
            Knack describes habits. It gives no investment advice and is not registered with SEBI as an investment adviser.
          </p>
          <Link href="/privacy" className="text-xs" style={{ color: 'var(--text-faint)' }}>Privacy</Link>
        </div>
      </footer>
    </div>
  );
}
