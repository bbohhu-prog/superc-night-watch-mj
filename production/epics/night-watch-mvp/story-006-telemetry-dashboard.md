# Story 006: 全链路本地数据打点与测试指标导出面板

> **Epic**: `night-watch-mvp`
> **Status**: Complete
> **Layer**: Feature
> **Type**: Integration
> **Estimate**: S
> **Build step**: core
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-12-15

## Context

**GDD**: `design/game-brief.md`（详见 `design/concepts/config-and-telemetry-spec.md` 第二部分）
**Requirement**: `Brief MVP feature 7`

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: not set (/setup-engine picks one; web for a new project) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**:
- N/A (minimal — no control manifest)

---

## Acceptance Criteria

*From `design/game-brief.md` & `design/concepts/config-and-telemetry-spec.md`:*

- [ ] 新建 `prototypes/merge-qpr/telemetry.js` 并在 `index.html` 引入，提供统一埋点接口 `window.Telemetry.track(event, props)`，每条事件自动注入公共字段：`session_id`、`run_id`、`ts_ms`、`level_id`、`elapsed_sec`、`config_hash`（与 Story 001 调参配置指纹一致）。
- [ ] 在 `game.js` 关键路径完整接入 **14 个核心事件**：
  - 漏斗：`app_open`、`level_start`、`level_win`、`level_fail`、`level_abort`（含页面 `beforeunload`/重玩/回首页退出归因）；
  - 引导：`guide_step`（`show` / `done` + `cost_sec`）；
  - 核心操作：`tool_merge`（含 `is_first_merge`）、`tool_move`、`nest_event`（`spawn/slap/clear`）、`tool_overload`；
  - 风险监控：`line_bite`、`residual_nest_wait`、`guard_trigger`；
  - 心跳采样：`board_sample`（局内每 10 秒采样空位率、蚊数、巢数与工具阶级分布）。
- [ ] 事件明细本地落入 `localStorage`（如 `mw_telemetry_v1`，设上限滚动防撑爆），并在调参面板旁提供「📊 数据看板」Tab，实时汇总 6 大测试指标：① 关 1–5 通过率与平均重开次数；② 有效行动步数（`effective_actions`）；③ 首次二合耗时与单局平均时长；④ 中段平均空位率；⑤ 失败进度分布（`progress_pct`）；⑥ 残局拍巢等待时长与兜底触发次数。
- [ ] 支持一键导出完整明细为 **JSON** 与 **CSV**（方便用 Excel/Python 做 A/B 参数版本对比）以及「清空测试数据」按钮。

---

## Implementation Notes

- 埋点采集必须完全异步非阻塞（`try/catch` 兜底），任何存储异常不得影响游戏帧率或主流程。
- 接口结构预留清晰适配层，二期接抖音小游戏 `tt.reportAnalytics` 时只需在 `telemetry.js` 增加一行转发即可。

---

## Out of Scope

- 二期真实后端上报与抖音 SDK 接入（一期纯本地测试采集 + 导出）。

---

## Files

- `prototypes/merge-qpr/telemetry.js`
- `prototypes/merge-qpr/tune.js`
- `prototypes/merge-qpr/game.js`
- `prototypes/merge-qpr/index.html`
- `[test root unset: no engine set]`

---

## QA Test Cases

*N/A — no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Integration
**Required evidence**: Test waived at `qa.level: minimal` (advisory); 试玩一局后验证看板 6 项指标实时刷新且能成功导出 JSON/CSV。

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/night-watch-mvp/story-001-config-tune-panel.md`, `production/epics/night-watch-mvp/story-003-auto-combat-merge.md`, `production/epics/night-watch-mvp/story-005-wave-flow-feel.md`
- Unlocks: None
