(() => {
  'use strict';

  const STORAGE_KEY = 'mw_tune_v6';

  const DEFAULT_CONFIG = {
    // 1. 棋盘、产料与全局防卡死（要素 1 + 底层红线）
    board: {
      cols: 5,
      rows: 4,
    },
    supply: {
      mode: 'auto_only', // 'auto_only' | 'auto_and_manual' | 'manual_only'
      autoInterval: 4.8, // 生产台速度降半（约 4.8 秒产 1 个）
      burstWeight: 0.72,
      tier2DirectChance: 0,
      staminaMax: 12,
      staminaRegen: 0.5,
      costControl: 1,
      costBurst: 2,
      costProtect: 1,
      waveFluctuationEnabled: false, // 要素 1-3
      richSpeedMul: 1.4,
      leanSpeedMul: 0.6,
    },
    guard: {
      deadlockEnabled: true,
      deadlockFreeThreshold: 2,
      emptyBoardBoost: true, // 场上0件攻击工具时触发紧急补货，防止弹药断档饿死
      emptyBoardInterval: 1.1,
    },

    // 2. 二合升阶与占位（要素 2）
    merge: {
      maxTier: 4, // 3 | 4
      twoCellFromTier: 99, // 99=全占1格 | 3=3阶起占2格 | 2=2阶起占2格
      pulseEnabled: true,
      pulseRangeMode: 'three_lanes', // 'same_lane' | 'three_lanes' | 'full_screen'
      pulseDmg: [0, 8, 14, 24],
      pulseSlowSec: [0, 1.5, 2.5, 3.5],
      t4OverloadSec: 12,
      t4FinisherDmg: 60,
    },

    // 3. 工具分工、手动发射与阶梯耐久公式（要素 3）
    tool: {
      fireMode: 'manual_tap', // 'manual_tap' 点按武器才发射 | 'auto' 自动开火
      manualTapCd: 0.25, // 手动点按防连跳短冷却(秒)
      missConsumesUse: false, // 点按时若射程内无蚊子是否仍扣次数（默认不白扣）
      lifeMode: 'finite', // 'finite' | 'pvz_dual' | 'permanent'
      finiteUses: 3, // 兼容旧字段（现由 durability 公式驱动）
      durability: {
        baseUses: 3, // 1 阶基础攻击次数（默认 1~4 阶 = 3 / 6 / 10 / 15 次）
        tierGrowth: 1.6, // 升阶指数成长率：baseUses * tierGrowth^(T-1) + tierFlatAdd*(T-1)
        tierFlatAdd: 1, // 每升 1 阶固定加成次数
        controlUsesMul: 1.0, // 蚊香次数倍率（相对电拍）
        mergeRefreshMode: 'full_refresh', // 'full_refresh' 合体直接回满新阶次数 | 'inherit_bonus' 按剩余比例折算+奖励
        inheritBonusAdd: 2,
        t4ExitFinisher: true, // 4 阶耗尽最后 1 次攻击时触发清屏终结技
      },
      targetRule: 'nearest_line', // 'nearest_line' | 'lowest_hp' | 'highest_hp'
      burst: {
        cd: [1.6, 1.45, 1.25, 0.9],
        dmg: [10, 16, 22, 28],
        t2Chain: 3,
        t3SplashRatio: 0.45,
      },
      control: {
        cd: [2.0, 1.8, 1.5, 1.2],
        slowMul: [0.45, 0.35, 0.30, 0.22],
        slowSec: [3.5, 4.5, 5.0, 6.0],
        vulnMul: 1.35,
        lureEnabled: true,
      },
      protect: {
        enabled: false, // 要素 3-3 花露水（关 10 起，可沙盒提前开）
        mode: 'shield_charges', // 'shield_charges' | 'heal_life' | 'both'
        shieldBlocks: [1, 3, 6, 10],
        healAmount: [1, 3, 6, 10],
        weight: 0.2,
      },
    },

    // 4. 列位调度与协同（要素 4）
    synergy: {
      dragSwapAllowed: true,
      moveResetCdRatio: 0, // 0=落地即继承 | 0.5=重置50%冷却 | 1=重置全冷却
      smokeZapEnabled: true, // 要素 4-2 熏电联动
      neighborHasteEnabled: false, // 要素 4-3 邻格共鸣
      neighborHasteMinTier: 3,
      neighborHasteCdCut: 0.2,
    },

    // 5 & 6. 蚊子基础梯度与特殊行为（要素 5 & 6）
    mos: {
      speedScale: 0.62,
      spawnRateMul: 1.0, // 全局刷蚊频率倍率（越大刷蚊越快）
      normal: { hp: 10, speed: 48, biteDmg: 1 },
      fast: { hp: 8, speed: 64, biteDmg: 1 },
      tank: { hp: 36, speed: 30, biteDmg: 2 },
      zigzag: { enabled: false, hp: 14, speed: 54, biteDmg: 1, hopIntervalSec: 2.8 }, // 6-1
      split: { enabled: false, hp: 16, speed: 44, biteDmg: 1, splitCountdownSec: 6.5, childCount: 2 }, // 6-2
      toxic: { enabled: false, hp: 18, speed: 40, biteDmg: 2, stunToolSec: 2.0 }, // 6-3
    },

    // 7. 波次狂潮、蚊后与狂拍奖励关（要素 7）
    wave: {
      surgeDurationSec: 10,
      surgeSpawnSpeedMul: 1.8,
    },
    boss: {
      hp: 160,
      speed: 18,
      biteDmg: 3,
      summonWaves: 3,
      addsPerWave: 2,
      vulnWindowSec: 1.7,
    },
    bonusStage: {
      durationSec: 30,
      spawnInterval: 0.45,
      tapRadius: 34,
    },

    // 8. 统一封印障碍（要素 8 + OPEN-1）
    seal: {
      unlockRule: 'kill_count', // 'kill_count' | 'adjacent_merge'
      dustThreshold: 5,
      webThreshold: 12,
      iceThreshold: 20,
      rewardToolTier: 1,
      sandboxCount: 0, // 沙盒测试时在关卡开局随机放置封印格数
    },

    // 9. 蚊巢入侵（要素 9）
    nest: {
      hp: 15,
      handDmg: 5,
      breedTime: 12,
      breedLimit: 0, // 关 3 默认 0，关 14+ 设 1
      biteOnFullDmg: 1,
      dragSmashEnabled: true,
      dragSmashDmgByTier: [14, 22, 35, 99],
      hardHp: 35, // 9-3
      spawnerIntervalSec: 6.0, // 9-3
    },

    // 10. 环境与地形变化（要素 10）
    env: {
      windMode: 'none', // 'none' | 'left' | 'right' | 'alternate'
      windIntervalSec: 12,
      windShiftCols: 1,
      weather: 'clear', // 'clear' | 'humid_storm' | 'sultry'
      humidSmokeMul: 0.7,
      humidZapBonusChain: 1,
    },

    // 11. 视听与打击感
    feel: {
      hitstopMs: 40,
      buzzNearRatio: 0.7,
      shakeScale: 1.0,
    },

    // 12. 前 5 关波浪心流配置表（跑道 1 -> 3 -> 5 渐进解锁 + 严控前3关慢移速与蚊种≤2）
    levels: [
      {
        id: 1,
        name: '第 1 夜 · 单道初试',
        subtitle: '1 条跑道 · 点按电拍灭蚊 & 合体升阶',
        activeCols: [2],
        families: ['burst'],
        quota: 14,
        life: 10,
        speedMul: 0.45,
        spawnInterval: [1.8, 1.25],
        surgeAt: 0,
        nestChance: 0,
        fastChance: 0,
        tankChance: 0,
        missingCells: [],
        startTools: [
          { family: 'burst', tier: 1, col: 2, row: 0 },
          { family: 'burst', tier: 1, col: 2, row: 1 },
        ],
      },
      {
        id: 2,
        name: '第 2 夜 · 三道熏香',
        subtitle: '开启 3 条跑道 · 新道具蚊香减速增伤',
        activeCols: [1, 2, 3],
        families: ['burst', 'control'],
        quota: 18,
        life: 10,
        speedMul: 0.52,
        spawnInterval: [1.8, 1.2],
        surgeAt: 0,
        nestChance: 0,
        fastChance: 0.35,
        tankChance: 0,
        missingCells: [],
        startTools: [
          { family: 'burst', tier: 1, col: 1, row: 1 },
          { family: 'control', tier: 1, col: 2, row: 1 },
          { family: 'burst', tier: 1, col: 3, row: 1 },
        ],
      },
      {
        id: 3,
        name: '第 3 夜 · 五道清巢',
        subtitle: '5 条跑道全开 · 新玩法手拍蚊巢',
        activeCols: [0, 1, 2, 3, 4],
        families: ['burst', 'control'],
        quota: 22,
        life: 10,
        speedMul: 0.58,
        spawnInterval: [1.75, 1.15],
        surgeAt: 0,
        nestChance: 0.35,
        fastChance: 0,
        tankChance: 0,
        missingCells: [],
        startTools: [
          { family: 'burst', tier: 1, col: 0, row: 1 },
          { family: 'burst', tier: 1, col: 2, row: 0 },
          { family: 'control', tier: 1, col: 2, row: 2 },
          { family: 'burst', tier: 1, col: 4, row: 1 },
        ],
      },
      {
        id: 4,
        name: '第 4 夜 · 畅快合体',
        subtitle: '5 跑道缓冲 · 合出 3 阶赤焰双电拍',
        activeCols: [0, 1, 2, 3, 4],
        families: ['burst', 'control'],
        quota: 26,
        life: 12,
        speedMul: 0.70,
        spawnInterval: [1.65, 1.1],
        surgeAt: 0,
        nestChance: 0.2,
        fastChance: 0.35,
        tankChance: 0,
        missingCells: [],
        startTools: [
          { family: 'burst', tier: 2, col: 2, row: 1 },
          { family: 'burst', tier: 1, col: 1, row: 2 },
          { family: 'burst', tier: 1, col: 3, row: 2 },
          { family: 'control', tier: 1, col: 2, row: 2 },
        ],
      },
      {
        id: 5,
        name: '第 5 夜 · 蚊群狂潮',
        subtitle: '新强敌厚皮大蚊 + 70% 狂潮波峰大考',
        activeCols: [0, 1, 2, 3, 4],
        families: ['burst', 'control'],
        quota: 32,
        life: 12,
        speedMul: 0.85,
        spawnInterval: [1.55, 1.0],
        surgeAt: 0.7,
        nestChance: 0.28,
        fastChance: 0.35,
        tankChance: 0.25,
        missingCells: [],
        startTools: [
          { family: 'burst', tier: 2, col: 1, row: 1 },
          { family: 'control', tier: 2, col: 2, row: 1 },
          { family: 'burst', tier: 1, col: 3, row: 1 },
          { family: 'burst', tier: 1, col: 4, row: 2 },
        ],
      },
    ],

    // 13. 调试与新手引导开关
    debug: {
      unlockAllLevels: true,
      showLaneGuides: true,
      tutorialsEnabled: true,
    },
  };

  // 预设策略组合（一键切换做 A/B 体感测试）
  const PRESETS = {
    default_mvp: {
      label: '默认定稿（手动点按开火 + 4.8s 产速 + 1/3/5 跑道渐进）',
      patch: {},
    },
    auto_fire_mode: {
      label: '对比测试：自动索敌开火流（武器摆好自动打 + 2.6s 产速）',
      patch: {
        tool: { fireMode: 'auto' },
        supply: { autoInterval: 2.6 },
      },
    },
    fast_juicy: {
      label: '快节奏高爽感（1.5s 产速 + 高成长耐久 + 全屏脉冲）',
      patch: {
        supply: { autoInterval: 1.5 },
        tool: { durability: { baseUses: 5, tierGrowth: 1.75, tierFlatAdd: 1 } },
        merge: { pulseRangeMode: 'full_screen', pulseDmg: [0, 12, 20, 32] },
      },
    },
    tight_tactical: {
      label: '紧凑精算流（低阶仅 3 次 + 折算继承耐久 + 3 阶占 2 格）',
      patch: {
        supply: { autoInterval: 2.0 },
        tool: { durability: { baseUses: 3, tierGrowth: 1.7, tierFlatAdd: 1, mergeRefreshMode: 'inherit_bonus' } },
        merge: { twoCellFromTier: 3 },
      },
    },
    pvz_permanent: {
      label: '对比测试：PvZ 常驻不坏流（1-3 阶常驻 + 4 阶过载）',
      patch: {
        tool: { lifeMode: 'pvz_dual' },
        supply: { autoInterval: 3.0 },
      },
    },
    sandbox_advanced: {
      label: '进阶要素沙盒（体力催产 + 封印格 + 花露水 + 雷雨夜）',
      patch: {
        supply: { mode: 'auto_and_manual', waveFluctuationEnabled: true },
        tool: { protect: { enabled: true } },
        synergy: { neighborHasteEnabled: true },
        mos: { zigzag: { enabled: true }, split: { enabled: true } },
        seal: { sandboxCount: 2 },
        env: { weather: 'humid_storm', windMode: 'alternate' },
      },
    },
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function deepMerge(target, source) {
    if (!source || typeof source !== 'object') return target;
    for (const k of Object.keys(source)) {
      const sv = source[k];
      if (Array.isArray(sv)) {
        target[k] = deepClone(sv);
      } else if (sv && typeof sv === 'object' && target[k] && typeof target[k] === 'object' && !Array.isArray(target[k])) {
        deepMerge(target[k], sv);
      } else if (sv !== undefined) {
        target[k] = sv;
      }
    }
    return target;
  }

  function getByPath(obj, path) {
    const parts = path.split('.');
    let cur = obj;
    for (const p of parts) {
      if (cur == null) return undefined;
      cur = cur[p];
    }
    return cur;
  }

  function setByPath(obj, path, value) {
    const parts = path.split('.');
    let cur = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      const p = parts[i];
      if (cur[p] == null || typeof cur[p] !== 'object') cur[p] = {};
      cur = cur[p];
    }
    cur[parts[parts.length - 1]] = value;
  }

  function fnv1aHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  function loadStored() {
    const cfg = deepClone(DEFAULT_CONFIG);
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') deepMerge(cfg, parsed);
      }
    } catch (_) {
      /* ignore */
    }
    return cfg;
  }

  const listeners = new Set();
  const state = loadStored();

  function notify(path, value) {
    for (const fn of listeners) {
      try {
        fn(path, value, state);
      } catch (_) {
        /* ignore */
      }
    }
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      /* ignore */
    }
  }

  window.CONFIG = state;
  window.CONFIG_API = {
    defaults: DEFAULT_CONFIG,
    presets: PRESETS,
    get(path) {
      return getByPath(state, path);
    },
    set(path, value) {
      setByPath(state, path, value);
      persist();
      notify(path, value);
    },
    applyPreset(presetId) {
      const p = PRESETS[presetId];
      if (!p) return false;
      const next = deepClone(DEFAULT_CONFIG);
      deepMerge(next, p.patch);
      for (const k of Object.keys(state)) delete state[k];
      Object.assign(state, next);
      persist();
      notify('*', presetId);
      return true;
    },
    reset() {
      const next = deepClone(DEFAULT_CONFIG);
      for (const k of Object.keys(state)) delete state[k];
      Object.assign(state, next);
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (_) {
        /* ignore */
      }
      notify('*', 'reset');
    },
    exportJSON() {
      return JSON.stringify(state, null, 2);
    },
    importJSON(jsonStr) {
      const parsed = JSON.parse(jsonStr);
      const next = deepClone(DEFAULT_CONFIG);
      deepMerge(next, parsed);
      for (const k of Object.keys(state)) delete state[k];
      Object.assign(state, next);
      persist();
      notify('*', 'import');
    },
    hash() {
      return fnv1aHash(JSON.stringify(state));
    },
    calcMaxUses(family, tier) {
      const d = (state.tool && state.tool.durability) || DEFAULT_CONFIG.tool.durability;
      const base = Number(d.baseUses) || 4;
      const growth = Number(d.tierGrowth) || 1.6;
      const flat = Number(d.tierFlatAdd) || 0;
      const t = Math.max(1, Number(tier) || 1);
      const raw = base * Math.pow(growth, t - 1) + flat * (t - 1);
      const famMul = family === 'control' ? (Number(d.controlUsesMul) || 1) : 1;
      return Math.max(1, Math.round(raw * famMul));
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
})();
