'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Sliders, TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';
import { useApp } from '@/lib/context';
import { DISCRETIONARY } from '@/lib/engine/detectors';

const INR = (n: number) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.abs(n));
const PCT = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;
const STAGGER = { show: { transition: { staggerChildren: 0.07 } } };
const FADE_UP = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

interface SliderRowProps {
  label: string;
  sub: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: 'pct' | 'inr';
  onChange: (v: number) => void;
}

function SliderRow({ label, sub, value, min, max, step, unit, onChange }: SliderRowProps) {
  const display = unit === 'pct'
    ? `${value >= 0 ? '+' : ''}${value}%`
    : value >= 0 ? `+₹${INR(value)}` : `-₹${INR(value)}`;
  const color = value > 0 ? 'var(--positive)' : value < 0 ? 'var(--negative)' : 'var(--text-faint)';

  return (
    <div className="py-3 border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
      <div className="flex justify-between items-start mb-2">
        <div>
          <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{label}</p>
          <p className="text-xs" style={{ color: 'var(--text-faint)' }}>{sub}</p>
        </div>
        <span className="text-sm font-mono tabular-nums font-semibold" style={{ color }}>{display}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded appearance-none cursor-pointer"
        style={{ accentColor: 'var(--indigo)' }}
      />
    </div>
  );
}

function Delta({ label, current, next, positive }: { label: string; current: number; next: number; positive?: boolean }) {
  const delta = Math.round(next - current);
  const isGood = positive ? delta >= 0 : delta <= 0;
  return (
    <div className="card p-4">
      <p className="text-xs mb-1" style={{ color: 'var(--text-faint)' }}>{label}</p>
      <p className="text-lg font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>
        ₹{INR(next)}
      </p>
      {delta !== 0 && (
        <p className="text-xs tabular-nums mt-0.5" style={{ color: isGood ? 'var(--positive)' : 'var(--negative)' }}>
          {delta > 0 ? '+' : ''}₹{INR(delta)} vs now
        </p>
      )}
    </div>
  );
}

