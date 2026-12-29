# Epic: Night Watch MVP（一期 1–5 关可玩切片）

> **Slug**: `night-watch-mvp`
> **Tier**: `minimal` (traced to `design/game-brief.md`)
> **Status**: Complete (一期 1–5 关可玩切片已交付，待真人试玩调参)
> **Goal**: 在夏夜卧室的竖屏床头工作台上，完成「下合成摆位 + 上自动放招 + PvZ 双轨寿命 + 极简矢量剪影与 5 条轨道暗线 + 前 5 关波浪心流 + 可调参面板 + 全链路本地打点」的一期可玩切片，3 秒看懂、30 秒爽到、操作不累手、随时可调参验证。

## Scope
- **基线已建成（跳过不拆卡）**：`baseline/merge-qpr` Canvas 2D 引擎、卧室背景与蚊子贴图、Web Audio 音效底座、基础棋盘拖拽与刷怪框架。
- **本期核心交付（6 张 P0 开发卡）**：
  1. `config.js` 外部参数配置与实时调参面板（最先落地，后续所有故事直接读 `window.CONFIG`）；
  2. 一期系统瘦身 + 低关自动产料 + 全局防卡死 3 条兜底红线；
  3. 「下合成 + 上自动放招 + PvZ 双轨寿命」核心战斗与合成脉冲重构；
  4. 极简矢量剪影 + 5 条轨道暗线 + 攻击/拖拽指向 + 大白话顶栏与常驻导航；
  5. 前 5 关波浪心流编排 + 幼儿园轻引导 + 残局拍巢提示 + 视听打击感与幽默发糖；
  6. 全链路本地数据打点（14 事件 + 10 秒心跳 + `config_hash`）与内置指标导出面板。
- **延后（不入本期）**：`5-EX 30 秒狂拍彩蛋关`、关 6–100+ 要素、二期纯 IAA 广告与多场景皮肤。

## Stories

| # | Story | Type | Status | ADR |
|---|-------|------|--------|-----|
| 001 | 参数配置外置化（config.js）与实时调参面板 | Config/Data | Complete | N/A (minimal) |
| 002 | 一期系统瘦身、自动定时产料与全局防卡死兜底 | Logic | Complete | N/A (minimal) |
| 003 | 下合成 + 上自动放招与 PvZ 双轨寿命核心战斗 | Logic | Complete | N/A (minimal) |
| 004 | 极简矢量剪影、5 轨道暗线与常驻导航 UI | UI | Complete | N/A (minimal) |
| 005 | 前 5 关波浪心流、幼儿园引导与视听打击感 | Visual/Feel | Complete | N/A (minimal) |
| 006 | 全链路本地数据打点与测试指标导出面板 | Integration | Complete | N/A (minimal) |
