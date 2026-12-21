import { m1CashFlow, m2SavingsRate, m3ObligationRatio, m4Scenario, m5GoalTrajectory } from '@/lib/engine/models';
import { b1LifestyleInflation, b2Subscriptions, b5PanicClustering } from '@/lib/engine/detectors';
import { getDemoDataSet } from '@/lib/demo-data';
import type { Transaction } from '@/lib/engine/models';

// Synthetic transactions — 3 months of data
const TRANSACTIONS: Transaction[] = [
  // Month 1
  { date: '2024-01-01', amount: 80000, description: 'Salary', category: 'Income' },
  { date: '2024-01-05', amount: -20000, description: 'Rent payment', category: 'Rent' },
  { date: '2024-01-10', amount: -5000, description: 'Groceries BigBasket', category: 'Groceries' },
  { date: '2024-01-15', amount: -3000, description: 'Swiggy dining', category: 'Dining' },
  { date: '2024-01-20', amount: -999, description: 'Netflix subscription', category: 'Subscriptions' },
  { date: '2024-01-22', amount: -999, description: 'Spotify subscription', category: 'Subscriptions' },
  // Month 2
  { date: '2024-02-01', amount: 80000, description: 'Salary', category: 'Income' },
  { date: '2024-02-05', amount: -20000, description: 'Rent payment', category: 'Rent' },
  { date: '2024-02-10', amount: -5500, description: 'Groceries BigBasket', category: 'Groceries' },
  { date: '2024-02-15', amount: -4000, description: 'Swiggy dining', category: 'Dining' },
  { date: '2024-02-20', amount: -999, description: 'Netflix subscription', category: 'Subscriptions' },
  { date: '2024-02-22', amount: -999, description: 'Spotify subscription', category: 'Subscriptions' },
  // Month 3
  { date: '2024-03-01', amount: 80000, description: 'Salary', category: 'Income' },
  { date: '2024-03-05', amount: -20000, description: 'Rent payment', category: 'Rent' },
  { date: '2024-03-10', amount: -6000, description: 'Groceries BigBasket', category: 'Groceries' },
  { date: '2024-03-15', amount: -5000, description: 'Swiggy dining', category: 'Dining' },
  { date: '2024-03-20', amount: -999, description: 'Netflix subscription', category: 'Subscriptions' },
  { date: '2024-03-22', amount: -999, description: 'Spotify subscription', category: 'Subscriptions' },
];

describe('M1 Cash Flow', () => {
  test('computes avg monthly income', () => {
    const r = m1CashFlow(TRANSACTIONS);
    expect(r.avgMonthlyIncome).toBeCloseTo(80000, 0);
  });

  test('day30 projection is non-zero', () => {
    const r = m1CashFlow(TRANSACTIONS);
    expect(r.day30).toBeGreaterThan(0);
  });

  test('day90 > day60 > day30 when income > expenses', () => {
    const r = m1CashFlow(TRANSACTIONS);
    expect(r.day90).toBeGreaterThan(r.day60);
    expect(r.day60).toBeGreaterThan(r.day30);
  });
});

describe('M2 Savings Rate', () => {
  test('savings rate is between 0 and 1', () => {
    const r = m2SavingsRate(TRANSACTIONS, 0);
    expect(r.rate).toBeGreaterThanOrEqual(0);
    expect(r.rate).toBeLessThanOrEqual(1);
  });

  test('emergency fund runway 0 when balance is 0', () => {
    const r = m2SavingsRate(TRANSACTIONS, 0);
    expect(r.emergencyFundRunway).toBe(0);
  });

  test('emergency fund runway > 0 when balance provided', () => {
    const r = m2SavingsRate(TRANSACTIONS, 100000);
    expect(r.emergencyFundRunway).toBeGreaterThan(0);
  });
});

describe('M3 Obligation Ratio', () => {
  test('ratio between 0 and 1', () => {
    const r = m3ObligationRatio(TRANSACTIONS);
    expect(r.ratio).toBeGreaterThanOrEqual(0);
    expect(r.ratio).toBeLessThanOrEqual(1);
  });

  test('fixed obligations include Rent', () => {
    const r = m3ObligationRatio(TRANSACTIONS);
    expect(r.fixedObligations).toBeGreaterThan(0);
  });
});

