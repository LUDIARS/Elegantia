import { createHash } from 'node:crypto';
import type { AntipatternCatalog } from '../../shared/antipattern.ts';
import type { Catalog, Criterion } from '../../shared/catalog.ts';
import { contract } from '../contract-runtime.ts'; /* augur-inject:import:47fba4b8 */
import augurContract_fa8eaf70 from '../contracts/playtest-skill-criteria.contract.ts'; /* augur-inject:contract-predicate:9354851b */
import augurContract_3f06ea44 from '../contracts/playtest-skill-bundle.contract.ts'; /* augur-inject:contract-predicate:6f5bb02d */

type Aspect = 'ux' | 'control' | 'game';
const aspectsByCategory: Record<Criterion['categoryId'], readonly Aspect[]> = {
  C: ['ux', 'control'],
  D: ['game', 'ux'],
  A: ['control', 'game'],
  P: ['ux', 'control'],
  L: ['ux'],
  G: ['ux'],
  E: ['ux'],
  R: ['game'],
  N: ['game'],
  B: ['game'],
  O: ['ux'],
  V: ['control', 'game'],
  J: ['game', 'ux'],
  S: ['game'],
  T: ['control', 'game'],
  M: ['game'],
  I: ['ux', 'game'],
};

const json = (value: unknown): string => JSON.stringify(value, null, 2) + '\n';

/** @spec spec/feature/playtest-review-skill.md */
export function buildCriteria(catalog: Catalog) {
  return Object.fromEntries(catalog.categories.map(category => [
    category.id,
    catalog.items.filter(item => item.categoryId === category.id).map(item => ({
      id: item.id,
      title: item.title,
      categoryId: category.id,
      categoryName: category.name,
      aspects: aspectsByCategory[category.id],
      point: item.implementation,
      ux: item.experience,
      required: item.requiredCriteria,
    })),
  ]));
}
// @ts-expect-error augur-inject
buildCriteria = contract(buildCriteria, { ...augurContract_fa8eaf70, contractId: 'C-5', mode: 'observe', sample: 1, where: 'src/catalog/playtest-skill.ts:28', rule: 'contract-wrap', id: 'fa8eaf70' }); /* augur-inject:contract-wrap:fa8eaf70 */

function renderSkill(version: string, policy: string): string {
  const selectionPolicy = /^## 辞書の使い方と達成範囲\n\n([^\n]+)\n\n([^\n]+)\n/m.exec(
    policy.replace(/\r\n/g, '\n'),
  );
  if (!selectionPolicy) throw new Error('Missing selection guidance in quality/assessment-policy.md');

  return `---
name: elegantia-playtest-review
description: Ingenium などの試遊記録を使い、品質基準とアンチパターンに照らして UX・操作・ゲーム設計の感想を作る。
version: ${JSON.stringify(version)}
---

# Elegantia 試遊レビュー

1. プレイヤーに許可された説明書、試遊の観測と操作記録、提示された画像だけを使う。マスク原則に従い、非公開の値・ルール・分岐を調べたり、その存在を出力に示唆したりしない。観測から導いた原因の推測は仮説として扱う。
2. 共通品質 (\`C\`) とゲーム全般 (\`D\`) を起点に、試遊の範囲に合うカテゴリを [品質基準](references/criteria-by-category.json) のトップレベルキーから選ぶ。プロンプトに渡すのは必要なカテゴリまたは項目だけ。各項目の \`point\` は実装の着眼点、\`ux\` は期待する体験、\`required\` は達成要件、\`aspects\` は感想の観点を選ぶヒント。ルール・報酬・資源の因果を見る場合はメカニクス解析 (\`M\`) を参照する。
3. 感想の観点は \`ux\`（表示・案内・理解や体験）、\`control\`（入力に対する操作感・反応）、\`game\`（ルール・難度・報酬や進行）から選ぶ。良かった点と気になった点に、実際に観測した行動と結果を記し、根拠となる記録の tick や提示された shot の番号を添える。番号は記録に実在するものだけを引用する。
4. [アンチパターン](references/antipatterns.json) の \`detect\` を観測と照合する。兆候を裏付ける証拠がある場合は項目 ID と根拠を記し、\`fix\` を改善案の参考にする。確認できた現象と原因の仮説を分ける。

初見の場面では C35（視線誘導）と C36（UX導線）を独立に扱う。実測視線、初見参加者の発話・行動、AIの画面所見を区別し、到達ログだけで気づきを合格にしない。根拠が足りない側は未確認とする。

## 評価範囲

${selectionPolicy[1]}

${selectionPolicy[2]}

この感想は試遊範囲での評価に使う。美意識の最終合格には実機・実時間の体験審査も必要。
`;
}

/** @spec spec/feature/playtest-review-skill.md */
export function buildPlaytestSkill(catalog: Catalog, antipatterns: AntipatternCatalog, policy: string) {
  const files = {
    'SKILL.md': renderSkill(catalog.version, policy),
    'references/criteria-by-category.json': json(buildCriteria(catalog)),
    'references/antipatterns.json': json({
      version: antipatterns.version,
      items: antipatterns.entries.map(({ item: { id, title, summary, detect, fix } }) =>
        ({ id, title, summary, detect, fix })),
    }),
  };
  return {
    ...files,
    'manifest.json': json({
      catalogVersion: catalog.version,
      criteriaCount: catalog.items.length,
      antipatternCount: antipatterns.entries.length,
      sha256: Object.fromEntries(Object.entries(files).map(([path, text]) =>
        [path, createHash('sha256').update(text, 'utf8').digest('hex')])),
    }),
  };
}
// @ts-expect-error augur-inject
buildPlaytestSkill = contract(buildPlaytestSkill, { ...augurContract_3f06ea44, contractId: 'C-6', mode: 'observe', sample: 1, where: 'src/catalog/playtest-skill.ts:74', rule: 'contract-wrap', id: '3f06ea44' }); /* augur-inject:contract-wrap:3f06ea44 */
