/** A shared evaluation condition that criteria cite by symbol (`I`, `AV`) instead of repeating it. */
export interface AssessmentSymbol {
  readonly symbol: string;
  readonly condition: string;
}

const tableHeader = '| 記号 | 評価条件・初期目標 |';
const symbolPattern = /^[A-Z]{1,2}$/;

/** @spec spec/feature/playtest-review-skill.md */
export function readAssessmentSymbols(policy: string): AssessmentSymbol[] {
  const lines = policy.replace(/\r\n/g, '\n').split('\n');
  const header = lines.indexOf(tableHeader);
  if (header < 0) throw new Error('Missing evaluation symbol table in quality/assessment-policy.md');

  const symbols: AssessmentSymbol[] = [];
  // Skip the header and its separator row, then read until the table ends.
  for (const line of lines.slice(header + 2)) {
    if (!line.startsWith('|')) break;
    const cells = line.split('|').slice(1, -1).map(cell => cell.trim());
    const [symbol, condition] = cells;
    // The table also holds rows that describe criterion ranges; those are not symbols a criterion can cite.
    if (cells.length === 2 && symbol && condition && symbolPattern.test(symbol)) symbols.push({ symbol, condition });
  }
  if (symbols.length === 0) throw new Error('No evaluation symbols in quality/assessment-policy.md');
  return symbols;
}
