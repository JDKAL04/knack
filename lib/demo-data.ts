// Curated fictional demo dataset for Arjun Mehta.
// Deliberately engineered to surface clear, compelling behavioural patterns:
//   B1: lifestyle inflation (~₹13,630/month slope)
//   B2: 3 active subscriptions to review (₹1,567/month)
//   B3: disposition effect (losers held 222 days longer than winners)
//   B4: trading costs (~₹1,830 brokerage and transaction tax)
//   B5: 3 sales near index drops >2%
//   Concentration: HDFC Bank at 47% of portfolio
//   Harvestable loss: Zomato -₹14,500

import type { DataSet, Transaction, Holding, Trade, IndexMove, Account } from './types';

const ACCOUNT_ID = 'demo-savings-1';

// ── Accounts ─────────────────────────────────────────────────────────────

const ACCOUNTS: Account[] = [
  { id: ACCOUNT_ID, name: 'HDFC Savings ••3421', type: 'savings', balance: 123456, currency: 'INR' },
  { id: 'demo-demat-1', name: 'Zerodha Demat', type: 'demat', balance: 877250, currency: 'INR' },
];

// ── Transactions (Dec 2025 – May 2026) ───────────────────────────────────

function tx(id: string, date: string, amount: number, description: string, category: string): Transaction {
  return { id, date, amount, description, category, accountId: ACCOUNT_ID };
}

// Monthly income + fixed costs template
function monthlyFixed(prefix: string, year: number, month: string): Transaction[] {
  const m = `${year}-${month}`;
  return [
    tx(`${prefix}-salary`, `${m}-01`, 180000, 'Salary — TechCorp Solutions', 'Salary'),
    tx(`${prefix}-rent`, `${m}-04`, -28000, 'Rent — Kohinoor Park Apts', 'Rent'),
    tx(`${prefix}-emi`, `${m}-05`, -12000, 'Car EMI — HDFC Auto Loan', 'EMI'),
    tx(`${prefix}-insurance`, `${m}-06`, -3500, 'LIC Premium', 'Insurance'),
    tx(`${prefix}-elec`, `${m}-08`, -2800, 'Electricity — MSEDCL', 'Utilities'),
    tx(`${prefix}-internet`, `${m}-08`, -1200, 'Jio Fibre', 'Utilities'),
    tx(`${prefix}-grocery`, `${m}-10`, -9800, 'BigBasket Monthly', 'Groceries'),
    tx(`${prefix}-grocery2`, `${m}-22`, -4200, 'DMart', 'Groceries'),
    tx(`${prefix}-fuel`, `${m}-12`, -4500, 'BPCL Petrol Pump', 'Transport'),
  ];
}

