---
title: UXアンチパターンの正本
type: feature
service: elegantia
domain: quality-catalog
status: implemented
---

# UXアンチパターンの正本

## 価値と境界

UXを下げる実装（アンチパターン）をElegantiaにストックし、Revisorのレビュー観点とAugurのテスト項目へ渡す。
2026-10-17のneco指示「UXアンチパターン連携 — 共通設計」のうち、Elegantiaの担当（正本の保持と公開API）を実装する。
Genius側の判定・outbox再送、Augurのguardrail生成、Revisorの指摘は各サービスの担当で、この変更には含めない。

- カタログ項目: `quality/items/AP-アンチパターン/` の個別OKF Markdown。Gitレビューで版管理する。
- Genius由来項目: GeniusがPOSTで登録し、ローカルSQLiteへ保存する。登録した時点で正式項目とし、draft状態は持たない。
- 両方を `GET /api/antipatterns` で同じ形に統合して返す。契約は[API仕様](../interface/api.md)、保存形式は[データ仕様](../data/schema.md)。

## 不変条件

- EL-AP-01: アンチパターンは品質基準の件数・カテゴリ・カタログ版に含めない。AP追加で `data/catalog.json` の版と既存試験結果の対応を変えない。
- EL-AP-02: カタログ項目のIDは `AP` と2桁。Genius由来のIDは `AP-G-` とsourceRefのSHA-256先頭12桁で、sourceRefから一意に決まる。
- EL-AP-03: 同じsourceRefの再登録は200で既存IDを返し、保存済みの内容を更新しない。新規は201。
- EL-AP-04: POSTはloopbackの直接呼び出しだけ受け付ける。接続元が127.0.0.1/::1、Hostが `127.0.0.1:<port>` か `localhost:<port>`、プロキシ・Tunnel由来のヘッダ（cf-connecting-ip、cf-access-jwt-assertion、x-forwarded-*、forwarded）が無いこと。満たさなければ403。サーバのpublic/localモードに依らない。
- EL-AP-05: GETは公開読み取り。本文に秘匿情報を含めない前提で、Genius側がlocal-only・センシティブなカードを送らない。Elegantiaは受け取った本文をそのまま公開する。
- EL-AP-06: SQLiteが読めないとき、GETはカタログ項目だけの一覧で代用せず500を返す（無言フォールバック禁止）。
- EL-AP-07: 自動テストの指定（augur）はmetric・threshold・unit・percentile・scopeの組かnull。nullはレビュー指摘のみを意味する。

## 生成と表示

`scripts/render-antipatterns.mjs` がAP項目のOKFを検査し、`data/antipatterns.json` と `quality/antipatterns.md` を生成する。
`scripts/render-catalog.mjs` はAPディレクトリを品質基準の対象から外し、索引にアンチパターン一覧へのリンクを置く。
5見出しの解析は `scripts/okf-document.mjs` に集約し、品質基準とアンチパターンで同じ規則を使う。
Webは品質項目の検索語でアンチパターンも絞り込み、兆候・直し方・自動テスト指定・出典（カタログ／Genius登録）を表示する。

## 初期カタログ項目

| ID | 内容 | augur |
|---|---|---|
| AP01 | Web・APIの応答が1秒を超える | api_latency p95 ≤ 1000ms、scope `*` |
| AP02 | リクエスト中の同期的な外部問い合わせ | AP01と同じ計測 |
| AP03 | 呼び出しごとの外部全件再取得 | null（レビュー指摘のみ） |
