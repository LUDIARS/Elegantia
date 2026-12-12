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
| `SKILL.md` | スキル名・説明・カタログ版を持つ YAML frontmatter、観点選択、tick・shot の引用、マスク原則、アンチパターン参照手順 |
| `references/criteria-by-category.json` | キーがカテゴリ ID、値がカタログ順の項目配列。項目は `id`、`title`、`categoryId`、`categoryName`、`aspects`、`point`、`ux`、`required` を持つ。現行版は合計 340 件。カテゴリ I（AI・生成体験）の観点は `ux`、`game` の順 |
| `references/antipatterns.json` | 独立したアンチパターン版と、`id`、`title`、`summary`、`detect`、`fix` の抜粋 |
| `manifest.json` | `catalogVersion`、`criteriaCount`、`antipatternCount`、上記 3 ファイルの相対パスから SHA-256 の小文字 16 進文字列への対応 `sha256` |

JSON と Markdown は UTF-8 と LF で出力し、版・本文・並びが同じ入力からは毎回同じバイト列を生成する。
同梱時は manifest の版を期待するカタログ版と比較し、各ハッシュをファイルの生バイトから計算して照合する。
改ざんを検知するには、配布元など信頼できる場所から取得した manifest と照合する。

`tests/playtest-skill.test.mjs` は、バイト一致、収録 ID と投影、追加項目の正本リンクとカテゴリ I の観点、ハッシュ、アンチパターン、frontmatter、必須方針欠落時のエラーを検証する。
