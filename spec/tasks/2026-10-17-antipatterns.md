---
title: UXアンチパターンの正本とAPI
type: task
service: elegantia
status: implemented
---

# UXアンチパターンの正本とAPI

## 依頼と範囲

Actioタスク `actio:e75c455c-1e01-49db-9c5a-dc160112c98d`（2026-10-17、neco指示「UXアンチパターン連携 — 共通設計」の再委託）に対応する。
origin/main `07f4901` を基点に専用worktreeの `feat/antipatterns` で作業する。
Elegantiaの担当はアンチパターンの正本と `GET/POST /api/antipatterns`。Genius・Augur・Revisor側の連携は各リポで扱う。

## 変更

- `quality/items/AP-アンチパターン/` にAP01〜AP03を既存と同じOKF 5見出しで追加し、`x-elegantia` にdetect・fix・augurを持たせた。
- `scripts/render-antipatterns.mjs` で `data/antipatterns.json` と `quality/antipatterns.md` を生成する。5見出しの解析は `scripts/okf-document.mjs` に切り出し、品質基準の生成と共有した。品質カタログの版（`2026-09-25.1+7dda08cfc1ca`）は変わらない。
- `migrations/003_antipatterns.sql`、`src/db/antipatterns.ts`、`src/http/antipatterns.ts`、`src/runtime/loopback-request.ts` でGenius由来の登録と統合一覧を提供する。
- Webの品質項目検索と同じ語でアンチパターンを絞り込んで表示する。
- 仕様: [機能仕様](../feature/antipatterns.md) EL-AP-01〜07、[API](../interface/api.md)、[データ](../data/schema.md)、[OKF](../interface/okf.md)、[受け入れ確認](../test/acceptance.md)。

## 再利用の採否

- 採用: 既存OKFの5見出し解析（render-catalog.mjsから共通化）、SQLite接続とmigration連番適用（`src/db/connect.ts`）、Zodによる境界検証、`clientError` によるエラー整形、`get()` による取得。
- 不採用: `isLocalAccess`（Host/Originだけを見る。Tunnelもloopbackから接続するため、接続元アドレスとプロキシヘッダを併せて見る `isLoopbackRequest` を別に置いた）、WebSocket `module_request`（Geniusからのサービス間登録はHTTP POSTの契約）。

## 未実施

- テスト（`tests/antipatterns.test.mjs`）は追加したが、依頼の規則により実行していない。型検査（server・web）は実施し、エラーなし。
- サービスの再起動・起動確認は行っていない。