describe('M4 Scenario', () => {
  test('income increase improves savings rate', () => {
    const base = m4Scenario(TRANSACTIONS, 0, []);
    const boosted = m4Scenario(TRANSACTIONS, 0, [{ field: 'income', delta: 10000 }]);
    expect(boosted.newSavingsRate).toBeGreaterThan(base.newSavingsRate);
  });

  test('expense increase reduces savings', () => {
    const base = m4Scenario(TRANSACTIONS, 0, []);
    const worse = m4Scenario(TRANSACTIONS, 0, [{ field: 'rent', delta: 5000 }]);
    expect(worse.newMonthlySavings).toBeLessThan(base.newMonthlySavings);
  });
});

describe('M5 Goal Trajectory', () => {
  test('year5 > year3 > year1 with positive savings', () => {
    const r = m5GoalTrajectory(TRANSACTIONS, 0);
    expect(r.year5).toBeGreaterThan(r.year3);
    expect(r.year3).toBeGreaterThan(r.year1);
  });
});

describe('B1 Lifestyle Inflation', () => {
  test('detects rising discretionary spend', () => {
    const r = b1LifestyleInflation(TRANSACTIONS);
    // Dining spend increases each month in our test data
    expect(r.slope).toBeGreaterThanOrEqual(0);
  });
});

describe('B2 active subscriptions', () => {
  const names = (txns: Transaction[]) => b2Subscriptions(txns).subscriptions.map((s) => s.description);
  const monthly = (description: string, category: string, amounts: number[], day = '10'): Transaction[] =>
    amounts.map((a, i) => ({ date: `2024-0${i + 1}-${day}`, amount: -a, description, category }));

  test('finds Netflix and Spotify, but not rent, groceries or rising dining', () => {
    const r = b2Subscriptions(TRANSACTIONS);
    expect(r.subscriptions.map((s) => s.description).sort()).toEqual(['Netflix subscription', 'Spotify subscription']);
    expect(r.monthlyTotal).toBe(1998);
    expect(r.subscriptions[0]).toMatchObject({ charges: 3, lastCharged: expect.stringMatching(/^2024-03-2/) });
  });

  test('never lists essentials, even when steady and monthly', () => {
    for (const c of ['Rent', 'EMI', 'Insurance', 'Utilities', 'Groceries', 'Dining', 'Investment', 'Transfers']) {
      expect(names(monthly('Same every month', c, [500, 500, 500]))).toEqual([]);
    }
  });

  test('a stopped charge is not active', () => {
    expect(names([...monthly('Old App', 'Other', [99, 99]), ...monthly('New App', 'Other', [50, 50, 50, 50])])).toEqual(['New App']);
  });

  test('irregular or changing payments are not subscriptions; a small price rise still is', () => {
    expect(names(monthly('Cafe', 'Dining', [200, 900, 400]))).toEqual([]);
    expect(names(monthly('Shop', 'Shopping', [500, 500]).map((t, i) => ({ ...t, date: `2024-01-0${i + 1}` })))).toEqual([]);
    expect(b2Subscriptions(monthly('Music', 'Subscriptions', [100, 100, 119])).monthlyTotal).toBe(119);
  });

  test('matches a payee whose reference number changes', () => {
    const txns = monthly('x', 'Subscriptions', [199, 199]).map((t, i) => ({ ...t, description: `UPI-NETFLIX-${1000 + i}` }));
    expect(names(txns)).toEqual(['UPI-NETFLIX-1001']);
  });

  test('keeps payees apart when every line starts the same way', () => {
    const line = (payee: string, day: string) => monthly(payee, 'Transfers', [199, 199], day)
      .map((t, i) => ({ ...t, category: 'Other', description: `TO TRANSFER-UPI/DR/60911234567${i}/${payee}` }));
    expect(names([...line('HOTSTAR', '05'), ...line('AUDIBLE', '20')]).map((n) => n.split('/').at(-1)).sort()).toEqual(['AUDIBLE', 'HOTSTAR']);
  });

  test('the demo shows exactly its three subscriptions, whatever today is', () => {
    const r = b2Subscriptions(getDemoDataSet().transactions);
    expect(r.subscriptions.map((s) => s.description)).toEqual(['Headspace App', 'Netflix IN', 'Spotify India']);
    expect(r.monthlyTotal).toBe(1567);
  });
});

describe('B5 panic selling', () => {
  const { trades, indexMoves } = getDemoDataSet();

  test('finds sales near index drops in the demo', () => {
    const r = b5PanicClustering(trades, indexMoves);
    expect(r.checked).toBe(true);
    expect(r.totalPanicSells).toBeGreaterThan(0);
  });

  test('without index prices or trades it says it was not checked', () => {
    expect(b5PanicClustering(trades, []).checked).toBe(false);
    expect(b5PanicClustering([], indexMoves).checked).toBe(false);
  });
});
