// Bank statement parser. The supported banks all print a date, a description, a withdrawal
// or deposit, and the balance after it, so one parser reads them all.

import type { Transaction } from '@/lib/engine/models';
import { categorise } from '@/lib/categories';
import { DATE, parseDate } from './values';

export interface StatementResult {
  transactions: Transaction[]; // oldest first
  parseErrors: string[]; // rows that look like transactions but could not be read
  accountNumber?: string;
  statementPeriod?: { from: string; to: string };
  closingBalance?: number;
}

const AMOUNT = /(-\s?)?(?<![\d.,])(\d[\d,]*\.\d{2})(?![\d.])(\s*\(?\s*(dr|cr)\b\s*\)?)?/gi;
const OPENING = /opening balance|balance b\/?f|brought forward/i;
const CLOSING = /closing balance|balance c\/?f|carried forward/i;
const NOT_A_DESCRIPTION = /\btotal\b|summary|page \d|generated|narration|particulars|description/i;
const MAX_WRAPPED_LINES = 3;

interface Row {
  line: string;
  date: string;
  description: string;
  paise: number; // size of the transaction, always positive
  end: number; // where the amount ends on the line, i.e. which column it is in
  marker?: string; // Dr or Cr printed beside the amount
  balance: number;
  sign?: 1 | -1;
}

function parseAmounts(line: string) {
  return [...line.matchAll(AMOUNT)].map((m) => {
    const marker = m[4]?.toLowerCase();
    const paise = Math.round(parseFloat(m[2].replace(/,/g, '')) * 100);
    return {
      paise,
      marker,
      signed: m[1] || marker === 'dr' ? -paise : paise, // when it is a balance
      start: m.index,
      end: m.index + (m[1]?.length ?? 0) + m[2].length,
    };
  });
}

const letters = (text: string) => text.replace(/[^a-z]/gi, '').length;

/** Of the columns between the date and the amount, the description is the one with the most letters. */
function describe(text: string): string {
  const description = text.split(/\s{2,}/)
    .map((column) => column.replace(DATE, (date, ...rest) => (rest.at(-2) === 0 ? '' : date)).trim())
    .reduce((a, b) => (letters(b) > letters(a) ? b : a), '');
  return description.replace(/^[\s-]+|[\s-]+$/g, '');
}

/** Long reference numbers say nothing about who was paid. */
const tidy = (description: string) =>
  description.replace(/\b\d{9,}\b/g, ' ').replace(/\/\s+\//g, '/').replace(/\s+/g, ' ').trim().slice(0, 120);

const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

/** Decide money in (1) or out (-1). A row that can't be decided keeps no sign. */
function setSigns(rows: Row[], opening?: number) {
  rows.forEach((row, i) => {
    const before = i ? rows[i - 1].balance : opening;
    const change = before === undefined ? undefined : row.balance - before;
    if (change === row.paise) row.sign = 1;
    else if (change === -row.paise) row.sign = -1;
    else if (row.marker) row.sign = row.marker === 'dr' ? -1 : 1;
  });
  // For the rest, usually just the first row, see which column the amount sits in.
  const column = (sign: 1 | -1) => median(rows.filter((r) => r.sign === sign).map((r) => r.end));
  const [credit, debit] = [column(1), column(-1)];
  if (credit === undefined || debit === undefined || Math.abs(credit - debit) < 6) return;
  for (const row of rows) {
    if (row.sign) continue;
    if (Math.abs(row.end - credit) <= 2) row.sign = 1;
    else if (Math.abs(row.end - debit) <= 2) row.sign = -1;
  }
}

/** How many neighbouring rows add up when read top to bottom. */
const agreement = (rows: Row[]) =>
  rows.filter((r, i) => i && Math.abs(r.balance - rows[i - 1].balance) === r.paise).length;

export function parseStatementText(text: string): StatementResult {
  const parseErrors: string[] = [];
  let rows: Row[] = [];
  let opening: number | undefined;
  let accountNumber: string | undefined;
  // The transaction whose description may continue on the next line
  let open: { row: Row; from: number; to: number; lines: number } | undefined;

  for (const line of text.split('\n')) {
    if (!accountNumber && /account\s*(no|number)|a\/c\s*no/i.test(line)) {
      accountNumber = line.match(/\d{9,17}/)?.[0];
    }
    const amounts = parseAmounts(line);
    const start = line.search(/\S/);
    if (open && start >= open.from && line.length <= open.to && !amounts.length
        && open.lines < MAX_WRAPPED_LINES && !NOT_A_DESCRIPTION.test(line)) {
      open.row.description += ` ${line.trim()}`;
      open.lines++;
      continue;
    }
    open = undefined;
    if (OPENING.test(line)) {
      if (opening === undefined && amounts.length === 1) opening = amounts[0].signed;
      continue;
    }
    if (CLOSING.test(line)) continue;

    const dateAt = line.search(DATE);
    // A transaction starts with its date, sometimes after a serial number.
    if (dateAt < 0 || !/^\s*(\d{1,4}\s+)?$/.test(line.slice(0, dateAt)) || !amounts.length) continue;
    const date = parseDate(line);
    const balance = amounts.at(-1)!;
    // Some banks print 0.00 in the unused column.
    const columns = amounts.slice(0, -1).slice(-2);
    const amount = columns.filter((a) => a.paise).at(-1);
    const textEnd = columns.find((a) => !a.paise || a === amount)?.start;
    if (!date || !amount) {
      parseErrors.push(line.replace(/\s+/g, ' ').trim().slice(0, 80));
      continue;
    }
    const row: Row = {
      line, date, balance: balance.signed, paise: amount.paise, end: amount.end, marker: amount.marker,
      description: describe(line.slice(dateAt, textEnd)),
    };
    rows.push(row);
    open = { row, from: dateAt + 6, to: textEnd ?? line.length, lines: 0 };
  }

  // Some statements list the newest transaction first.
  const reversed = [...rows].reverse();
  const newestFirst = rows.length > 1 && (
    rows[0].date > rows.at(-1)!.date ||
    (rows[0].date === rows.at(-1)!.date && agreement(reversed) > agreement(rows))
  );
  if (newestFirst) rows = reversed;
  setSigns(rows, opening);

  const transactions: Transaction[] = [];
  for (const row of rows) {
    if (!row.sign) {
      parseErrors.push(row.line.replace(/\s+/g, ' ').trim().slice(0, 80));
      continue;
    }
    const description = tidy(row.description);
    const category = categorise(description);
    transactions.push({
      date: row.date,
      amount: (row.sign * row.paise) / 100,
      description,
      // Words like "credit" (card) or "interest" also appear on payments.
      category: row.sign < 0 && category === 'Income' ? 'Other' : category,
    });
  }

  return {
    transactions,
    parseErrors,
    accountNumber,
    statementPeriod: rows.length ? { from: rows[0].date, to: rows.at(-1)!.date } : undefined,
    closingBalance: rows.length ? rows.at(-1)!.balance / 100 : undefined,
  };
}
