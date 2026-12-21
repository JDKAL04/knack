// The banks whose statements can be uploaded.

import { parseStatementText, type StatementResult } from './statement';

export type SupportedBank = 'hdfc' | 'icici' | 'sbi' | 'axis' | 'kotak';

export const SUPPORTED_BANKS: { id: SupportedBank; label: string }[] = [
  { id: 'hdfc', label: 'HDFC Bank' },
  { id: 'icici', label: 'ICICI Bank' },
  { id: 'sbi', label: 'State Bank of India' },
  { id: 'axis', label: 'Axis Bank' },
  { id: 'kotak', label: 'Kotak Mahindra Bank' },
];

export interface ParseResult extends StatementResult {
  bank: SupportedBank;
}

export function parseStatement(text: string, bank: SupportedBank): ParseResult {
  return { bank, ...parseStatementText(text) };
}
