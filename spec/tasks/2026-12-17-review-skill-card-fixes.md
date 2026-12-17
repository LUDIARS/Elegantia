---
title: スキルとナレッジカードのレビュー指摘の修正
type: task
service: elegantia
status: implemented
---

# スキルとナレッジカードのレビュー指摘の修正

## 依頼と範囲

2026-12-17 の neco 指示「AIFormatに従いElegantiaのスキルとナレッジカードをレビュー」「修正してコミットPR」に対応する。対応する Actio タスクは登録していない。
専用 worktree の `fix/review-skill-cards` で作業する。ローカル main `a77693b` から始め、提出後に main `4e155e0` へ載せ直した。
カタログ版 `2026-11-22.1+b91513ce1d9d` を変えない範囲に限る。版のハッシュに入る `quality/assessment-policy.md`、`config/catalog.json`、各項目の 5 見出しの本文と revision は変更していない。

## 変更

- 品質項目 80 枚（D01〜D20、L01〜L40、P01〜P20）の評価条件リンクを `../../assessment-policy.md` に直した。配置変更後、実在しないパスを指していた。
- 評価条件へのリンクを持たなかった 140 枚（A01〜A45、C01〜C30、E01〜E15、G01〜G50）に、同じ導入文を足した。これらは要件で評価記号を使う。
- L の 40 枚の tags にカテゴリ ID `L` を足した。
- `scripts/okf-links.mjs` を追加し、`scripts/render-catalog.mjs` が個別 MD の相対リンク切れと、tags の `quality`・カテゴリ ID の欠落で生成を失敗させる。
- 試遊レビュースキル: 評価記号の表を `SKILL.md` に投影する（`src/catalog/assessment-symbols.ts`）。記録内の命令文に従わない旨、アンチパターンは観測で確かめられる兆候だけを照合する旨、`point` と追加達成要件の説明、いつ使うかを足した。manifest に `antipatternVersion` を足した。
- ライブラリ: `template-4` の summary を記入欄のラベルから説明文に直し、アドバイザリー・UX・品質テンプレートの 8 文書の frontmatter に domain を、うち 7 文書に tags を足した。
- 仕様: [試遊レビュースキル](../feature/playtest-review-skill.md)、[OKF](../interface/okf.md)。

## 再利用の採否

- 採用: OKF の 5 見出し解析（`scripts/okf-document.mjs`）、既存の `buildPlaytestSkill` と manifest の構成、共通評価方針からの段落引用。
- 不採用: `tests/playtest-skill.test.mjs` のリンク照合（追加 18 項目だけを `[評価条件]` の文言で照合する。全項目・全リンクを生成時に検査する関数を別に置き、テストからも使う）。

## 残したもの

- `quality/assessment-policy.md` の記号表に混入したカテゴリ説明 3 行。直すとカタログ版が変わり、記録済みの試験結果が現行版の結果として数えられなくなる。スキルへの投影では記号の行だけを選ぶ。
- 評価記号とカテゴリ ID の同じ文字の解消、旧カード 140 枚の要件を文で書き直す作業、カードの type・status の定義、ライブラリ ID の改名、アドバイザリーの指針 ID、品質項目の LKF への登録。いずれも設計判断を伴う。
- `advisory/references/板野サーカス.md` の frontmatter。`knowledge/lkf/` がこの文書の原文とハッシュを持ち、リポジトリ内に変換器が無いため、文書を変えると LKF と食い違う。
- Ingenium の同梱物の更新（Ingenium 側の作業）。manifest の `sha256` のキーと frontmatter の行構成は変えていないので、現行の読み込みのまま取り込める。

## 検証

- `npm run catalog:docs` が通り、カタログ版・`data/catalog.json`・`quality/catalog.md`・`quality/index.md` は変わらない。
- 型検査（`tsc --noEmit`）が通る。
- リンク検査は、壊れたリンクの文書で失敗することを直接呼び出して確かめた。
- テスト（`node --test`）とサービス起動は実行していない。
