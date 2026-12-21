// Rebuilds a page's rows from positioned PDF text, because PDFs store text in any order.

export interface PositionedText {
  str: string;
  width: number;
  transform: number[]; // [3] is the text height, [4] is x, [5] is y, measured from the bottom left
}

const POINTS_PER_CHAR = 3;
const SAME_ROW = 3;

/**
 * One line per row, padded so that columns line up, with an empty line where there is a gap.
 * parseStatementText relies on both.
 */
export function itemsToText(items: PositionedText[]): string {
  const rows: { y: number; items: PositionedText[] }[] = [];
  const visible = items.filter((i) => i.str.trim()).sort((a, b) => b.transform[5] - a.transform[5]);
  for (const item of visible) {
    const row = rows.at(-1);
    if (row && row.y - item.transform[5] <= SAME_ROW) row.items.push(item);
    else rows.push({ y: item.transform[5], items: [item] });
  }
  return rows.map((row, i) => {
    const gapAbove = i ? rows[i - 1].y - row.y : 0;
    let line = '';
    for (const item of row.items.sort((a, b) => a.transform[4] - b.transform[4])) {
      // Line up right edges, since amounts are right-aligned.
      const end = Math.round((item.transform[4] + item.width) / POINTS_PER_CHAR);
      const gap = line ? 1 : 0;
      line += ' '.repeat(Math.max(end - item.str.length - line.length, gap)) + item.str;
    }
    return gapAbove > 2 * Math.abs(row.items[0].transform[3]) ? `\n${line}` : line;
  }).join('\n');
}