const DEMO_TRANSACTIONS: Transaction[] = [

  // ── December 2025 (discretionary ₹18,500) ─────────────────────────────
  ...monthlyFixed('dec25', 2025, '12'),
  tx('dec25-netflix', '2025-12-10', -649, 'Netflix IN', 'Subscriptions'),
  tx('dec25-spotify', '2025-12-11', -119, 'Spotify India', 'Subscriptions'),
  tx('dec25-headspace', '2025-12-11', -799, 'Headspace App', 'Subscriptions'),
  tx('dec25-dining1', '2025-12-14', -2800, 'The Fatty Bao', 'Dining'),
  tx('dec25-dining2', '2025-12-20', -3200, 'Social — Koregaon Park', 'Dining'),
  tx('dec25-shopping1', '2025-12-18', -5500, 'Myntra Order', 'Shopping'),
  tx('dec25-entertain', '2025-12-21', -2400, 'BookMyShow — PVR IMAX', 'Entertainment'),
  tx('dec25-travel', '2025-12-26', -3500, 'IndiGo — Goa Return', 'Travel'),
  tx('dec25-personal', '2025-12-28', -1200, 'Nykaa — Skincare', 'Personal Care'),

  // ── January 2026 (discretionary ₹22,800) ──────────────────────────────
  ...monthlyFixed('jan26', 2026, '01'),
  tx('jan26-netflix', '2026-01-09', -649, 'Netflix IN', 'Subscriptions'),
  tx('jan26-spotify', '2026-01-10', -119, 'Spotify India', 'Subscriptions'),
  tx('jan26-headspace', '2026-01-10', -799, 'Headspace App', 'Subscriptions'),
  tx('jan26-dining1', '2026-01-08', -3400, 'Lemon Tree Kitchen', 'Dining'),
  tx('jan26-dining2', '2026-01-17', -3800, 'Smoke House Deli', 'Dining'),
  tx('jan26-dining3', '2026-01-25', -2600, 'Burger King', 'Dining'),
  tx('jan26-shopping1', '2026-01-14', -7200, 'Nykaa Fashion', 'Shopping'),
  tx('jan26-shopping2', '2026-01-22', -3500, 'Amazon IN', 'Shopping'),
  tx('jan26-entertain', '2026-01-19', -4800, 'Zomato Live — Concert', 'Entertainment'),
  tx('jan26-personal', '2026-01-27', -1600, 'Kaya Clinic', 'Personal Care'),

  // ── February 2026 (discretionary ₹27,000) ─────────────────────────────
  ...monthlyFixed('feb26', 2026, '02'),
  tx('feb26-netflix', '2026-02-08', -649, 'Netflix IN', 'Subscriptions'),
  tx('feb26-spotify', '2026-02-09', -119, 'Spotify India', 'Subscriptions'),
  tx('feb26-headspace', '2026-02-09', -799, 'Headspace App', 'Subscriptions'),
  tx('feb26-dining1', '2026-02-06', -4200, 'Taj Sats — Valentine Dinner', 'Dining'),
  tx('feb26-dining2', '2026-02-14', -5800, 'Nobu Mumbai', 'Dining'),
  tx('feb26-dining3', '2026-02-21', -3600, 'Mia Cucina', 'Dining'),
  tx('feb26-shopping1', '2026-02-12', -8900, 'Lifestyle Stores', 'Shopping'),
  tx('feb26-shopping2', '2026-02-24', -5400, 'Croma — Headphones', 'Shopping'),
  tx('feb26-entertain', '2026-02-16', -5200, 'IPL Ticket — Wankhede', 'Entertainment'),
  tx('feb26-travel', '2026-02-22', -6800, 'MakeMyTrip — Coorg', 'Travel'),
  tx('feb26-personal', '2026-02-28', -2200, 'Enrich Salon', 'Personal Care'),

  // ── March 2026 (discretionary ₹31,500) ────────────────────────────────
  ...monthlyFixed('mar26', 2026, '03'),
  tx('mar26-netflix', '2026-03-08', -649, 'Netflix IN', 'Subscriptions'),
  tx('mar26-spotify', '2026-03-09', -119, 'Spotify India', 'Subscriptions'),
  tx('mar26-headspace', '2026-03-09', -799, 'Headspace App', 'Subscriptions'),
  tx('mar26-dining1', '2026-03-07', -5100, 'Farzi Cafe', 'Dining'),
  tx('mar26-dining2', '2026-03-15', -6200, 'Masque Restaurant', 'Dining'),
  tx('mar26-dining3', '2026-03-26', -4300, 'Dum Pukht', 'Dining'),
  tx('mar26-shopping1', '2026-03-10', -9800, 'Zara IN', 'Shopping'),
  tx('mar26-shopping2', '2026-03-18', -6400, 'H&M Online', 'Shopping'),
  tx('mar26-shopping3', '2026-03-28', -4200, 'Apple Accessories', 'Shopping'),
  tx('mar26-entertain', '2026-03-13', -6200, 'Comedy Store — Tickets', 'Entertainment'),
  tx('mar26-travel', '2026-03-20', -9400, 'Akbar Travels — Goa', 'Travel'),
  tx('mar26-personal', '2026-03-25', -3400, 'Tattva Spa', 'Personal Care'),

  // ── April 2026 (discretionary ₹35,800) ────────────────────────────────
  ...monthlyFixed('apr26', 2026, '04'),
  tx('apr26-netflix', '2026-04-08', -649, 'Netflix IN', 'Subscriptions'),
  tx('apr26-headspace', '2026-04-09', -799, 'Headspace App', 'Subscriptions'),
  tx('apr26-spotify', '2026-04-09', -119, 'Spotify India', 'Subscriptions'),
  tx('apr26-dining1', '2026-04-04', -6800, 'Trèsind Studio', 'Dining'),
  tx('apr26-dining2', '2026-04-12', -7400, 'Tasting Menu — SodaBottleOpenerWala', 'Dining'),
  tx('apr26-dining3', '2026-04-24', -5200, 'Jamjar Diner', 'Dining'),
  tx('apr26-shopping1', '2026-04-08', -12400, 'Uniqlo — Mall of India', 'Shopping'),
  tx('apr26-shopping2', '2026-04-19', -8800, 'Nykaa Fashion Haul', 'Shopping'),
  tx('apr26-entertain1', '2026-04-11', -7200, 'Sunburn Arena — Ed Sheeran', 'Entertainment'),
  tx('apr26-entertain2', '2026-04-26', -4500, 'Netflix Fan Event', 'Entertainment'),
  tx('apr26-travel', '2026-04-17', -12600, 'Air India — Dubai', 'Travel'),
  tx('apr26-personal', '2026-04-29', -4200, 'Kiehl\'s + Forest Essentials', 'Personal Care'),

  // ── May 2026 (discretionary ₹39,200) ──────────────────────────────────
  ...monthlyFixed('may26', 2026, '05'),
  tx('may26-netflix', '2026-05-08', -649, 'Netflix IN', 'Subscriptions'),
  tx('may26-headspace', '2026-05-09', -799, 'Headspace App', 'Subscriptions'),
  tx('may26-spotify', '2026-05-09', -119, 'Spotify India', 'Subscriptions'),
  tx('may26-dining1', '2026-05-03', -7900, 'Masala Library', 'Dining'),
  tx('may26-dining2', '2026-05-10', -8600, 'Ling\'s Pavilion', 'Dining'),
  tx('may26-dining3', '2026-05-22', -6400, 'Wasabi by Morimoto', 'Dining'),
  tx('may26-shopping1', '2026-05-06', -14800, 'Michael Kors — Phoenix', 'Shopping'),
  tx('may26-shopping2', '2026-05-17', -9200, 'Croma — Smart TV', 'Shopping'),
  tx('may26-shopping3', '2026-05-28', -5600, 'Rare Rabbit', 'Shopping'),
  tx('may26-entertain', '2026-05-09', -8600, 'IPL Finals — Mumbai', 'Entertainment'),
  tx('may26-travel', '2026-05-15', -16400, 'Cleartrip — Bangkok', 'Travel'),
  tx('may26-personal', '2026-05-25', -5400, 'Dermalogica Treatment', 'Personal Care'),
  tx('may26-gym', '2026-05-02', -3200, 'Cult.fit Membership', 'Subscriptions'),
];

