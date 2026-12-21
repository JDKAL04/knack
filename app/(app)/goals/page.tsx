'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Target, PiggyBank, Check, Trash2, TrendingUp } from 'lucide-react';
import { useApp } from '@/lib/context';
import type { AllocationGoal, SavingsGoal } from '@/lib/types';

const INR = (n: number) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.abs(n));

const STAGGER = { show: { transition: { staggerChildren: 0.07 } } };
const FADE_UP = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

// ── Allocation goal editor ─────────────────────────────────────────────────────

function AllocationEditor({ existing, onSave }: {
  existing?: AllocationGoal;
  onSave: (payload: AllocationGoal) => void;
}) {
  const [eq, setEq] = useState(existing?.equity ?? 60);
  const [debt, setDebt] = useState(existing?.debt ?? 30);
  const [gold, setGold] = useState(existing?.gold ?? 5);
  const [other, setOther] = useState(existing?.other ?? 5);

  const total = eq + debt + gold + other;
  const valid = total === 100;

  return (
    <div className="space-y-4">
      {[
        { label: 'Equity', value: eq, set: setEq, color: 'var(--indigo)' },
        { label: 'Debt / Fixed Income', value: debt, set: setDebt, color: 'var(--positive)' },
        { label: 'Gold', value: gold, set: setGold, color: 'var(--caution)' },
        { label: 'Other', value: other, set: setOther, color: 'var(--text-faint)' },
      ].map(({ label, value, set, color }) => (
        <div key={label}>
          <div className="flex justify-between mb-1">
            <label className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</label>
            <span className="text-xs font-mono tabular-nums" style={{ color }}>{value}%</span>
          </div>
          <input
            type="range" min={0} max={100} value={value}
            onChange={e => set(Number(e.target.value))}
            className="w-full h-1.5 rounded appearance-none cursor-pointer"
            style={{ accentColor: color }}
          />
        </div>
      ))}

      <div className="flex items-center justify-between pt-2">
        <div className="text-sm" style={{ color: total === 100 ? 'var(--positive)' : 'var(--negative)' }}>
          Total: <span className="font-bold tabular-nums">{total}%</span>
          {total !== 100 && <span className="ml-1 text-xs">(must equal 100%)</span>}
        </div>
        <button
          onClick={() => valid && onSave({ equity: eq, debt, gold, other })}
          disabled={!valid}
          className="px-4 py-1.5 rounded-lg text-sm font-medium transition-opacity"
          style={{ background: valid ? 'var(--indigo)' : 'var(--surface-hover)', color: valid ? '#fff' : 'var(--text-faint)', opacity: valid ? 1 : 0.5 }}
        >
          <Check size={13} className="inline mr-1" />Save
        </button>
      </div>
    </div>
  );
}

// ── Savings goal editor ────────────────────────────────────────────────────────

