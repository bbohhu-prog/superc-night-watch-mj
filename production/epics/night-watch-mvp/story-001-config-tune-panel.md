# Story 001: 参数配置外置化（config.js）与实时调参面板

> **Epic**: `night-watch-mvp`
> **Status**: Complete
> **Layer**: Foundation
> **Type**: Config/Data
> **Estimate**: S
> **Build step**: core
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-12-15

## Context

**GDD**: `design/game-brief.md`（详细参数字典见 `design/concepts/config-and-telemetry-spec.md`）
**Requirement**: `Brief MVP feature 6`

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

- [x] 新建 `prototypes/merge-qpr/config.js`，将全部 6 组待验证策略参数暴露在 `window.CONFIG`（含默认值、范围与步长）：① 棋盘/产料与防卡死兜底（`board.cols/rows`, `supply.autoInterval`, `supply.burstWeight`, `guard.deadlockFreeThreshold`, `guard.deadlockEnabled`）；② 工具战力与寿命（`tool.lifeMode` 支持 `pvz_dual / permanent / finite` 切换、`tool.finiteUses`、电拍/蚊香各阶 CD/伤害/减速/易伤）；③ 合成脉冲与满阶过载（`merge.pulseEnabled`, `merge.pulseDmg`, `merge.t4OverloadSec`, `merge.t4FinisherDmg`）；④ 蚊子与蚊巢属性（`mos.speedScale`, 家蚊/花蚊/厚皮蚊血速, `nest.hp/handDmg/breedTime/breedLimit`）；⑤ 关 1–5 逐关表；⑥ 视听定帧/嗡嗡声阈值；并全量补齐 10×3 要素策略开关与 5 套预设（`PRESETS`）。
- [x] 新建 `prototypes/merge-qpr/tune.js` 并在 `index.html` 引入：提供默认折叠的角落调参入口（`⚙️ 调参`），展开后可按分组滑杆/下拉/开关实时修改参数，含「一期核心 / 百关沙盒 / 1-5关表 / 📊 看板」4 个标签页。
- [x] 支持「修改后立即生效或一键重开本关生效」「一键恢复默认值」「一键复制/导出当前配置 JSON」及自动计算 `config_hash`（供 Story 006 打点关联）。
- [x] `prototypes/merge-qpr/index.html` 在关闭调参面板时画面保持极简干净，不遮挡正常游玩区域。

---

## Implementation Notes

- 所有后续 Story（002–005）的数值读取必须统一走 `window.CONFIG`，禁止在 `game.js` 里重新写死魔法数字。
- 保留 `localStorage` 持久化当前自定义调参快照（独立 key，如 `mw_tune_v1`），刷新页面不丢失策划调好的参数，点“恢复默认”可清空。

---

## Out of Scope

- Story 002–005：具体业务逻辑、UI 重绘与 5 关波浪实现（本卡只建配置源、调参面板与读取接口）。
- Story 006：埋点采集与指标看板。

---

## Files

- `prototypes/merge-qpr/config.js` (created)
- `prototypes/merge-qpr/tune.js` (created)
- `prototypes/merge-qpr/index.html` (modified)
- `design/concepts/config-and-telemetry-spec.md` (updated)

---

## QA Test Cases

*N/A — no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Config/Data
**Required evidence**: 调参面板展开/折叠截图留存至 `production/qa/evidence/`，并验证改参数重开本关确实生效。

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: None
- Unlocks: `production/epics/night-watch-mvp/story-002-strip-supply-guard.md`, `production/epics/night-watch-mvp/story-003-auto-combat-merge.md`, `production/epics/night-watch-mvp/story-006-telemetry-dashboard.md`