// ── Holdings ──────────────────────────────────────────────────────────────

const DEMO_HOLDINGS: Holding[] = [
  {
    id: 'h-hdfcbank',
    symbol: 'HDFCBANK',
    name: 'HDFC Bank Ltd',
    isin: 'INE040A01034',
    quantity: 250,
    avgCost: 1380,
    currentPrice: 1645,
    currentValue: 411250,
    unrealisedPnL: 66250,
    unrealisedPnLPct: 19.2,
    assetClass: 'equity',
    sector: 'Banking',
  },
  {
    id: 'h-reliance',
    symbol: 'RELIANCE',
    name: 'Reliance Industries Ltd',
    isin: 'INE002A01018',
    quantity: 60,
    avgCost: 2450,
    currentPrice: 2681,
    currentValue: 160860,
    unrealisedPnL: 13860,
    unrealisedPnLPct: 9.4,
    assetClass: 'equity',
    sector: 'Oil & Gas',
  },
  {
    id: 'h-tcs',
    symbol: 'TCS',
    name: 'Tata Consultancy Services',
    isin: 'INE467B01029',
    quantity: 40,
    avgCost: 3200,
    currentPrice: 3582,
    currentValue: 143280,
    unrealisedPnL: 15280,
    unrealisedPnLPct: 11.9,
    assetClass: 'equity',
    sector: 'Technology',
  },
  {
    id: 'h-paytm',
    symbol: 'PAYTM',
    name: 'One 97 Communications Ltd',
    isin: 'INE982J01020',
    quantity: 200,
    avgCost: 850,
    currentPrice: 520,
    currentValue: 104000,
    unrealisedPnL: -66000,
    unrealisedPnLPct: -38.8,
    assetClass: 'equity',
    sector: 'Fintech',
  },
  {
    id: 'h-zomato',
    symbol: 'ZOMATO',
    name: 'Zomato Ltd',
    isin: 'INE758T01015',
    quantity: 500,
    avgCost: 145,
    currentPrice: 116,
    currentValue: 58000,
    unrealisedPnL: -14500,
    unrealisedPnLPct: -20.0,
    assetClass: 'equity',
    sector: 'Consumer Tech',
  },
];

