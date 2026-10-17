import { parse } from 'yaml';
// The five OKF sections shared by quality criteria and antipatterns, in their required order.
export const okfFields = [['ポイント', 'title'], ['実装内容', 'implementation'], ['達成しうるUX', 'experience'], ['品質達成要件', 'requiredCriteria'], ['追加達成要件', 'additionalCriteria']];
export const antipatternDirectory = 'AP-アンチパターン';
export const safeName = value => value.normalize('NFC').replace(/[<>:"/\\|?*\x00-\x1f]/g, '・').replace(/[. ]+$/, '');
export function parseOkfDocument(raw, file) {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw.replace(/\r\n/g, '\n'));
  if (!match) throw new Error(file + ': OKF frontmatter missing');
  const front = parse(match[1]);
  const headings = [...match[2].matchAll(/^## (.+)$/gm)];
  if (headings.length !== okfFields.length || headings.some((heading, index) => heading[1] !== okfFields[index][0]))
    throw new Error(file + ': expected five standard headings in order');
  const sections = {};
  for (let i = 0; i < headings.length; i++) {
    const value = match[2].slice(headings[i].index + headings[i][0].length, headings[i + 1]?.index).trim();
    if (!value) throw new Error(file + ': empty section');
    sections[okfFields[i][1]] = value;
  }
  if (front.title !== sections.title) throw new Error(file + ': title mismatch');
  return { front, sections };
}
