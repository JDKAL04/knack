import { parseStatement, SUPPORTED_BANKS } from '../lib/parsers/index';
import { itemsToText } from '../lib/parsers/pdf-text';

// All statements here are made up. Layouts follow each bank's column order.
const amounts = (text: string) => parseStatement(text, 'hdfc').transactions.map((t) => t.amount);

describe('money in or out', () => {
  test('HDFC: two-digit years, one amount column filled', () => {
    const r = parseStatement(`
HDFC BANK   Account No : 50100000000000
Date      Narration                  Chq./Ref.No.      Value Dt   Withdrawal    Deposit      Balance
          Opening Balance                                                                  10,000.00
01/05/26  UPI-SWIGGY-SWIGGY@ICICI    0000612345678901  01/05/26      450.00                 9,550.00
02/05/26  SALARY ACME LTD            0000612345678902  02/05/26                80,000.00   89,550.00`, 'hdfc');
    expect(r.transactions).toEqual([
      { date: '2026-05-01', amount: -450, description: 'UPI-SWIGGY-SWIGGY@ICICI', category: 'Dining' },
      { date: '2026-05-02', amount: 80000, description: 'SALARY ACME LTD', category: 'Income' },
    ]);
    expect(r).toMatchObject({
      accountNumber: '50100000000000', closingBalance: 89550, parseErrors: [],
      statementPeriod: { from: '2026-05-01', to: '2026-05-02' },
    });
  });

  test('ICICI: serial number first, and "dr" inside a word is not a debit', () => {
    const r = parseStatement(`
Opening Balance 1,000.00
1  03/05/2026  03/05/2026  -  REFUND ANDREW HYDRO  0.00  500.00  1,500.00
2  04/05/2026  04/05/2026  -  AMAZON               200.00  0.00  1,300.00`, 'icici');
    expect(r.transactions.map((t) => [t.amount, t.description])).toEqual([[500, 'REFUND ANDREW HYDRO'], [-200, 'AMAZON']]);
  });

  test('SBI: month names', () => {
    const r = parseStatement(`
Opening Balance 1,000.00
5 May 2026  5 May 2026  BY TRANSFER-NEFT  250.00  1,250.00
15 Jun 2026  15 Jun 2026  ATM WDL  100.00  1,150.00`, 'sbi');
    expect(r.transactions.map((t) => [t.date, t.amount])).toEqual([['2026-05-05', 250], ['2026-06-15', -100]]);
  });

  test('Kotak: Dr/Cr beside the amounts, no opening balance', () => {
    expect(amounts(`
01-05-2026  UPI/ZOMATO  300.00(Dr)  700.00(Cr)
02-05-2026  NEFT IN     100.00(Cr)  800.00(Cr)`)).toEqual([-300, 100]);
  });

  test('newest first, including when every row has the same date', () => {
    expect(amounts(`
03-05-2026  C  50.00  1,150.00
02-05-2026  B  200.00  1,200.00
01-05-2026  A  100.00 Cr  1,000.00`)).toEqual([100, 200, -50]);
    expect(amounts(`
01-05-2026  C  50.00  1,150.00
01-05-2026  B  200.00  1,200.00
01-05-2026  A  100.00 Cr  1,000.00`)).toEqual([100, 200, -50]);
  });

  test('overdrawn balances', () => {
    expect(amounts(`
Opening Balance 100.00
01/05/2026  RENT  300.00  -200.00
02/05/2026  CASH  500.00  300.00
03/05/2026  FEE   400.00  100.00 Dr`)).toEqual([-300, 500, -400]);
  });

  test('first row without an opening balance is read from its column', () => {
    expect(amounts(`
01/05/2026  FIRST       450.00              9,550.00
02/05/2026  SALARY               1,000.00  10,550.00
03/05/2026  RENT        500.00             10,050.00`)).toEqual([-450, 1000, -500]);
  });
});

describe('what it refuses to guess', () => {
  test('rows it cannot read are reported, not dropped or guessed', () => {
    const r = parseStatement(`
01/05/2026  UNKNOWN DIRECTION  450.00  9,550.00
02/05/2026  FEE  50.00  9,500.00
32/05/2026  BAD DATE  10.00  9,490.00
04/05/2026  ONE AMOUNT ONLY  9,480.00`, 'axis');
    expect(r.transactions.map((t) => t.amount)).toEqual([-50]);
    expect(r.parseErrors.map((e) => e.slice(0, 5)).sort()).toEqual(['01/05', '04/05', '32/05']);
  });

  test('headers, totals and empty text are not transactions', () => {
    for (const { id } of SUPPORTED_BANKS) {
      const r = parseStatement('Statement from 01/05/2026 to 31/05/2026\nClosing Balance 31/05/2026 500.00\nTotal 1.00 2.00', id);
      expect([r.transactions, r.parseErrors]).toEqual([[], []]);
    }
  });

  test('a payment is never filed as income', () => {
    const [t] = parseStatement('Opening Balance 900.00\n01/05/2026 CREDIT CARD PAYMENT 100.00 800.00', 'hdfc').transactions;
    expect(t).toMatchObject({ amount: -100, category: 'Other' });
  });
});

describe('descriptions', () => {
  test('wrapped lines are joined, reference columns and footers are not', () => {
    const r = parseStatement(`
Opening Balance 1,000.00
01/04/26  TO TRANSFER-UPI/DR/609112345678/SWIGGY/YESB  609112345678  01/04/26   100.00     900.00
            swiggy@ybl/Food order
02/04/26  NEFT CR ACME PVT LTD                         N0912         02/04/26              50.00    950.00
          TRANSACTION TOTAL
          OFFICE ADDRESS`, 'hdfc');
    expect(r.transactions.map((t) => [t.amount, t.description])).toEqual([
      [-100, 'TO TRANSFER-UPI/DR/SWIGGY/YESB swiggy@ybl/Food order'], [50, 'NEFT CR ACME PVT LTD'],
    ]);
  });

  test('a gap ends the description', () => {
    const r = parseStatement('Opening Balance 10.00\n01/04/26  A SHOP    1.00  9.00\n\n            Branch', 'hdfc');
    expect(r.transactions[0].description).toBe('A SHOP');
  });
});

test('PDF text is put back into rows and columns', () => {
  const at = (str: string, x: number, y: number) => ({ str, width: str.length * 3, transform: [10, 0, 0, 10, x, y] });
  // Stored out of order, with one item sitting slightly lower on the same row.
  const text = itemsToText([at('9,550.00', 300, 700), at('B', 60, 680), at('A', 60, 699), at(' ', 90, 700), at('01/05/26', 0, 700)]);
  const lines = text.split('\n');
  expect(lines.map((l) => l.trim().split(/\s+/))).toEqual([['01/05/26', 'A', '9,550.00'], ['B']]);
  expect(lines[0].length).toBe(108);
});
