import { access } from 'node:fs/promises';

/** Category whose criteria each define the assured state of one fine behaviour. */
export const shosaCategoryId = 'Y';
/** The six conditions of an assured state, then the evidence, in the order a criterion must write them. */
export const shosaConditionLabels = ['発生', '形', '分離', '収束', '重なり', '条件差', '証拠'];

// <received date>-<serial>-<name>.md; the folder's README is not a card.
const humanCardPattern = /^quality\/shosa-cards\/\d{4}-\d{2}-\d{2}-\d{2}-[^/\\\x00-\x1f]+\.md$/;
// Tip cards live in another repository: <source>/<collected date>/<serial>, without the extension.
const tipCardPattern = /^[a-z0-9.-]+\/\d{4}-\d{2}-\d{2}\/\d{3}$/;

function readConditionLabels(requiredCriteria) {
  return requiredCriteria.split('\n').map(line => /^- ([^：]+)：\S/.exec(line)?.[1] ?? null);
}

/**
 * @spec spec/feature/shosa-quality-state.md
 * @param {unknown} shosa the `x-elegantia.shosa` block of the criterion
 * @param {string} requiredCriteria body of the 品質達成要件 section
 * @param {URL} root repository root the human card paths are resolved against
 * @param {string} label name used in the error message
 */
export async function assertShosaDefinition(shosa, requiredCriteria, root, label) {
  if (!shosa || typeof shosa !== 'object' || Array.isArray(shosa)) throw new Error(label + ': shosa source missing');
  const { source, cards } = shosa;
  if (!Array.isArray(cards) || cards.length === 0 || cards.some(card => typeof card !== 'string') ||
      new Set(cards).size !== cards.length) throw new Error(label + ': shosa cards must be a non-empty list without duplicates');
  if (source === 'human') {
    for (const card of cards) {
      if (!humanCardPattern.test(card)) throw new Error(label + ': human shosa card must be under quality/shosa-cards/: ' + card);
      try {
        await access(new URL(card.split('/').map(encodeURIComponent).join('/'), root));
      } catch (cause) {
        throw new Error(label + ': shosa card not found: ' + card, { cause });
      }
    }
  } else if (source === 'volputas') {
    const invalid = cards.find(card => !tipCardPattern.test(card));
    if (invalid) throw new Error(label + ': invalid tip card reference: ' + invalid);
  } else {
    throw new Error(label + ': shosa source must be human or volputas');
  }
  const labels = readConditionLabels(requiredCriteria);
  if (labels.length !== shosaConditionLabels.length || labels.some((value, index) => value !== shosaConditionLabels[index]))
    throw new Error(label + ': 品質達成要件 must list ' + shosaConditionLabels.join('・') + ' in this order');
}
