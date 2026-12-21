'use client';

import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import type { DataMode, DataSet, Goal } from './types';
import { getDemoDataSet } from './demo-data';
import {
  b1LifestyleInflation,
  b2Subscriptions,
  b3DispositionEffect,
  b4Overtrading,
  b5PanicClustering,
  b6CrossDomain,
} from './engine/detectors';
import { m1CashFlow, m2SavingsRate, m3ObligationRatio } from './engine/models';
import { idbGet, idbSet, idbDelete } from './idb';
import { atPrice } from './holdings';
import { DEMO_ONLY } from './demo-only';

// ── Types ────────────────────────────────────────────────────────────────

interface Findings {
  b1: ReturnType<typeof b1LifestyleInflation>;
  b2: ReturnType<typeof b2Subscriptions>;
  b3: ReturnType<typeof b3DispositionEffect>;
  b4: ReturnType<typeof b4Overtrading>;
  b5: ReturnType<typeof b5PanicClustering>;
  b6: ReturnType<typeof b6CrossDomain>;
  cashFlow: ReturnType<typeof m1CashFlow>;
  savingsRate: ReturnType<typeof m2SavingsRate>;
  obligationRatio: ReturnType<typeof m3ObligationRatio>;
}

interface AppContextValue {
  mode: DataMode;
  setMode: (mode: DataMode) => Promise<void>;
  dataSet: DataSet | null;
  /** Combine an upload with the stored data, save it, and switch to it. */
  saveUpload: (add: (stored: DataSet | null) => DataSet) => Promise<DataSet>;
  clearDataSet: () => void;
  updateHoldingPrices: (prices: Record<string, number>) => void;
  findings: Findings | null;
  hasMyData: boolean; // uploaded data is saved in this browser, even while the demo is shown
  isLoading: boolean;
  termsAccepted: boolean;
  acceptTerms: () => void;
  // Goals
  goals: Goal[];
  setGoal: (goal: Goal) => void;
  removeGoal: (id: string) => void;
  // Auth
  isAuthenticated: boolean;
  authRequired: boolean;
  logout: () => Promise<void>;
}

// ── Context ──────────────────────────────────────────────────────────────

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

// ── Provider ─────────────────────────────────────────────────────────────

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<DataMode>('demo');
  const [dataSet, setDataSetState] = useState<DataSet | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [goals, setGoalsState] = useState<Goal[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authRequired, setAuthRequired] = useState(false);
  const [hasMyData, setHasMyData] = useState(false);

  // Hydrate on mount: localStorage (sync, fast) + IndexedDB (async)
  useEffect(() => {
    const savedMode = (localStorage.getItem('knack_mode') as DataMode) || 'demo';
    const savedTerms = localStorage.getItem('knack_terms') === '1';

    async function hydrate() {
      // 1. Load goals from IndexedDB
      const storedGoals = await idbGet<Goal[]>('knack_goals');
      if (storedGoals?.length) setGoalsState(storedGoals);
      setTermsAccepted(savedTerms);

      // 2. Check auth status
      try {
        const res = await fetch('/api/auth/check');
        if (res.ok) {
          const data = (await res.json()) as { authenticated: boolean; authRequired: boolean };
          setIsAuthenticated(data.authenticated);
          setAuthRequired(data.authRequired);
        }
      } catch {
        // Network error — assume not authenticated
      }

      // 3. Load dataset
      const stored = DEMO_ONLY ? undefined : await idbGet<DataSet>('knack_dataset');
      setHasMyData(Boolean(stored));
      const showMine = savedMode === 'mydata' && savedTerms && stored;
      setModeState(showMine ? 'mydata' : 'demo');
      setDataSetState(showMine ? stored : getDemoDataSet());

      setIsLoading(false);
    }

    hydrate();
  }, []);

  const setMode = useCallback(async (m: DataMode) => {
    const next = m === 'demo' ? getDemoDataSet() : await idbGet<DataSet>('knack_dataset');
    if (!next) return;
    setDataSetState(next);
    setModeState(m);
    localStorage.setItem('knack_mode', m);
  }, []);

  const saveUpload = useCallback(async (add: (stored: DataSet | null) => DataSet) => {
    // Read from storage, not state: state holds the demo data in demo mode.
    const next = add((await idbGet<DataSet>('knack_dataset')) ?? null);
    await idbSet('knack_dataset', next);
    setDataSetState(next);
    setHasMyData(true);
    setModeState('mydata');
    localStorage.setItem('knack_mode', 'mydata');
    return next;
  }, []);

  const clearDataSet = useCallback(() => {
    idbDelete('knack_dataset');
    setHasMyData(false);
    setModeState('demo');
    localStorage.setItem('knack_mode', 'demo');
    setDataSetState(getDemoDataSet());
  }, []);

  const updateHoldingPrices = useCallback((prices: Record<string, number>) => {
    setDataSetState(prev => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        holdings: prev.holdings.map(h => {
          const newPrice = prices[h.symbol];
          if (!newPrice) return h;
          return atPrice(h, newPrice);
        }),
      };
      idbSet('knack_dataset', updated);
      return updated;
    });
  }, []);

  const acceptTerms = useCallback(() => {
    setTermsAccepted(true);
    localStorage.setItem('knack_terms', '1');
  }, []);

  const setGoal = useCallback((goal: Goal) => {
    setGoalsState(prev => {
      const next = prev.some(g => g.id === goal.id)
        ? prev.map(g => (g.id === goal.id ? goal : g))
        : [...prev, goal];
      idbSet('knack_goals', next);
      return next;
    });
  }, []);

  const removeGoal = useCallback((id: string) => {
    setGoalsState(prev => {
      const next = prev.filter(g => g.id !== id);
      idbSet('knack_goals', next);
      return next;
    });
  }, []);

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setIsAuthenticated(false);
    clearDataSet();
  }, [clearDataSet]);

  // Compute findings from the active dataset
  const findings = useMemo<Findings | null>(() => {
    if (!dataSet) return null;
    const { transactions, trades, indexMoves } = dataSet;
    const txns = transactions.map(t => ({
      date: t.date,
      amount: t.amount,
      description: t.description,
      category: t.category,
    }));
    const b1 = b1LifestyleInflation(txns);
    const b2 = b2Subscriptions(txns);
    const b3 = b3DispositionEffect(trades);
    const b4 = b4Overtrading(trades);
    const b5 = b5PanicClustering(trades, indexMoves);
    const b6 = b6CrossDomain(b1, b2, b3, b4, b5);
    const cashFlow = m1CashFlow(txns);
    const savingsRate = m2SavingsRate(txns, dataSet.accounts.reduce((s, a) => s + a.balance, 0));
    const obligationRatio = m3ObligationRatio(txns);
    return { b1, b2, b3, b4, b5, b6, cashFlow, savingsRate, obligationRatio };
  }, [dataSet]);

  return (
    <AppContext.Provider value={{
      mode, setMode,
      dataSet, saveUpload, clearDataSet, updateHoldingPrices,
      findings, hasMyData,
      isLoading,
      termsAccepted, acceptTerms,
      goals, setGoal, removeGoal,
      isAuthenticated, authRequired, logout,
    }}>
      {children}
    </AppContext.Provider>
  );
}
