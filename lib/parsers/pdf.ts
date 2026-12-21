// Reads a bank statement PDF in the browser. The file never leaves the device.

import { parseStatement, type ParseResult, type SupportedBank } from './index';
import { itemsToText } from './pdf-text';

export async function parseStatementPdf(data: ArrayBuffer, bank: SupportedBank): Promise<ParseResult> {
  const pdfjs = await import('pdfjs-dist');
  // Bundled with the app, so nothing is fetched from a CDN.
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

  const task = pdfjs.getDocument({ data });
  try {
    const doc = await task.promise;
    const pages: string[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const { items } = await (await doc.getPage(n)).getTextContent();
      pages.push(itemsToText(items.filter((item) => 'str' in item)));
    }
    const result = parseStatement(pages.join('\n\n'), bank);
    if (!result.transactions.length) {
      throw new Error(result.parseErrors.length
        ? `Found ${result.parseErrors.length} rows but could not read their amounts, so nothing was added.`
        : "No transactions found in this PDF. Scanned statements can't be read.");
    }
    return result;
  } finally {
    await task.destroy();
  }
}
