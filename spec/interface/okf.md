---
title: 品質項目OKFとWeb集約の契約
type: interface
service: elegantia
domain: quality-catalog
status: implemented
---

# 品質項目OKF

## 正本

1項目1ファイル、`quality/items/C-共通品質/C01-即時の受付.md` のようにカテゴリ別ディレクトリとID・タイトルを含む名前で配置する。IDはfrontmatterで維持し、ファイル名には実際の項目タイトルを使う。
AIFormatのOKFに合わせてYAML frontmatterにtitle、type: feature、service: elegantia、domain、status、tagsを置く。
`x-elegantia` にid、category、revisionを持たせる。statusは文書のライフサイクルであり試験の判定ではない。
本文H1はIDと名称、H2は次の5つだけをこの順序で必須とする。

1. ポイント
2. 実装内容
3. 達成しうるUX
4. 品質達成要件
5. 追加達成要件

全見出しを空にしない。YAML titleとポイント本文を一致させる。
H1と最初のH2の間には、共通の評価条件 `quality/assessment-policy.md` へのリンクを含む1文を置く。この導入文とfrontmatterのtagsは5見出しの外にあり、変更してもカタログ版とrevisionは変わらない。
tagsは `quality` とカテゴリIDを必ず含め、分野を表す語（`3dcg`、`mechanics` など）を足してよい。
内容変更時はrevisionを増やす。IDの再利用は禁止する。
カテゴリー定義と期待件数はconfig/catalog.jsonが所有する。
受理するカテゴリIDと2桁の項目IDの構文はshared/criterion-identity.tsに集約する。カタログ、結果入力、申し送り、テンプレート参照、公開MD経路は同じ定義を使う。IDの構文が正しくても、結果保存時にはカタログに実在するか照合する。

## 所作

カテゴリ Y（所作）の項目は、小さな振る舞いを 1 件ずつ扱う。`x-elegantia.shosa` に次を持たせる。

| 項目 | 値 |
|---|---|
| `source` | `human`（人が出した所作カード）または `volputas`（制作 Tips のカード） |
| `cards` | もとにしたカードの配列。重複なしで 1 件以上。`human` は `quality/shosa-cards/<受け取った日>-<連番>-<名前>.md`、`volputas` は `<ソース>/<収集日>/<連番>` |

品質達成要件は `- 発生：`、`- 形：`、`- 分離：`、`- 収束：`、`- 重なり：`、`- 条件差：`、`- 証拠：` の 7 行をこの順に書く。条件の意味は `quality/assessment-policy.md` の「所作の品質担保状態」が持つ。
scripts/okf-shosa.mjs が、出所の値、カードの参照の書式、人のカードの実在、7 行の並びを検査し、外れていれば生成を失敗させる。`shosa` はカタログ版のハッシュに入らない。品質達成要件の本文はハッシュに入る。
仕様は [所作の品質担保状態](../feature/shosa-quality-state.md)。

## アンチパターン

`quality/items/AP-アンチパターン/AP01-<タイトル>.md` に同じ5見出しで置く。frontmatterはdomain: antipattern、`x-elegantia`にid（AP+2桁）、category: AP、revision、createdAtを持つ。
さらに`x-elegantia`へレビュー用のdetect（兆候の配列）、fix（推奨する直し方）、augur（metric・threshold・unit・percentile・scopeの組、またはnull）を持たせる。
5見出しの意味は、ポイント=名称、実装内容=避けるべき実装（APIのsummary）、達成しうるUX=避けたときの体験、品質達成要件=レビュー・計測で落とす条件、追加達成要件=望ましい追加対応。
アンチパターンは品質基準の件数・カテゴリ・カタログ版に含めず、render-antipatterns.mjsがdata/antipatterns.jsonとquality/antipatterns.mdを生成する。

## 集約

scripts/render-catalog.mjsが全個別MDを読み、書式・ID・見出し順・件数を確認して生成する。
個別MDの相対リンクは scripts/okf-links.mjs で検査し、指す先のファイルが無ければ生成を失敗させる。外部URLとページ内アンカーは検査しない。
生成時にも実行時と同じカタログスキーマを適用し、未対応カテゴリや文書パスを配信用JSONへ出力しない。生成スクリプトが直接読むTypeScriptの相対importは、サーバビルド時にrewriteRelativeImportExtensionsでJavaScriptへ書き換える。
data/catalog.jsonはWeb配信のための派生データで、別の編集正本にしない。
quality/index.mdは分野別リンク一覧、catalog.mdは全項目を5見出しで並べた総覧。
カタログ版は基底版と全内容のSHA-256短縮ハッシュで識別する。
配信用documentPathはハッシュから除く。配置・改名のみでは品質版を変えず、既存の試験結果との対応を維持する。
生成はbuild時の明示処理。HTTP GETでは書込みを行わない。

## Web

本文の全フィールドとIDを検索対象とする。分野と結果状態の絞り込みを組み合わせる。
各項目の詳細から元のOKF Markdownをダウンロードできる。
