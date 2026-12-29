# Brought in: merge-qpr

- From: `/Users/dou/Documents/Obsidian Vault/交子孵化器/Week5-孵化项目/项目1-游戏SuperC/守夜工作台/merge-qpr` (folder), 2026-12-15
- Baseline: the tag `baseline/merge-qpr`, holding only the game's files as they came in
- The original was not changed. Its history, if it had one, stays with it.

| File | Bytes | SHA-256 |
|---|---|---|
| `assets/mosquito/armor.png` | 52688 | `53f03d3967c80187e5a2797aa890ff3773d5ee2f9fe12b6ab1f206324c255b47` |
| `assets/mosquito/bomb.png` | 55317 | `07a78d4be310dd80a566cf6f2ebf09a2e155ad36bea7fcb2f197d3028d8db29f` |
| `assets/mosquito/flower.png` | 45443 | `ed711928f4d4941ec18e2872797105e06812ef4a623d469e0803005e8bfef96d` |
| `assets/mosquito/house.png` | 43970 | `0f6f6c642f249e27ae5356b5e28eae0d66fdc90264de4f6fd0fa4ff5199cfe81` |
| `assets/mosquito/split.png` | 42071 | `15df9b8662ddd3fd978e650ac0bc2d8cecfb73a954ab3e974f9c99cc0bcf64f3` |
| `assets/room.webp` | 198326 | `9f149cd965f5376fa8521d4ac9a29ce856a61a3e31c03092508c7bb0fb5ab1c0` |
| `game.js` | 241359 | `80ac95806e922f447e8350b37e51489ece3790a16766f7bb21ce9b499bc4a99d` |
| `game.js.bak-20261204` | 187562 | `4197afdf30d100d122ff706316df717991d8ee3ef9e9fcdd78e969d1be6fb662` |
| `game.js.bak-20261204-bosscommander` | 200614 | `519555b9f0d885b38640d687319c814207ca466e84f20239aa520e3cb616bb0c` |
| `game.js.bak-20261204-bubblediamond` | 240278 | `9cb2e0834e3c975df8310ea20efd72b5d2cf1c0c19f1d9736ded605d544c4b1d` |
| `game.js.bak-20261204-bubbleshop` | 208578 | `8a82f8ce32b8aa701a858f0511fffb69030ce6319e0cf51ae482923c8f1c15e9` |
| `game.js.bak-20261204-quota` | 189578 | `114a38a8543c13ceee81e4d793a4c7c107ff42de38b5296dd9e15f99bbac97c8` |
| `game.js.bak-20261204-t4visual` | 221478 | `c08da9a073e9d08ce8e2f6ab74b4e29f57138d2fbd8020e722dce9be21098606` |
| `game.js.bak-20261204-t4web` | 205551 | `9f8aca0fe8b63b4a71944e607f38f7f073513223fdfcef2a155018810f605d10` |
| `index.html` | 457 | `cef1920e6017e5c39bf80a227c8f416d5ebfe71ba7359ea6246e17894fff1a56` |
| `style.css` | 1072 | `3ec3830343f1943a5e65e918e43488ff8f59e40cbd0674e7ae25b72290f084f8` |

## Read from the game

- **Read ranges (`prototypes/merge-qpr/`)**:
  - `index.html` (full, L1-14)
  - `game.js`: L1-320 (constants, tools, levels, upgrades, save, mosquito types), L420-535 (Web Audio SFX & haptics), L886-938 (bubble/carry helpers), L1680-1760 (biteLine/lose/laststand/finishRun), L1820-2060 (spawn/boss/stamina/produce/nests/turrets), L2530-2600 (update/checkObjective), L2600-3140 (merge/nest/harvest/attackItem/tryProduce), L3360-3520 (pointer inputs & UI rects), L3545-3805 (ad offers/bubble shop/ad rewards), L3998-4065 (win modal buttons & upgrades), L7250-7331 (main loop & `window.__mosquitoGame` debug API).
- **Not read**:
  - `game.js` remaining ranges (L321-419, L536-885, L939-1679, L1761-1819, L2061-2529, L3141-3359, L3521-3544, L3806-3997, L4066-7249 — mostly rendering/draw code and secondary modal layouts).
  - 7 historical backup files (`game.js.bak-20261204*`).
- **Evidence for `[x]` items**:
  - Canvas 2D + Web Audio + localStorage framework: `game.js:4-6, 176-222, 420-535, 7265-7291`
  - 5×4 board merge/swap, spawn quota, nest & hand-slap framework: `game.js:8-30, 1824-2003, 2616-3140`
- **Key baseline tuning values found**:
  - `COLS=5`, `ROWS=4`, `MAX_TIER=4`, `START_LIFE=12`, `STAMINA_MAX=7`, `AUTO_PRODUCE=4.2`, `MOS_SPEED_MUL=0.62`, `NEST_HP_BASE=16`, `NEST_BREED_TIME=12`, `HAND_DMG=5` (`game.js:8-28`)
  - `LEVELS` quotas: `18 / 28 / 40` + Boss `160 HP` (`game.js:67-123, 231`)
- **Counts (`game-read.sh`)**:
  - `Math.random`: 13 · `Date.now`: 0 · `performance.now`: 1 · `localStorage`: 2 · `AudioContext`: 1
- **Screenshots**:
  - `home.png` rendered cleanly (0 errors); 4 automated playtest shots (`first/start/play-10s/play-30s`) marked `not_assessed` because local images under `file://` tainted the canvas when `one-shot-driver.js:407` called `getImageData`.
