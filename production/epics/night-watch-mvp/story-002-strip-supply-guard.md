# Story 002: 一期系统瘦身、自动定时产料与全局防卡死兜底

> **Epic**: `night-watch-mvp`
> **Status**: Complete
> **Layer**: Core
> **Type**: Logic
> **Estimate**: M
> **Build step**: core
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-12-15

## Context

**GDD**: `design/game-brief.md`（详见 `design/concepts/core-mechanics-strategy.md` 要素 1 与 3.3 节）
**Requirement**: `Brief MVP feature 1 & 3`

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: not set (/setup-engine picks one; web for a new project) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**:
- N/A (minimal — no control manifest)

---

## Acceptance Criteria

*From `design/game-brief.md` (Goal & fail state + Features 1 & 3):*

- [ ] **彻底剥离二期系统**：移除/禁用首页钻石商店入口、局内 7 秒泡泡商店、4 个模拟广告口（急救空投/体力+3/最后一口气续命/双倍工资）、局外工坊升级与产线开关、血滴掉落与合成、前 10 关体力限制，以及 `game.js` 中遗留未触发的金币棋子死代码（`dropCoin / harvestCoin`）。
- [ ] **低关自动定时产料（要素 1-1）**：产料台按 `CONFIG.supply.autoInterval` 自动充能并在最近空位吐出 1 阶工具（按本关开放的工具系与 `CONFIG.supply.burstWeight` 分配）；棋盘满时充能暂停，腾出空位后自动继续；**不消耗体力**。
- [ ] **全局防卡死兜底红线 1（出牌防卡死）**：当 `CONFIG.guard.deadlockEnabled` 为真、棋盘剩余空位 ≤ `CONFIG.guard.deadlockFreeThreshold` 且场上不存在任何可合成对子时，下一次产料强制生成可与场上某工具合成的同款 1 阶工具（并抛出回调供 Story 006 记为 `guard_trigger`）。
- [ ] **全局防卡死兜底红线 2 & 3**：蚊巢永远支持直接手拍扣血（无工具阶级门槛）；本关配额刷满且场上蚊子清零时，若棋盘无蚊巢立刻结算胜利，若仍有蚊巢则进入“残局收口态”并允许稳定拍完结算，绝不假死。
- [ ] **渐进开列基础支持**：棋盘与刷怪轨道支持按关卡 `activeCols` 配置只启用部分列（如关 1 仅 `[1,2,3]`，关 2–5 为 `[0,1,2,3,4]`），未开放列不刷蚊、不落料、不可放置工具。

---

## Implementation Notes

- 保留原 `merge-qpr/` 目录不动，所有修改仅在 `prototypes/merge-qpr/` 下进行（`baseline/merge-qpr` 标签随时可回退）。
- 首页选关直接展示第 1–5 关卡片（支持测试期自由选关或按顺序解锁，可在 `config.js` 留一个 `debug.unlockAllLevels` 开关方便策划直接测任意一关）。

---

## Out of Scope

- Story 003：工具自动攻击、合成脉冲与 PvZ 双轨寿命重构。
- Story 004：极简矢量剪影与 UI 重绘。

---

## Files

- `prototypes/merge-qpr/game.js`
- `[test root unset: no engine set]`

---

## QA Test Cases

*N/A — no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: Test waived at `qa.level: minimal` (advisory).

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/night-watch-mvp/story-001-config-tune-panel.md`
- Unlocks: `production/epics/night-watch-mvp/story-003-auto-combat-merge.md`, `production/epics/night-watch-mvp/story-004-minimal-visuals-hud.md`, `production/epics/night-watch-mvp/story-005-wave-flow-feel.md`
