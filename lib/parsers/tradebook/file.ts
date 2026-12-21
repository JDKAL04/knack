// Turns a CSV or Excel file into a table of text cells. Runs in the browser.

import Papa from 'papaparse';

export async function readTable(file: File): Promise<string[][]> {
  if (!/\.xlsx?$/i.test(file.name)) {
    return Papa.parse<string[]>(await file.text(), { skipEmptyLines: true }).data;
  }
  const XLSX = await import('xlsx');
  const book = XLSX.read(await file.arrayBuffer(), { cellNF: true });
  const sheet = book.Sheets[book.SheetNames[0]];
  // Convert dates here: the library's own Date conversion is a day early in Indian time.
  for (const cell of Object.values(sheet) as { t?: string; v?: unknown; z?: string; w?: string }[]) {
    if (cell?.t === 'n' && cell.z && XLSX.SSF.is_date(cell.z)) {
      const { y, m, d } = XLSX.SSF.parse_date_code(cell.v as number);
      cell.t = 's';
      delete cell.z;
      cell.v = cell.w = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }
  return XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, blankrows: false, defval: '' })
    .map((row) => row.map(String));
}