// ── Trades (to generate B3 / B4 / B5 signals) ────────────────────────────

const DEMO_TRADES: Trade[] = [
  // Winners — sold quickly (8–10 days)
  { id: 'tr-inf-buy', symbol: 'INFY', name: 'Infosys Ltd', isin: 'INE009A01021', side: 'BUY',  date: '2025-12-10', quantity: 50, price: 1400, amount: 70000, brokerage: 20 },
  { id: 'tr-inf-sel', symbol: 'INFY', name: 'Infosys Ltd', isin: 'INE009A01021', side: 'SELL', date: '2025-12-18', quantity: 50, price: 1560, amount: 78000, brokerage: 20 },
  { id: 'tr-wip-buy', symbol: 'WIPRO', name: 'Wipro Ltd',  isin: 'INE075A01022', side: 'BUY',  date: '2026-01-05', quantity: 100, price: 280, amount: 28000, brokerage: 20 },
  { id: 'tr-wip-sel', symbol: 'WIPRO', name: 'Wipro Ltd',  isin: 'INE075A01022', side: 'SELL', date: '2026-01-15', quantity: 100, price: 312, amount: 31200, brokerage: 20 },
  { id: 'tr-axs-buy', symbol: 'AXISBANK', name: 'Axis Bank Ltd', isin: 'INE238A01034', side: 'BUY',  date: '2026-02-03', quantity: 80, price: 1050, amount: 84000, brokerage: 20 },
  { id: 'tr-axs-sel', symbol: 'AXISBANK', name: 'Axis Bank Ltd', isin: 'INE238A01034', side: 'SELL', date: '2026-02-12', quantity: 80, price: 1120, amount: 89600, brokerage: 20 },

  // Losers — held for months (classic disposition effect)
  { id: 'tr-ltf-buy', symbol: 'L&TFH',  name: 'L&T Finance Ltd',  isin: 'INE498L01015', side: 'BUY',  date: '2025-08-10', quantity: 300, price: 185, amount: 55500, brokerage: 20 },
  { id: 'tr-ltf-sel', symbol: 'L&TFH',  name: 'L&T Finance Ltd',  isin: 'INE498L01015', side: 'SELL', date: '2026-04-20', quantity: 300, price: 162, amount: 48600, brokerage: 20 },  // 253 days, -₹6,900
  { id: 'tr-ham-buy', symbol: 'HDFCAMC', name: 'HDFC AMC Ltd',     isin: 'INE127D01025', side: 'BUY',  date: '2025-07-22', quantity: 30,  price: 3800, amount: 114000, brokerage: 20 },
  { id: 'tr-ham-sel', symbol: 'HDFCAMC', name: 'HDFC AMC Ltd',     isin: 'INE127D01025', side: 'SELL', date: '2026-02-27', quantity: 30,  price: 3580, amount: 107400, brokerage: 20 }, // 220 days, -₹6,600
  { id: 'tr-sbi-buy', symbol: 'SBIN',   name: 'State Bank of India', isin: 'INE062A01020', side: 'BUY',  date: '2025-09-15', quantity: 150, price: 680, amount: 102000, brokerage: 20 },
  { id: 'tr-sbi-sel', symbol: 'SBIN',   name: 'State Bank of India', isin: 'INE062A01020', side: 'SELL', date: '2026-04-22', quantity: 150, price: 648, amount: 97200, brokerage: 20 },  // 219 days, -₹4,800

  // Portfolio buys (current holdings)
  { id: 'tr-hdfc-buy1', symbol: 'HDFCBANK', name: 'HDFC Bank Ltd', isin: 'INE040A01034', side: 'BUY', date: '2025-06-10', quantity: 100, price: 1350, amount: 135000, brokerage: 20 },
  { id: 'tr-hdfc-buy2', symbol: 'HDFCBANK', name: 'HDFC Bank Ltd', isin: 'INE040A01034', side: 'BUY', date: '2025-08-20', quantity: 80,  price: 1390, amount: 111200, brokerage: 20 },
  { id: 'tr-hdfc-buy3', symbol: 'HDFCBANK', name: 'HDFC Bank Ltd', isin: 'INE040A01034', side: 'BUY', date: '2025-11-05', quantity: 70,  price: 1425, amount: 99750, brokerage: 20 },
  { id: 'tr-zom-buy',  symbol: 'ZOMATO',   name: 'Zomato Ltd',     isin: 'INE758T01015', side: 'BUY', date: '2025-10-15', quantity: 500, price: 145, amount: 72500, brokerage: 20 },
  { id: 'tr-pay-buy',  symbol: 'PAYTM',    name: 'One 97 Comms',   isin: 'INE982J01020', side: 'BUY', date: '2025-07-01', quantity: 200, price: 850, amount: 170000, brokerage: 20 },
];

