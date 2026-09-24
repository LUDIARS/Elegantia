---
title: "BTの状態と判断理由"
type: feature
service: elegantia
domain: quality-catalog
status: planned
tags: [quality, S]
x-elegantia:
  id: S03
  category: S
  revision: 1
---

# S03 BTの状態と判断理由

[共通の評価条件と採用範囲](../../assessment-policy.md)に従い、作品に合う改善目標として選ぶ。

## ポイント

BTの状態と判断理由

## 実装内容

BT（Behavior Tree）を使う場合、分岐条件、優先順位、Success・Failure・Runningと選択理由を追跡できるようにする。

## 達成しうるUX

部隊や住人の行動を観察して意図を理解できる。

## 品質達成要件

条件競合・対象消失・到達不能で実行ノードと状態を記録する。永久Runningや意味のない毎フレーム切替0件。BT非採用を品質不良にしない。

## 追加達成要件

制作者の追跡記録と利用者向けの短い理由表示が対応する。
