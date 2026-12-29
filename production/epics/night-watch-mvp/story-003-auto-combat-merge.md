# Story 003: 下合成 + 上自动放招与 PvZ 双轨寿命核心战斗

> **Epic**: `night-watch-mvp`
> **Status**: Complete
> **Layer**: Core
> **Type**: Logic
> **Estimate**: L
> **Build step**: core
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-12-15

## Context

**GDD**: `design/game-brief.md`（详见 `design/concepts/core-mechanics-strategy.md` 要素 2/3/4/9 与 OPEN-2 拍板结论）
**Requirement**: `Brief MVP feature 2`

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: not set (/setup-engine picks one; web for a new project) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**:
- N/A (minimal — no control manifest)

---

## Acceptance Criteria

*From `design/game-brief.md` (Controls + Hooks + OPEN-2 + Features 2):*

- [ ] **彻底取消手动单击耗工具与“打空耗工具”**：轻点普通电蚊拍或蚊香**不会消耗或发射**，仅触发轻微弹跳并高亮展示其当前守护列范围。
- [ ] **自动索敌放招（要素 3 & 4）**：棋盘上每个工具维护独立攻击冷却（读 `CONFIG.tool.burst.cd` / `CONFIG.tool.control.cd`），冷却就绪且负责轨道存在存活蚊子时自动出手：
  - 电蚊拍：T1 本列单体 → T2 跨列链击 `CONFIG.tool.burst.t2Chain` 只 → T3 整列贯穿+邻列溅射 → T4 高频贯穿+过载全屏清场；
  - 蚊香：T1 本列减速 → T2 三列减速+易伤（`CONFIG.tool.control.vulnMul`）→ T3 强效三列聚蚊减速 → T4 全场迟滞+过载风暴。
- [ ] **PvZ 双轨寿命（OPEN-2，支持 `CONFIG.tool.lifeMode` 切换）**：
  - 默认 `pvz_dual`：T1–T3 电拍与蚊香**常驻在场打不坏**（靠二合变强腾格）；T4 顶级满阶持续 `CONFIG.merge.t4OverloadSec` 秒后触发一次 `CONFIG.merge.t4FinisherDmg` 全屏清场并自动退场腾格；
  - 同时兼容 `permanent`（全常驻）与 `finite`（打满 `CONFIG.tool.finiteUses` 次消失）供策划在调参面板直接对比验证。
- [ ] **二合升阶与合成瞬间脉冲（要素 2-1 & 2-2）**：拖拽 2 个同系同阶工具重叠即合体为高 1 阶（一期全部工具统一占 1 格，无卡手顶位阻塞）；`CONFIG.merge.pulseEnabled` 开启时，每次合成瞬间立刻向前方轰出一次免费范围冲击（伤害读 `CONFIG.merge.pulseDmg`）。
- [ ] **极简双操作手势（零冲突）**：拖拽支持「同类二合 / 空位换列 / 不同工具平滑互换」；轻点棋盘蚊巢直接造成 `CONFIG.nest.handDmg` 伤害，血量归零即清巢。

---

## Implementation Notes

- 拖拽期间该工具暂停自动发射，落地到新列后立刻继承剩余冷却并接管新列防守，保证“拖去救场”即时响应。
- 攻击记录清晰来源坐标与目标坐标，供 Story 004 绘制明黄电弧与青烟连线。

---

## Out of Scope

- Story 004：剪影图标、轨道暗线与拖拽高亮预览的视觉渲染。
- Story 005：1–5 关波次曲线、引导与音效定帧。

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

- Depends on: `production/epics/night-watch-mvp/story-001-config-tune-panel.md`, `production/epics/night-watch-mvp/story-002-strip-supply-guard.md`
- Unlocks: `production/epics/night-watch-mvp/story-004-minimal-visuals-hud.md`, `production/epics/night-watch-mvp/story-005-wave-flow-feel.md`, `production/epics/night-watch-mvp/story-006-telemetry-dashboard.md`
