---
title: "Web・APIの応答が1秒を超える"
type: feature
service: elegantia
domain: antipattern
status: planned
tags: [antipattern, AP, latency]
x-elegantia:
  id: AP01
  category: AP
  revision: 1
  createdAt: "2026-10-17T00:00:00.000Z"
  detect:
    - "画面表示やAPI応答の計測で1000msを超える要求がある"
    - "応答時間の計測・既定guardrailを持たないWeb/API"
    - "タイムアウトを数秒以上に伸ばして失敗を避けている呼び出し側"
  fix: "応答経路から重い処理を外し、キャッシュ・裏更新・事前計算・ページングで1秒以内に返す。時間がかかる処理は受付を即時に返して進捗を通知する"
  augur:
    metric: api_latency
    threshold: 1000
    unit: ms
    percentile: 95
    scope: "*"
---

# AP01 Web・APIの応答が1秒を超える

## ポイント

Web・APIの応答が1秒を超える

## 実装内容

画面の表示やAPIの応答に1秒を超える時間がかかる実装。全てのWeb/APIで、応答が1秒を超えるものは不具合として修正対象にする

## 達成しうるUX

待たされずに操作を続けられ、呼び出し側のサービスもタイムアウトや再試行の連鎖を起こさない

## 品質達成要件

全てのWeb/APIで応答時間のp95が1000ms以下。Augurの既定guardrail api_latencyで計測し、超過は失敗とする

## 追加達成要件

1秒以内に結果を返せない処理は受付を即時に返し、進捗と完了を通知する。応答時間を継続して記録する
