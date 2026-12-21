// Spending modelling engine: M1–M5. All deterministic TypeScript — no LLM.

export interface Transaction {
  date: string; // ISO
  amount: number; // negative = expense, positive = income
  description: string;
  category: string;
}

export interface Trade {
  symbol: string;
  isin?: string;
  side: 'BUY' | 'SELL';
  quantity: number;
  price: number;
  date: string; // ISO
  brokerage: number;
}

export interface CashFlowProjection {
  day30: number;
  day60: number;
  day90: number;
  avgMonthlyIncome: number;
  avgMonthlyExpenses: number;
}

// M1: Project balance based on average monthly cash flow
export function m1CashFlow(transactions: Transaction[], currentBalance = 0): CashFlowProjection {
  if (transactions.length === 0) {
    return { day30: currentBalance, day60: currentBalance, day90: currentBalance, avgMonthlyIncome: 0, avgMonthlyExpenses: 0 };
  }

  const byMonth = groupByMonth(transactions);
  const months = Object.values(byMonth);
  const avgMonthlyIncome = avg(months.map((m) => sum(m.filter((t) => t.amount > 0).map((t) => t.amount))));
  const avgMonthlyExpenses = avg(months.map((m) => Math.abs(sum(m.filter((t) => t.amount < 0).map((t) => t.amount)))));
  const monthlyNet = avgMonthlyIncome - avgMonthlyExpenses;

  return {
    day30: currentBalance + monthlyNet,
    day60: currentBalance + monthlyNet * 2,
    day90: currentBalance + monthlyNet * 3,
    avgMonthlyIncome,
    avgMonthlyExpenses,
  };
}

export interface SavingsRate {
  rate: number; // 0–1
  emergencyFundRunway: number; // months of expenses covered
}

// M2: Savings rate and emergency fund runway
export function m2SavingsRate(
  transactions: Transaction[],
  emergencyFundBalance: number
): SavingsRate {
  const projection = m1CashFlow(transactions);
  const { avgMonthlyIncome, avgMonthlyExpenses } = projection;
  const rate = avgMonthlyIncome > 0 ? (avgMonthlyIncome - avgMonthlyExpenses) / avgMonthlyIncome : 0;
  const emergencyFundRunway = avgMonthlyExpenses > 0 ? emergencyFundBalance / avgMonthlyExpenses : 0;
  return { rate: Math.max(0, rate), emergencyFundRunway };
}

export interface ObligationRatio {
  ratio: number; // 0–1, fixed obligations / income
  fixedObligations: number;
  income: number;
}

// M3: Fixed-obligation-to-income ratio
export function m3ObligationRatio(transactions: Transaction[]): ObligationRatio {
  const FIXED_CATEGORIES = ['Rent', 'EMI', 'Loan', 'Insurance', 'Utilities'];
  const byMonth = groupByMonth(transactions);
  const months = Object.values(byMonth);

  const avgIncome = avg(months.map((m) => sum(m.filter((t) => t.amount > 0).map((t) => t.amount))));
  const avgFixed = avg(
    months.map((m) =>
      Math.abs(sum(m.filter((t) => t.amount < 0 && FIXED_CATEGORIES.some((c) => t.category === c)).map((t) => t.amount)))
    )
  );

  return {
    ratio: avgIncome > 0 ? avgFixed / avgIncome : 0,
    fixedObligations: avgFixed,
    income: avgIncome,
  };
}

export interface ScenarioDelta {
  field: 'income' | 'rent' | string;
  delta: number; // absolute change in INR/month
}

export interface ScenarioResult {
  newRunway: number; // months
  newMonthlySavings: number;
  newSavingsRate: number;
}

// M4: Scenario engine — recompute runway given hypothetical deltas
export function m4Scenario(
  transactions: Transaction[],
  emergencyFundBalance: number,
  deltas: ScenarioDelta[]
): ScenarioResult {
  const { avgMonthlyIncome, avgMonthlyExpenses } = m1CashFlow(transactions);
  let income = avgMonthlyIncome;
  let expenses = avgMonthlyExpenses;

  for (const d of deltas) {
    if (d.field === 'income') income += d.delta;
    else expenses += d.delta; // rent, category, etc.
  }

  const monthlySavings = income - expenses;
  const savingsRate = income > 0 ? monthlySavings / income : 0;
  const newRunway = expenses > 0 ? emergencyFundBalance / expenses : 0;

  return {
    newRunway: Math.max(0, newRunway),
    newMonthlySavings: monthlySavings,
    newSavingsRate: Math.max(0, savingsRate),
  };
}

export interface GoalTrajectory {
  year1: number;
  year3: number;
  year5: number;
  annualSavings: number;
}

// M5: Net-worth / goal trajectory (1/3/5yr, simple linear)
export function m5GoalTrajectory(
  transactions: Transaction[],
  currentNetWorth: number,
  annualReturnRate = 0.07
): GoalTrajectory {
  const { avgMonthlyIncome, avgMonthlyExpenses } = m1CashFlow(transactions);
  const monthlySavings = avgMonthlyIncome - avgMonthlyExpenses;
  const annualSavings = monthlySavings * 12;

  const project = (years: number) => {
    let nw = currentNetWorth;
    for (let y = 0; y < years; y++) {
      nw = (nw + annualSavings) * (1 + annualReturnRate);
    }
    return nw;
  };

  return {
    year1: project(1),
    year3: project(3),
    year5: project(5),
    annualSavings,
  };
}

// Helpers
function groupByMonth(txns: Transaction[]): Record<string, Transaction[]> {
  return txns.reduce<Record<string, Transaction[]>>((acc, t) => {
    const key = t.date.slice(0, 7); // YYYY-MM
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
