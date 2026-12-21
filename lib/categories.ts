// In-browser rules-based transaction categorisation. No ML, no network calls.

export type Category =
  | 'Income'
  | 'Rent'
  | 'EMI'
  | 'Utilities'
  | 'Groceries'
  | 'Dining'
  | 'Fuel'
  | 'Transportation'
  | 'Shopping'
  | 'Entertainment'
  | 'Travel'
  | 'Health'
  | 'Education'
  | 'Subscriptions'
  | 'Insurance'
  | 'Investment'
  | 'ATM / Cash'
  | 'Transfers'
  | 'Personal Care'
  | 'Other';

interface Rule {
  pattern: RegExp;
  category: Category;
}

const RULES: Rule[] = [
  // Income signals
  { pattern: /\b(salary|sal|payroll|stipend|income|wages)\b/i, category: 'Income' },
  { pattern: /\b(dividend|interest|credit|cashback|refund)\b/i, category: 'Income' },

  // Rent / Housing
  { pattern: /\b(rent|housing|property|maintenance|society|flat)\b/i, category: 'Rent' },

  // EMI / Loan
  { pattern: /\b(emi|loan|installment|instalment|mortgage|repayment)\b/i, category: 'EMI' },

  // Utilities
  { pattern: /\b(electricity|electric|power|water|gas|broadband|internet|telecom|tata\s*power|bsnl|airtel|jio|bses|msedcl)\b/i, category: 'Utilities' },
  { pattern: /\b(mobile\s*recharge|recharge|postpaid|prepaid|bill\s*pay)\b/i, category: 'Utilities' },

  // Groceries
  { pattern: /\b(grofer|bigbasket|dmart|reliance\s*fresh|nature\s*basket|zepto|blinkit|instamart|grocery|supermarket|kirana)\b/i, category: 'Groceries' },

  // Dining
  { pattern: /\b(swiggy|zomato|restaurant|cafe|coffee|barbeque|pizza|burger|dining|foodpanda)\b/i, category: 'Dining' },

  // Fuel
  { pattern: /\b(petrol|diesel|fuel|hpcl|bpcl|iocl|hp\s*petro|petro)\b/i, category: 'Fuel' },

  // Transportation
  { pattern: /\b(uber|ola|rapido|metro|train|irctc|bus|auto|rickshaw|cab|taxi)\b/i, category: 'Transportation' },

  // Shopping
  { pattern: /\b(amazon|flipkart|myntra|ajio|meesho|nykaa|tata\s*cliq|croma|vijay\s*sales|shopping|mall)\b/i, category: 'Shopping' },

  // Entertainment
  { pattern: /\b(netflix|hotstar|prime\s*video|disney|zee5|sony\s*liv|mxplayer|bookmyshow|pvr|inox|movie|cinema)\b/i, category: 'Entertainment' },

  // Travel
  { pattern: /\b(makemytrip|goibibo|cleartrip|yatra|oyo|airbnb|hotel|resort|airline|air\s*india|indigo|spicejet|flight)\b/i, category: 'Travel' },

  // Health
  { pattern: /\b(pharmacy|medplus|apollo|medico|hospital|clinic|doctor|dentist|lab\s*test|practo|1mg|netmeds)\b/i, category: 'Health' },

  // Education
  { pattern: /\b(school|college|university|tuition|coaching|udemy|coursera|byju|unacademy|educat)\b/i, category: 'Education' },

  // Subscriptions
  { pattern: /\b(spotify|apple\s*music|youtube\s*premium|icloud|dropbox|microsoft\s*365|adobe|canva|notion|slack)\b/i, category: 'Subscriptions' },

  // Insurance
  { pattern: /\b(insurance|insur|lic|max\s*life|hdfc\s*life|term\s*plan|health\s*plan|mediclaim)\b/i, category: 'Insurance' },

  // Investment
  { pattern: /\b(mutual\s*fund|zerodha|groww|upstox|icicidirect|kotak\s*sec|mf|sip|demat|nse|bse|equity|stock)\b/i, category: 'Investment' },

  // ATM
  { pattern: /\batm\b/i, category: 'ATM / Cash' },

  // Transfers
  { pattern: /\b(neft|rtgs|imps|upi|transfer|send\s*money|p2p)\b/i, category: 'Transfers' },

  // Personal Care
  { pattern: /\b(salon|spa|parlour|parlor|grooming|beauty|haircut)\b/i, category: 'Personal Care' },
];

export function categorise(description: string): Category {
  for (const rule of RULES) {
    if (rule.pattern.test(description)) return rule.category;
  }
  return 'Other';
}