function SavingsEditor({ existing, onSave }: {
  existing?: SavingsGoal;
  onSave: (payload: SavingsGoal) => void;
}) {
  const [amount, setAmount] = useState(existing?.monthlyAmount?.toString() ?? '50000');
  const num = Number(amount.replace(/[^0-9]/g, ''));
  const valid = num > 0;

  return (
    <div className="space-y-4">
      <div>
        <label className="text-xs mb-2 block" style={{ color: 'var(--text-muted)' }}>Monthly savings target (INR)</label>
        <div className="flex items-center gap-2">
          <span className="text-lg" style={{ color: 'var(--text-faint)' }}>₹</span>
          <input
            type="text"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            className="flex-1 rounded-lg px-3 py-2 text-sm border tabular-nums"
            style={{ background: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            placeholder="50000"
          />
        </div>
        {valid && (
          <p className="text-xs mt-1" style={{ color: 'var(--text-faint)' }}>
            ₹{INR(num * 12)}/year · ₹{INR(num * 12 * 10)} over 10 years (excluding returns)
          </p>
        )}
      </div>
      <div className="flex justify-end">
        <button
          onClick={() => valid && onSave({ monthlyAmount: num })}
          disabled={!valid}
          className="px-4 py-1.5 rounded-lg text-sm font-medium"
          style={{ background: valid ? 'var(--indigo)' : 'var(--surface-hover)', color: valid ? '#fff' : 'var(--text-faint)', opacity: valid ? 1 : 0.5 }}
        >
          <Check size={13} className="inline mr-1" />Save
        </button>
      </div>
    </div>
  );
}

// ── Allocation progress bar ────────────────────────────────────────────────────

function AllocationBar({ label, current, target, color }: {
  label: string; current: number; target: number; color: string;
}) {
  const gap = current - target;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
        <span>{label}</span>
        <span className="tabular-nums">
          {current.toFixed(0)}% <span style={{ color: 'var(--text-faint)' }}>/ {target}% target</span>
          <span className="ml-1" style={{ color: gap > 5 ? 'var(--negative)' : gap < -5 ? 'var(--caution)' : 'var(--positive)' }}>
            {gap > 0 ? `+${gap.toFixed(0)}%` : `${gap.toFixed(0)}%`}
          </span>
        </span>
      </div>
      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-hover)' }}>
        <div className="h-full rounded-full" style={{ width: `${Math.min(current, 100)}%`, background: color }} />
      </div>
    </div>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function GoalsPage() {
  const { goals, setGoal, removeGoal, findings, dataSet, isLoading } = useApp();

  const [editingAlloc, setEditingAlloc] = useState(false);
  const [editingSavings, setEditingSavings] = useState(false);

  const allocGoal = goals.find(g => g.type === 'target_allocation');
  const savingsGoal = goals.find(g => g.type === 'savings');

  // Current allocation from holdings
  const currentAlloc = useMemo(() => {
    const holdings = dataSet?.holdings ?? [];
    const total = holdings.reduce((s, h) => s + h.currentValue, 0);
    if (!total) return { equity: 0, debt: 0, gold: 0, other: 0 };
    return {
      equity: holdings.filter(h => h.assetClass === 'equity').reduce((s, h) => s + h.currentValue, 0) / total * 100,
      debt: holdings.filter(h => h.assetClass === 'debt').reduce((s, h) => s + h.currentValue, 0) / total * 100,
      gold: holdings.filter(h => h.assetClass === 'gold').reduce((s, h) => s + h.currentValue, 0) / total * 100,
      other: holdings.filter(h => h.assetClass === 'other').reduce((s, h) => s + h.currentValue, 0) / total * 100,
    };
  }, [dataSet]);

  const actualMonthly = findings
    ? Math.round(findings.cashFlow.avgMonthlyIncome - findings.cashFlow.avgMonthlyExpenses)
    : 0;

  const savingsTarget = savingsGoal ? (savingsGoal.payload as SavingsGoal).monthlyAmount : 0;
  const savingsGap = savingsTarget - actualMonthly;
  const savingsPct = savingsTarget > 0 ? Math.min((actualMonthly / savingsTarget) * 100, 100) : 0;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-40 rounded-lg" />
        {[1, 2].map(i => <div key={i} className="skeleton h-48 rounded-xl" />)}
      </div>
    );
  }

  function saveAllocGoal(payload: AllocationGoal) {
    setGoal({
      id: allocGoal?.id ?? 'goal-allocation',
      type: 'target_allocation',
      label: 'Target allocation',
      payload,
      createdAt: allocGoal?.createdAt ?? new Date().toISOString(),
    });
    setEditingAlloc(false);
  }

  function saveSavingsGoal(payload: SavingsGoal) {
    setGoal({
      id: savingsGoal?.id ?? 'goal-savings',
      type: 'savings',
      label: 'Monthly savings target',
      payload,
      createdAt: savingsGoal?.createdAt ?? new Date().toISOString(),
    });
    setEditingSavings(false);
  }

  return (
    <motion.div initial="hidden" animate="show" variants={STAGGER} className="max-w-2xl space-y-6">

      <motion.div variants={FADE_UP}>
        <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>Goals</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Set your own targets and see how your habits compare with them.
        </p>
      </motion.div>

      {/* ── Target Allocation ─────────────────────────────────────────── */}
      <motion.div variants={FADE_UP} className="card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--indigo-glow)' }}>
              <TrendingUp size={15} style={{ color: 'var(--indigo)' }} />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Target Allocation</p>
              <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
                {allocGoal ? 'Goal set' : 'Not configured'}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {allocGoal && !editingAlloc && (
              <button onClick={() => removeGoal(allocGoal.id)} className="p-1.5 rounded-lg" style={{ color: 'var(--text-faint)' }}>
                <Trash2 size={13} />
              </button>
            )}
            <button
              onClick={() => setEditingAlloc(e => !e)}
              className="text-xs px-3 py-1.5 rounded-lg border"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
            >
              {editingAlloc ? 'Cancel' : allocGoal ? 'Edit' : 'Set goal'}
            </button>
          </div>
        </div>

        {editingAlloc && (
          <AllocationEditor
            existing={allocGoal?.payload as AllocationGoal}
            onSave={saveAllocGoal}
          />
        )}

        {allocGoal && !editingAlloc && (
          <div className="space-y-3 pt-1">
            {[
              { label: 'Equity', key: 'equity', color: 'var(--indigo)' },
              { label: 'Debt', key: 'debt', color: 'var(--positive)' },
              { label: 'Gold', key: 'gold', color: 'var(--caution)' },
              { label: 'Other', key: 'other', color: 'var(--text-faint)' },
            ].map(({ label, key, color }) => (
              <AllocationBar
                key={key}
                label={label}
                current={currentAlloc[key as keyof typeof currentAlloc]}
                target={(allocGoal.payload as AllocationGoal)[key as keyof AllocationGoal]}
                color={color}
              />
            ))}
            {dataSet?.holdings.length === 0 && (
              <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
                Upload portfolio data to see your current allocation vs target.
              </p>
            )}
          </div>
        )}

        {!allocGoal && !editingAlloc && (
          <div className="flex items-start gap-3 p-3 rounded-lg" style={{ background: 'var(--bg)' }}>
            <Target size={14} style={{ color: 'var(--text-faint)', marginTop: 2, flexShrink: 0 }} />
            <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
              Set a target split (e.g. 60% equity / 30% debt / 10% gold) and Knack will show how your portfolio compares with it.
            </p>
          </div>
        )}
      </motion.div>

      {/* ── Monthly Savings Goal ──────────────────────────────────────── */}
      <motion.div variants={FADE_UP} className="card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--indigo-glow)' }}>
              <PiggyBank size={15} style={{ color: 'var(--indigo)' }} />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Monthly Savings Target</p>
              <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
                {savingsGoal ? `₹${INR(savingsTarget)}/month` : 'Not configured'}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {savingsGoal && !editingSavings && (
              <button onClick={() => removeGoal(savingsGoal.id)} className="p-1.5 rounded-lg" style={{ color: 'var(--text-faint)' }}>
                <Trash2 size={13} />
              </button>
            )}
            <button
              onClick={() => setEditingSavings(e => !e)}
              className="text-xs px-3 py-1.5 rounded-lg border"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
            >
              {editingSavings ? 'Cancel' : savingsGoal ? 'Edit' : 'Set goal'}
            </button>
          </div>
        </div>

        {editingSavings && (
          <SavingsEditor
            existing={savingsGoal?.payload as SavingsGoal}
            onSave={saveSavingsGoal}
          />
        )}

        {savingsGoal && !editingSavings && findings && (
          <div className="space-y-3 pt-1">
            <div className="flex justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
              <span>Monthly surplus</span>
              <span className="tabular-nums">
                ₹{INR(actualMonthly)} / ₹{INR(savingsTarget)} target
              </span>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--surface-hover)' }}>
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${savingsPct}%`, background: savingsPct >= 100 ? 'var(--positive)' : savingsPct >= 70 ? 'var(--caution)' : 'var(--negative)' }}
              />
            </div>
            <div className="flex justify-between text-xs tabular-nums">
              <span style={{ color: savingsPct >= 100 ? 'var(--positive)' : 'var(--negative)' }}>
                {savingsPct >= 100 ? '✓ On track' : `${savingsPct.toFixed(0)}% of goal`}
              </span>
              {savingsGap > 0 && (
                <span style={{ color: 'var(--negative)' }}>₹{INR(savingsGap)}/month gap</span>
              )}
            </div>
          </div>
        )}

        {!savingsGoal && !editingSavings && (
          <div className="flex items-start gap-3 p-3 rounded-lg" style={{ background: 'var(--bg)' }}>
            <PiggyBank size={14} style={{ color: 'var(--text-faint)', marginTop: 2, flexShrink: 0 }} />
            <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
              Set a monthly savings target and Knack will show how your monthly surplus compares with it.
            </p>
          </div>
        )}
      </motion.div>

      {/* Disclaimer */}
      <motion.div variants={FADE_UP} className="text-xs p-4 rounded-xl border"
        style={{ borderColor: 'var(--border)', color: 'var(--text-faint)', background: 'var(--surface)' }}>
        Goals are your own targets, saved only in this browser. Knack compares your data with them and gives no advice.
      </motion.div>

    </motion.div>
  );
}
