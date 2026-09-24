---
title: "BPM・拍子・スイングの変化"
type: feature
service: elegantia
domain: quality-catalog
status: planned
tags: [quality, T]
x-elegantia:
  id: T05
  category: T
  revision: 1
---

# T05 BPM・拍子・スイングの変化

[共通の評価条件と採用範囲](../../assessment-policy.md)に従い、作品に合う改善目標として選ぶ。

## ポイント

BPM・拍子・スイングの変化

## 実装内容

テンポマップ、拍子、休符、スイング、連符を音楽上の位置へ対応させる。

## 達成しうるUX

速さやノリが変わってもリズムの流れを追える。

## 品質達成要件

変化点の前後、長い休符、連符境界を波形と時刻表で照合する。累積丸めで拍がずれず、予約イベントを重複・欠落させない。

## 追加達成要件

機械的な等間隔だけでない揺らぎを表現できる。