// ── Index moves (Nifty 50 daily changes — includes panic-sell trigger days) ─

const DEMO_INDEX_MOVES: IndexMove[] = [
  // Panic trigger events
  { date: '2026-02-28', changePercent: -3.1 },  // → HDFC AMC sold Feb 27 (within 2 days) ✓
  { date: '2026-04-19', changePercent: -2.7 },  // → L&T Finance sold Apr 20 (within 2 days) ✓
  { date: '2026-04-22', changePercent: -2.3 },  // → SBIN sold Apr 22 ✓
  // Normal days
  { date: '2025-12-03', changePercent: -1.2 },
  { date: '2025-12-16', changePercent:  1.4 },
  { date: '2026-01-08', changePercent: -0.8 },
  { date: '2026-01-22', changePercent:  2.1 },
  { date: '2026-02-05', changePercent:  0.6 },
  { date: '2026-02-19', changePercent: -1.9 },
  { date: '2026-03-12', changePercent:  1.1 },
  { date: '2026-03-25', changePercent: -0.7 },
  { date: '2026-04-08', changePercent:  1.8 },
  { date: '2026-05-06', changePercent:  0.9 },
  { date: '2026-05-21', changePercent: -1.5 },
];

// ── Public accessor ───────────────────────────────────────────────────────

export function getDemoDataSet(): DataSet {
  return {
    user: { name: 'Arjun Mehta', email: 'demo@example.com' },
    accounts: ACCOUNTS,
    transactions: DEMO_TRANSACTIONS,
    holdings: DEMO_HOLDINGS,
    trades: DEMO_TRADES,
    indexMoves: DEMO_INDEX_MOVES,
  };
}
