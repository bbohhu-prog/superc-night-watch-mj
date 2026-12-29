# Story 005: 前 5 关波浪心流、幼儿园引导与视听打击感

> **Epic**: `night-watch-mvp`
> **Status**: Complete
> **Layer**: Presentation
> **Type**: Visual/Feel
> **Estimate**: M
> **Build step**: core
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-12-15

## Context

**GDD**: `design/game-brief.md`（详见 `design/concepts/player-psychology-pacing.md` 第 4–5 节与 `design/concepts/ux-interaction-visuals.md` 第 5–6 节）
**Requirement**: `Brief MVP feature 5`

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: not set (/setup-engine picks one; web for a new project) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**:
- N/A (minimal — no control manifest)

---

## Acceptance Criteria

*From `design/game-brief.md` (First minute + Challenge + OPEN-3/4/6 + Features 5):*

- [ ] **前 5 关波浪心流编排（全部数据由 `CONFIG.levels` 驱动）**：
  - 关 1（极轻松）：只开中间 3 列 `[1,2,3]`，仅电蚊拍 + 常规家蚊（约 45 秒通关）；
  - 关 2（小步提升）：开满 5 列，引入疾速花蚊 + 蚊香减速；
  - 关 3（首个小挑战）：引入基础手拍蚊巢（`breedLimit: 0`，只占格不繁衍，打通上下联动）；
  - 关 4（情绪缓冲）：微增蚊量不堆复杂新机制，让玩家畅快合出 3 阶大塔割草；
  - 关 5（首个波峰）：引入厚皮大蚊 + 70% 进度蚊群小狂潮，综合检验 5 列调位、熏电配合与手拍清巢。
- [ ] **幼儿园式轻引导（≤ 6 字，不弹窗堆字，完成即消失）**：关 1 开局 2 秒半透明手指提示「拖到一起合体」；关 2 首只花蚊提示「拖蚊香去减速」；关 3 首个蚊巢大号箭头提示「点按拍碎蚊巢」。
- [ ] **残局强制高亮提示**：当蚊子配额清空但棋盘仍有蚊巢时，顶栏立刻切为红橙高亮横幅 **`拍碎最后 X 个巢过关！`**，且残余蚊巢出现跳动向下箭头与红圈脉冲。
- [ ] **视听打击感强化**：蚊子飞近防线最后 `1 - CONFIG.feel.buzzNearRatio` 距离时渐强逼真“嗡嗡嗡”声；电拍击杀发“啪滋”电火花声 + `CONFIG.feel.hitstopMs`（默认 40ms）定帧 + 闪白消散；手拍蚊巢发厚实“啪！”声 + 压扁回弹；二合发上升音阶“叮咚！” + Q 弹放大回弹。
- [ ] **胜利发糖与失败归因**：过关清屏爆彩带，弹出轻松幽默夸奖卡片（如“蚊子连夜搬家！”“今晚终于能睡个好觉！”）并预告下一关新元素，配大号 `进入下一关` 按钮；失败弹窗清晰说明漏怪原因并提供一键 `再来一局`。

---

## Implementation Notes

- 声音合成保持纯 Web Audio API 程序化生成（零外链音频，离线即响），并在顶栏 `🔊` 按钮关闭时彻底静音所有嗡嗡声与音效。

---

## Out of Scope

- Story 006：全链路本地数据打点与指标看板导出。
- P1 彩蛋关 `5-EX 30 秒狂拍金币蚊子`（留待一期切片评审后追加）。

---

## Files

- `prototypes/merge-qpr/game.js`
- `prototypes/merge-qpr/config.js`
- `[test root unset: no engine set]`

---

## QA Test Cases

*N/A — no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Visual/Feel
**Required evidence**: 留存关 1 引导、关 3 残局拍巢提示、关 5 狂潮与胜利发糖结算截图至 `production/qa/evidence/`，并附试玩记录 `production/qa/evidence/wave-flow-feel-evidence.md`。

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/night-watch-mvp/story-002-strip-supply-guard.md`, `production/epics/night-watch-mvp/story-003-auto-combat-merge.md`, `production/epics/night-watch-mvp/story-004-minimal-visuals-hud.md`
- Unlocks: `production/epics/night-watch-mvp/story-006-telemetry-dashboard.md`
