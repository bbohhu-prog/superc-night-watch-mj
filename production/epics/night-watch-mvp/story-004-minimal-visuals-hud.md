# Story 004: 极简矢量剪影、5 轨道暗线与常驻导航 UI

> **Epic**: `night-watch-mvp`
> **Status**: Complete
> **Layer**: Presentation
> **Type**: UI
> **Estimate**: M
> **Build step**: core
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-12-15

## Context

**GDD**: `design/game-brief.md`（详见 `design/concepts/ux-interaction-visuals.md` 第 1–4 节）
**Requirement**: `Brief MVP feature 4`

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: not set (/setup-engine picks one; web for a new project) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**:
- N/A (minimal — no control manifest)

---

## Acceptance Criteria

*From `design/game-brief.md` (Look & Features 4) & `design/concepts/ux-interaction-visuals.md`:*

- [ ] **极简顶栏与常驻直达导航**：顶栏左上显示 `❤️ 生命`，居中显示大白话 `还剩 X 只蚊子`，右上角常驻 `🏠 首页`、`↻ 重玩`、`🔊 音效` 一键按钮（不再藏进暂停弹窗）；彻底移除钻石、金币、体力条（前 10 关隐藏）与广告胶囊。
- [ ] **4 类核心物件极简扁平矢量剪影（去多余线框与蚂蚁小字）**：
  - 产料台：暖灰/木色方形工具箱 + 自动充能环（绝无攻击暗示）；
  - 电蚊拍：明黄/琥珀金网拍轮廓 + 中心闪电标 + 右上角大号粗体数字 `1~4`（随阶数递增闪电数/外圈光晕）；
  - 蚊香：清透薄荷绿螺旋盘香 + 升腾青烟 + 右上角大号数字 `1~4`；
  - 蚊巢：警示暗红斑点蜂窝团 + 粗血条 + 手掌拍击脉冲图标（彻底删除“手拍/已成熟”小字）。
- [ ] **5 条柔和暗线轨道严格对齐**：上半屏卧室背景叠加 5 条竖向半透明光带轨道与下方 5 列棋盘垂直对齐；未开放列（如关 1 的第 0、4 列）覆暗灰锁定阴影。
- [ ] **清晰的攻击指向与拖拽实时预览**：
  - 电拍自动攻击拉出明黄折线电弧直连目标蚊，蚊香飘出青烟缠绕减速目标（被减速蚊泛青并带小晕圈）；
  - 按住拖拽工具经过某列时，该列轨道柔和亮起且射程内蚊子亮锁定外圈；经过可二合目标格时，目标格放大并亮绿/金呼吸边框提示“松手合体”。

---

## Implementation Notes

- 确保所有文字与数字在竖屏 375×667 手机宽度下清晰可读（核心数字 ≥ 14px 粗体），避免任何文本重叠或出屏。

---

## Out of Scope

- Story 005：前 5 关波浪关卡配置、幼儿园轻引导、残局横幅与视听打击感细节。
- Story 006：内置指标看板 UI。

---

## Files

- `prototypes/merge-qpr/game.js`
- `prototypes/merge-qpr/style.css`
- `[test root unset: no engine set]`

---

## QA Test Cases

*N/A — no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: UI
**Required evidence**: 留存关键界面截图至 `production/qa/evidence/`（首页选关、关 1 三列开局、拖拽轨道高亮预览、关 3 蚊巢矢量剪影）。

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/night-watch-mvp/story-002-strip-supply-guard.md`, `production/epics/night-watch-mvp/story-003-auto-combat-merge.md`
- Unlocks: `production/epics/night-watch-mvp/story-005-wave-flow-feel.md`