export default function ScenariosPage() {
  const { findings, dataSet, isLoading } = useApp();

  const [incomeChg, setIncomeChg] = useState(0);
  const [rentChg, setRentChg] = useState(0);
  const [discChg, setDiscChg] = useState(0);
  const [extraSip, setExtraSip] = useState(0);

  const reset = () => { setIncomeChg(0); setRentChg(0); setDiscChg(0); setExtraSip(0); };
  const isDirty = incomeChg !== 0 || rentChg !== 0 || discChg !== 0 || extraSip !== 0;

  const result = useMemo(() => {
    if (!findings || !dataSet) return null;
    const { avgMonthlyIncome, avgMonthlyExpenses } = findings.cashFlow;

    const months = new Set(dataSet.transactions.map(t => t.date.slice(0, 7))).size || 1;
    const monthlySpend = (categories: string[]) => dataSet.transactions
      .filter(t => t.amount < 0 && categories.includes(t.category))
      .reduce((total, t) => total - t.amount, 0) / months;
    const rentBase = monthlySpend(['Rent', 'EMI']);
    const discBase = monthlySpend(DISCRETIONARY);
    const fixedRest = avgMonthlyExpenses - rentBase - discBase;

    const newIncome = avgMonthlyIncome * (1 + incomeChg / 100);
    const newRent = rentBase * (1 + rentChg / 100);
    const newDisc = discBase * (1 + discChg / 100);
    const newExpenses = newRent + newDisc + fixedRest + Math.max(extraSip, 0);
    const newSurplus = newIncome - newExpenses;
    const baseSurplus = avgMonthlyIncome - avgMonthlyExpenses;

    return {
      baseSurplus: Math.round(baseSurplus),
      newIncome: Math.round(newIncome),
      newExpenses: Math.round(newExpenses),
      newSurplus: Math.round(newSurplus),
      newSavingsRate: newIncome > 0 ? Math.max(0, newSurplus / newIncome) : 0,
      baseSavingsRate: avgMonthlyIncome > 0 ? Math.max(0, baseSurplus / avgMonthlyIncome) : 0,
      annual12mDelta: Math.round((newSurplus - baseSurplus) * 12),
    };
  }, [findings, dataSet, incomeChg, rentChg, discChg, extraSip]);

  if (isLoading || !findings) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-48 rounded-lg" />
        {[1, 2].map(i => <div key={i} className="skeleton h-40 rounded-xl" />)}
      </div>
    );
  }

  return (
    <motion.div initial="hidden" animate="show" variants={STAGGER} className="max-w-2xl space-y-6">

      <motion.div variants={FADE_UP} className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>What If</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Adjust the sliders to model changes to your income, rent, or spending and see the impact instantly.
          </p>
        </div>
        {isDirty && (
          <button onClick={reset} className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border shrink-0"
            style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
            <RefreshCw size={12} />
            Reset
          </button>
        )}
      </motion.div>

      {/* Sliders */}
      <motion.div variants={FADE_UP} className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Sliders size={15} style={{ color: 'var(--indigo)' }} />
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Adjust variables</h2>
        </div>
        <SliderRow label="Income" sub="Change in monthly take-home" value={incomeChg} min={-40} max={60} step={2} unit="pct" onChange={setIncomeChg} />
        <SliderRow label="Rent / Housing" sub="Change to monthly rent or EMI" value={rentChg} min={-30} max={100} step={5} unit="pct" onChange={setRentChg} />
        <SliderRow label="Discretionary spend" sub="Dining, shopping, entertainment, travel" value={discChg} min={-60} max={60} step={5} unit="pct" onChange={setDiscChg} />
        <SliderRow label="Extra monthly SIP / investment" sub="Additional amount invested per month" value={extraSip} min={-50000} max={100000} step={1000} unit="inr" onChange={setExtraSip} />
      </motion.div>

      {/* Results */}
      {result && (
        <motion.div variants={FADE_UP} className="space-y-4">
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            {isDirty ? 'Scenario outcome' : 'Baseline (no changes)'}
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <Delta label="Monthly income" current={findings.cashFlow.avgMonthlyIncome} next={result.newIncome} positive />
            <Delta label="Monthly expenses" current={findings.cashFlow.avgMonthlyExpenses} next={result.newExpenses} />
          </div>

          {/* Surplus + savings rate highlight */}
          <div className="card p-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs mb-1" style={{ color: 'var(--text-faint)' }}>Monthly surplus</p>
                <p className="text-2xl font-bold tabular-nums"
                  style={{ color: result.newSurplus >= 0 ? 'var(--positive)' : 'var(--negative)' }}>
                  {result.newSurplus >= 0 ? '₹' : '-₹'}{INR(result.newSurplus)}
                </p>
                {isDirty && result.newSurplus !== result.baseSurplus && (
                  <p className="text-xs tabular-nums mt-0.5"
                    style={{ color: result.newSurplus > result.baseSurplus ? 'var(--positive)' : 'var(--negative)' }}>
                    {result.newSurplus > result.baseSurplus ? '+' : ''}₹{INR(result.newSurplus - result.baseSurplus)} vs now
                  </p>
                )}
              </div>
              <div>
                <p className="text-xs mb-1" style={{ color: 'var(--text-faint)' }}>Savings rate</p>
                <p className="text-2xl font-bold tabular-nums"
                  style={{ color: result.newSavingsRate >= 0.2 ? 'var(--positive)' : result.newSavingsRate >= 0.1 ? 'var(--caution)' : 'var(--negative)' }}>
                  {(result.newSavingsRate * 100).toFixed(1)}%
                </p>
                {isDirty && (
                  <p className="text-xs tabular-nums mt-0.5"
                    style={{ color: result.newSavingsRate >= result.baseSavingsRate ? 'var(--positive)' : 'var(--negative)' }}>
                    {PCT((result.newSavingsRate - result.baseSavingsRate) * 100)} vs now
                  </p>
                )}
              </div>
            </div>

            {isDirty && (
              <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
                <div className="flex items-center gap-2">
                  {result.annual12mDelta >= 0
                    ? <TrendingUp size={15} style={{ color: 'var(--positive)' }} />
                    : <TrendingDown size={15} style={{ color: 'var(--negative)' }} />
                  }
                  <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                    12-month cumulative impact:
                    <strong className="ml-1 tabular-nums" style={{ color: result.annual12mDelta >= 0 ? 'var(--positive)' : 'var(--negative)' }}>
                      {result.annual12mDelta >= 0 ? '+₹' : '-₹'}{INR(result.annual12mDelta)}
                    </strong>
                  </span>
                </div>
              </div>
            )}
          </div>

          {result.newSurplus < 0 && (
            <div className="flex items-start gap-3 p-4 rounded-xl border"
              style={{ background: 'var(--negative-bg)', borderColor: 'rgba(239,68,68,0.25)' }}>
              <TrendingDown size={14} style={{ color: 'var(--negative)', marginTop: 2, flexShrink: 0 }} />
              <p className="text-xs" style={{ color: 'var(--negative)' }}>
                This scenario results in a monthly deficit. You would need to draw down savings or take on debt to cover expenses.
              </p>
            </div>
          )}
        </motion.div>
      )}

      <motion.div variants={FADE_UP} className="text-xs p-3 rounded-xl border"
        style={{ borderColor: 'var(--border)', color: 'var(--text-faint)', background: 'var(--surface)' }}>
        Worked out from your average monthly rent and EMI, and your dining, shopping, entertainment, travel, subscription and personal care spending. It is a calculator, not a plan.
      </motion.div>

    </motion.div>
  );
}
