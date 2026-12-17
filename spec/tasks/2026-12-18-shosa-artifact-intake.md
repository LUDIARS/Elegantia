---
title: 人の所作カードの受け口を Artifact の投稿と GitHub PR に定める
type: task
service: elegantia
domain: quality-catalog
status: implemented
---

# 人の所作カードの受け口を Artifact の投稿と GitHub PR に定める

## 依頼と範囲

2026-12-18 の neco 指示「人間の所作については Artifact 経由の投稿 → GitHub PR とする」に対応する。対応する Actio タスクは登録していない。
同日の[制作Tipsとの突合による項目追加と所作の品質担保状態](2026-12-18-volputas-crosscheck-shosa.md)で、人のカードは「チャットで出されたものを写す」としていた。これを改める。
専用 worktree の `feat/shosa-artifact-intake` で、ローカル main `11357ef` から作業する。

## 変更

- 人の所作の経路を「Artifact から投稿 → AI がカードと項目を起こして GitHub の PR を出す → 人が確かめてマージする」と定めた。[所作カードから品質担保状態を定義する](../feature/shosa-quality-state.md)に不変条件 S-7 と段階の表を足した。
- 取り込みの手順を `.claude/skills/shosa-intake/SKILL.md` に置いた。GitHub から clone したセッションがそのまま読める。投稿の欄、カードへの写し方、既存項目との重なりの扱い、PR の本文、指摘への対応、公開リポジトリとしての注意を持つ。
- 共通評価条件、所作のテンプレート、`quality/shosa-cards/README.md`、README の記述を経路に合わせた。共通評価条件の表は、人のカードで増えるため「Y01以降」と書く。
- テストは、所作の件数と revision を下限で確かめる形にした。人のカードを 1 件足すたびにテストを書き換えなくて済む。
- 共通評価条件が変わったため、基底版を `2026-12-18.2` にした。

## 決めたこと

- 所作の PR は同時に 1 本にする。カードを足すたびに `data/catalog.json` などの生成物が変わり、並行する PR どうしが衝突するため。
- マージは人が行う。PR は「どの状態を担保と呼ぶか」の定義を人が確かめる場であり、作品が担保されたかは試験の記録と人の申し送りで決まる。
- 投稿用の Artifact のページは、このリポジトリの範囲に入れない。ここでは投稿の欄と PR の作り方だけを決める。

## 残したもの

- 投稿用の Artifact のページの作成と公開。このセッションには Artifact を公開する手段が無い。
- 投稿に PR の URL と状態を返す仕組み。ページの作りに依存するため、手順には「返す」とだけ書いた。
- open のままの GitHub PR #1（C35・C36 の追加）。main が 380 件になったため、取り込むには載せ直しが要る。

## 検証

- `npm run catalog:docs` が通り、380 件を生成した。項目の本文と件数は変わらない。
- 型検査（`tsc --noEmit`）が通る。
- テスト（`node --test`）とサービス起動は実行していない。
