// Knack shared types — single source of truth across engine, UI and data layer

export interface Transaction {
  id: string;
  date: string; // ISO YYYY-MM-DD
  amount: number; // negative = expense, positive = income
  description: string;
  category: string;
  accountId: string;
  isRecurring?: boolean;
  merchant?: string;
}

export interface Holding {
  id: string;
  symbol: string;
  name: string;
  isin: string;
  quantity: number;
  avgCost: number;
  currentPrice: number;
  priceDate?: string; // set when the price is only from the user's last trade, on this date
  currentValue: number;
  unrealisedPnL: number;
  unrealisedPnLPct: number;
  assetClass: 'equity' | 'debt' | 'gold' | 'other';
  sector: string;
}

export interface Trade {
  id: string;
  symbol: string;
  name: string;
  isin: string;
  side: 'BUY' | 'SELL';
  date: string; // ISO
  quantity: number;
  price: number;
  amount: number;
  brokerage: number;
}

export interface IndexMove {
  date: string; // ISO
  changePercent: number;
}

export interface Account {
  id: string;
  name: string;
  type: 'savings' | 'current' | 'demat' | 'credit';
  balance: number;
  currency: 'INR';
}

export interface DataSet {
  user: { name: string; email: string };
  accounts: Account[];
  transactions: Transaction[];
  holdings: Holding[];
  trades: Trade[];
  indexMoves: IndexMove[];
}

export type DataMode = 'demo' | 'mydata';

// ── Goals ─────────────────────────────────────────────────────────────────────

export interface AllocationGoal {
  equity: number;   // target % (0-100)
  debt: number;
  gold: number;
  other: number;
}

export interface SavingsGoal {
  monthlyAmount: number; // INR
}

export interface Goal {
  id: string;
  type: 'target_allocation' | 'savings';
  label: string;
  payload: AllocationGoal | SavingsGoal;
  createdAt: string; // ISO
}
