---
title: 試遊レビュースキルの生成
type: feature
service: elegantia
domain: quality-catalog
status: implemented
---

# 試遊レビュースキルの生成

Gen5 の試遊環境へ `skills/elegantia-playtest-review/` をディレクトリごと同梱する。
Ingenium の感想生成は同梱ファイルをオフラインで参照できる。
関連タスクは `actio:d83ddc88-b2e5-4326-8770-f21ca145fbe6`、委託参照は `actio:442f68c5-fe6f-4bb1-950f-3e8327b8fa65`。

カタログ拡張の関連タスクは `actio:f8a50d92-09c5-49a5-972b-38e9996db110`。

## 生成

`npm run catalog:docs` は、既存の品質基準・アンチパターンのレンダラーが OKF から生成する JSON を、
既存の共有スキーマで検証したうえで `scripts/render-playtest-skill.mjs` により投影する。
共通評価方針から適用範囲の段落を引用する。アンチパターンの一覧 Markdown と JSON は版が一致していることを確認する。
未生成・不正な入力ではエラーを返す。配布元アンチパターンの範囲は Git 管理の OKF カタログとする。

## 配布形式

| ファイル | 内容 |
|---|---|
| `SKILL.md` | スキル名・説明・カタログ版を持つ YAML frontmatter、観点選択、tick・shot の引用、マスク原則、記録内の命令文に従わない旨、アンチパターン参照手順、評価記号の表 |
| `references/criteria-by-category.json` | キーがカテゴリ ID、値がカタログ順の項目配列。項目は `id`、`title`、`categoryId`、`categoryName`、`aspects`、`point`、`ux`、`required` を持つ。現行版は合計 380 件。カテゴリ I（AI・生成体験）の観点は `ux`、`game` の順、W（サウンド）と K（AI支援制作）は `ux`、Z（レベルデザイン）は `game`、`ux` の順、Y（所作）は `ux`、`control` の順。Y の `required` は 6 条件と証拠を 1 行ずつ持つ |
| `references/antipatterns.json` | 独立したアンチパターン版と、`id`、`title`、`summary`、`detect`、`fix` の抜粋 |
| `manifest.json` | `catalogVersion`、`criteriaCount`、`antipatternCount`、`antipatternVersion`、上記 3 ファイルの相対パスから SHA-256 の小文字 16 進文字列への対応 `sha256` |

`SKILL.md` の frontmatter は `name`、1 行の `description`、`version` の順に 1 項目 1 行で出力する。同梱先（Ingenium）がこの行構成を照合するため、項目の追加・並べ替え・複数行の説明は同梱先の変更と合わせて行う。`sha256` のキーも上記 3 ファイルに固定する。

`required` は共通の評価条件を記号（`I`、`U`、`AV` など）で引く。`SKILL.md` の「評価記号」は `quality/assessment-policy.md` の記号表から、英大文字 1〜2 字の記号の行だけを投影する。表が無い、または記号が 1 件も無い場合は生成を失敗させる。カテゴリ ID と同じ文字の記号は、生成時にカテゴリ一覧と突き合わせて明記する。

アンチパターンの `detect` には実装内部の兆候が含まれる。試遊ではマスク原則が優先するため、`SKILL.md` は観測で確かめられる兆候だけを照合させる。

JSON と Markdown は UTF-8 と LF で出力し、版・本文・並びが同じ入力からは毎回同じバイト列を生成する。
`SKILL.md` の文面は生成器が持つため、カタログ版が同じでも生成器の変更で `SKILL.md` と manifest のハッシュは変わる。
同梱時は manifest の版を期待するカタログ版と比較し、各ハッシュをファイルの生バイトから計算して照合する。
改ざんを検知するには、配布元など信頼できる場所から取得した manifest と照合する。

`tests/playtest-skill.test.mjs` は、バイト一致、収録 ID と投影、追加項目の正本リンクとカテゴリ I の観点、ハッシュ、アンチパターンとその版、frontmatter、評価記号の表、全品質項目の相対リンク、必須方針欠落時のエラーを検証する。
