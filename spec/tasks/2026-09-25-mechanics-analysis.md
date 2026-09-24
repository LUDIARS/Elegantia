---
title: 上位設計を見直すためのメカニクス解析
type: task
service: elegantia
status: implemented
---

# 上位設計を見直すためのメカニクス解析

## 依頼と範囲

2026-09-25のneco指示「Elは上位設計の歪みを修正するためメカニクス解析もする」に対応する。既存辞書拡張のマージコミット`c4e5c18d7f3bbb21268833560bb57561abb59801`を基点に、専用worktreeの`feat/mechanics-analysis-20260925`で作業する。

目指す体験とルール・報酬・資源・進行の関係を調べ、原因候補、上位設計の修正案、代替案、副作用、再評価まで記録できるようにする。全項目の採用・達成を必須としない。個別作品の実測解析、サーバ側のLLM実行、対象プロジェクトの自動修正は今回の範囲に含めない。

## 仕様と実装の照合

- Praeforma: サービス所有カタログから接続先を確認し、`GET /api/projects?limit=100`の全12登録を参照。Elegantia/Elに対応する登録は無く、Pfの仕様ID・版は取得できない。自動登録は行わず、以下のローカル仕様を根拠とする。
- Anatomia: 登録プロジェクト`elegantia`を確認し、`plan --no-llm`と`context`で既存ドメイン・アンカーを照合した。plan hash: `e77ad7df1c01e7c1`。catalog/interface/local-evaluationの既存構成を使用する。
- 基点の仕様: `spec/feature/content-library.md`のEL-CONTENT-01〜04、`spec/ux/product.md`のUX-ELEGANTIA、既存のOKF形式。
- 実装根拠: `shared/criterion-identity.ts`、`shared/catalog.ts`、`shared/library.ts`、`shared/results.ts`、`scripts/render-catalog.mjs`、`scripts/render-library.mjs`、`src/http/library.ts`、`src/http/local.ts`、`web/src/Library.tsx`。
- Anatomiaは`.anatomia/layers.json`・`spec/domains/content-sources.json`不在のため既存仕様の見出しへフォールバックした。台帳整備やドメイン新設はこの変更へ混ぜない。

## 変更

- M01〜M12を追加し、16カテゴリ320項目にする。既存308項目の定義は維持する。
- 解析用の依頼文・記録様式と、安全周回の報酬が探索意図に逆行する架空例を追加する。ライブラリは7件から9件になる。
- 仕様・実装・実測・模型・仮説・提案を分け、修正対象の上位判断と副作用、採否、再評価を記録する。
- 既存の結果形式へ接続し、証拠の無い改善断定や架空URLによる達成扱いを避ける。結果保存API・DB形式は変更しない。
- 利用案内、Webの入口文、仕様EL-MECHANICS-01〜06、UX-W4、受け入れ確認計画を更新する。

## 確認

以下の静的確認を実施した。

- `npm ci --ignore-scripts --include=dev --no-audit --no-fund --offline`: 成功。環境はNode.js 24.14.1 / npm 11.11.0で、package.jsonの指定24.17.xとの差によるengine警告あり。指定版での確認とは扱わない。
- `npm run typecheck`: 成功。
- `npm run build`: 成功。生成時のスキーマ・ID一意性・5部構成・カテゴリ件数・ライブラリ参照の検査を通過した。依存先Zodのコメント注釈についてRollupの警告あり。
- 生成結果: 16カテゴリ320項目、メカニクス12項目、ライブラリ9件。カタログ版`2026-09-25.1+7dda08cfc1ca`。
- 基点の生成JSONと照合し、既存308項目の全フィールドが一致。全320項目の元文書が存在。
- `git diff --check`: 成功。

単体・統合・動作・起動テストは未実施。サービスの起動・再起動・本体への反映も行っていない。

実際のプレイヤー行動と体験、修正案の有効性は未確認。架空例は評価結果ではなく記入方法の例である。
