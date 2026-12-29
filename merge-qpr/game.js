(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const safeEl = document.getElementById('safe');

  const COLS = 5;
  const ROWS = 4;
  const GAP = 6;
  const MAX_TIER = 4;
  const ROUND_TIME = 90;
  const START_LIFE = 12;
  const STAMINA_MAX = 7;
  const STAMINA_REGEN = 0.6;
  const PRODUCE_COST = 1;
  const MANUAL_PRODUCE_CD = 0.34;
  const TAP_MERGE_DELAY = 0.24;
  const AUTO_PRODUCE = 4.2;
  const MAX_TURRETS = 3;
  const KILL_COIN = 1;
  const MOS_SPEED_MUL = 0.62;
  const NEST_HP_BASE = 16;
  const NEST_BREED_TIME = 12;
  const NEST_RETRY_TIME = 8;
  const NEST_BREED_LIMIT = 1;
  const HAND_DMG = 5;
  const COMBO_WINDOW = 1.8;
  const SAVE_KEY = 'mw_save_v2';
  const STAGE_RATIO = 2;

  const UI_FONT = '-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif';

  // 两系四阶：控场扩大击杀窗口，爆发负责清群；三阶自动化，四阶给全屏终结技。
  const TOOLS = [
    null,
    { id: 1, family: 'control', tier: 1, name: '蚊香', color: '#8fa88f', dmg: 0, slowT: 5.0, slowMul: 0.3, pause: 5, clear: 'web', clearCount: 1, role: '控场', atk: '本列减速' },
    { id: 2, family: 'control', tier: 2, name: '花露水', color: '#7fa39a', dmg: 0, slowT: 6.5, slowMul: 0.22, pause: 7, knock: 24, vulnT: 5.0, vulnMul: 1.4, poison: 0, role: '控场', atk: '三列减速易伤' },
    { id: 3, family: 'control', tier: 3, name: '蚊香塔', color: '#6f948c', dmg: 0, slowT: 4.5, slowMul: 0.24, pause: 9, vulnT: 3.5, vulnMul: 1.35, poison: 0.8, lure: 1, role: '自动控场', atk: '自动聚蚊减速' },
    { id: 4, family: 'burst', tier: 1, name: '电蚊拍', color: '#d4a04c', dmg: 14, chain: 1, clear: 'ice', clearCount: 1, role: '爆发', atk: '单体重拍' },
    { id: 5, family: 'burst', tier: 2, name: '高压拍', color: '#cc8a3f', dmg: 18, chain: 4, bonusSlow: 1.5, clear: 'ice', clearCount: 1, role: '爆发', atk: '跨列链击 4 只' },
    { id: 6, family: 'burst', tier: 3, name: '电击塔', color: '#bf6f47', dmg: 10, chain: 99, pierce: true, splash: 0.45, clear: 'ice', clearCount: 9, role: '自动爆发', atk: '自动贯穿 · 邻列溅射' },
    { id: 7, family: 'control', tier: 4, name: '驱蚊阵', color: '#5f9184', dmg: 0, slowT: 5.2, slowMul: 0.18, pause: 12, knock: 20, vulnT: 4.5, vulnMul: 1.5, poison: 1.1, lure: 1, role: '自动控场', atk: '自动聚蚊 · 全场迟滞' },
    { id: 8, family: 'burst', tier: 4, name: '雷暴塔', color: '#d9743f', dmg: 14, chain: 99, pierce: true, splash: 0.55, clear: 'ice', clearCount: 12, role: '自动爆发', atk: '自动贯穿 · 过载清屏' },
  ];

  const TURRET = {
    3: { dur: 12.0, interval: 1.55, label: '自动蚊香塔', kind: 'control', tip: '聚蚊减速 · 结束三列余烬' },
    6: { dur: 10.0, interval: 1.05, label: '自动电击塔', kind: 'burst', tip: '贯穿溅射 · 结束电弧收束', dmg: 10, splash: 0.45 },
    7: { dur: 14.0, interval: 1.35, label: '驱蚊阵', kind: 'control', tip: '全场聚蚊迟滞 · 结束蚊香风暴' },
    8: { dur: 12.0, interval: 0.9, label: '雷暴塔', kind: 'burst', tip: '全场雷击贯穿 · 结束过载清屏', dmg: 14, splash: 0.55 },
  };
  const BOSS_WAVES = 3;

  const COINS = {
    1: { name: '铜币', value: 2, color: '#c9a46a' },
    2: { name: '银币', value: 5, color: '#cfd6dd' },
    3: { name: '金币', value: 12, color: '#e7b84a' },
  };

  const BLOODS = {
    1: { name: '血滴', heal: 1, color: '#e0575f' },
    2: { name: '血珠', heal: 3, color: '#ec4f6c' },
    3: { name: '血包', heal: 7, color: '#ff4d6d' },
  };

  const LEVELS = [
    {
      id: 1,
      name: '第一夜',
      sub: '值班室',
      desc: '合出二阶 · 熟悉列锁定',
      time: 60,
      quota: 18,
      life: 10,
      maxMos: 6,
      spawn: [5.0, 3.8],
      breedMul: 0.7,
      starNests: 1,
      families: ['control', 'burst'],
      startItems: [[1, 0, 3], [1, 1, 3], [4, 3, 3], [4, 4, 3]],
      seals: [],
      blockers: [],
      startNests: [],
    },
    {
      id: 2,
      name: '漏水仓库',
      sub: '二号仓',
      desc: '蛛网尘封 · 快蚊成群',
      time: 80,
      quota: 28,
      life: 12,
      maxMos: 8,
      spawn: [4.2, 3.0],
      breedMul: 1,
      starNests: 2,
      families: ['control', 'burst'],
      startItems: [[1, 0, 3], [1, 1, 3], [4, 3, 3], [4, 4, 3], [4, 3, 2]],
      seals: [{ level: 4, col: 0, row: 0, dust: 6 }],
      blockers: [{ type: 'web', col: 4, row: 0, tool: 4 }, { type: 'web', col: 1, row: 1, tool: 2 }],
      startNests: [],
    },
    {
      id: 3,
      name: '巢穴核心',
      sub: '地下泵房',
      desc: '三波小蚊 · 蚊后亲征',
      time: 100,
      quota: 40,
      life: 15,
      maxMos: 10,
      spawn: [3.8, 2.6],
      breedMul: 1.15,
      starNests: 3,
      boss: true,
      families: ['control', 'burst'],
      startItems: [[1, 0, 3], [1, 1, 3], [4, 3, 3], [4, 4, 3], [4, 3, 2], [5, 4, 2]],
      seals: [{ level: 5, col: 1, row: 0, dust: 8 }],
      blockers: [{ type: 'ice', col: 0, row: 0 }, { type: 'ice', col: 4, row: 1 }, { type: 'web', col: 0, row: 2, tool: 2 }],
      startNests: [{ col: 2, row: 0, hp: 38, breedLeft: 2, kind: 'tank' }],
    },
  ];

  function waveKillEstimate(def) {
    return def.quota * 1.35;
  }

  function staminaPlan(def, upLv) {
    const max = Math.round(waveKillEstimate(def) * 1.25) + upLv * 2;
    const start = Math.round(max * 0.6);
    return { max, start, regen: (max - start) / (def.time * 0.8) };
  }

  const STAMINA_PLAN_1 = staminaPlan(LEVELS[0], 0);

  const UPGRADES = [
    { id: 'stamina', name: '体力储备', desc: '+2 体力总量', costs: [30, 60, 90], max: 3 },
    { id: 'life', name: '初始生命', desc: '+1 生命', costs: [40, 80], max: 2 },
    { id: 'speed', name: '产线速度', desc: '产速 +8%', costs: [50, 100], max: 2 },
    { id: 'auto', name: '自动产料 · 武器台', desc: '解锁自动产料', costs: [110], max: 1 },
    { id: 'board', name: '工位扩建', desc: '压缩格位 · 同屏 +1 行', costs: [220], max: 1 },
  ];

  const LINES = [
    { id: 'control', name: '控制线', color: '#8fa88f' },
    { id: 'burst', name: '爆发线', color: '#d4a04c' },
  ];

  const DIAMOND_PACKS = [
    { diamonds: 60, price: '¥6', name: '一小袋' },
    { diamonds: 300, price: '¥30', name: '补给箱' },
    { diamonds: 980, price: '¥98', name: '整夜储备' },
  ];

  const DIAMOND_EXCHANGES = [
    { id: 'skin-neon', name: '皮肤 · 霓虹夜巡', desc: '青色霓虹光效覆盖守夜台', cost: 60, kind: 'skin' },
    { id: 'ability-starter', name: '高阶能力 · 开局二阶', desc: '每夜开局送随机二阶工具', cost: 120, kind: 'ability' },
  ];

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const DEFAULT_SAVE = {
    salary: 0,
    diamonds: 0,
    unlocked: 1,
    stars: { 1: 0, 2: 0, 3: 0 },
    supply: 0,
    carry: [],
    skin: '',
    abilities: { starterT2: false },
    upgrades: { stamina: 0, life: 0, speed: 0, auto: 0, board: 0 },
    lines: { control: true, burst: true },
  };

  function loadSave() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_SAVE);
      return {
        salary: Math.max(0, Number(raw.salary) || 0),
        diamonds: Math.max(0, Number(raw.diamonds) || 0),
        unlocked: clamp(Number(raw.unlocked) || 1, 1, LEVELS.length),
        stars: {
          1: clamp(Number(raw.stars && raw.stars[1]) || 0, 0, 3),
          2: clamp(Number(raw.stars && raw.stars[2]) || 0, 0, 3),
          3: clamp(Number(raw.stars && raw.stars[3]) || 0, 0, 3),
        },
        supply: clamp(Number(raw.supply) || 0, 0, 5),
        carry: (Array.isArray(raw.carry) ? raw.carry : [])
          .filter((it) => it && (it.type === 'expand' || (it.type === 'tool' && TOOLS[it.level] && TOOLS[it.level].tier === 2)))
          .slice(0, 2),
        skin: raw.skin === 'neon' ? 'neon' : '',
        abilities: {
          starterT2: !!(raw.abilities && raw.abilities.starterT2),
        },
        upgrades: {
          stamina: clamp(Number(raw.upgrades && raw.upgrades.stamina) || 0, 0, 3),
          life: clamp(Number(raw.upgrades && raw.upgrades.life) || 0, 0, 2),
          speed: clamp(Number(raw.upgrades && raw.upgrades.speed) || 0, 0, 2),
          auto: clamp(Number(raw.upgrades && raw.upgrades.auto) || 0, 0, 1),
          board: clamp(Number(raw.upgrades && raw.upgrades.board) || 0, 0, 1),
        },
        lines: {
          control: !(raw.lines && raw.lines.control === false),
          burst: !(raw.lines && raw.lines.burst === false),
        },
      };
    } catch (err) {
      return structuredClone(DEFAULT_SAVE);
    }
  }

  function saveSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE));
    } catch (err) {
      /* ignore */
    }
  }

  const SAVE = loadSave();

  const MOS_TYPES = {
    normal: { sprite: 'house', color: '#c78a6c', dark: '#5e3a2a', bite: 1, speed: [50, 70], hp: [6, 0.11], r: [12, 14], score: 12, gold: 1 },
    fast: { sprite: 'flower', color: '#b18ad6', dark: '#4a3260', bite: 1, speed: [86, 112], hp: [4, 0.09], r: [10, 12], score: 15, gold: 1 },
    tank: { sprite: 'armor', color: '#a9976a', dark: '#4c4026', bite: 2, speed: [28, 40], hp: [14, 0.22], r: [17, 19], score: 30, gold: 3 },
    bomb: { sprite: 'bomb', color: '#ff8b7d', dark: '#5e2a2a', bite: 2, speed: [42, 56], hp: [8, 0.13], r: [12, 14], score: 24, gold: 2 },
    split: { sprite: 'split', color: '#8fd3c7', dark: '#315b5a', bite: 1, speed: [54, 72], hp: [6, 0.11], r: [12, 14], score: 22, gold: 2 },
    mini: { sprite: 'split', color: '#d9a98c', dark: '#5e3a2a', bite: 1, speed: [96, 124], hp: [2, 0.06], r: [8, 10], score: 6, gold: 1 },
    boss: { sprite: 'armor', color: '#ffb35c', dark: '#4a2420', bite: 3, speed: [16, 20], hp: [160, 0], r: [27, 30], score: 300, gold: 25, boss: true },
  };

  const BREED_CHANCE = { normal: 0.35, fast: 0.15, tank: 0.55, bomb: 0.35, split: 0.3, mini: 0.1, boss: 0 };
  const MOS_MOTION = {
    normal: { sway: 2.4, swayAmp: 1.0, wing: 30, bank: 0.1, bob: 2.0, scale: 0.88 },
    fast: { sway: 5.6, swayAmp: 1.6, wing: 42, bank: 0.22, bob: 3.4, scale: 0.82 },
    tank: { sway: 1.25, swayAmp: 0.6, wing: 22, bank: 0.06, bob: 1.2, scale: 0.95 },
    bomb: { sway: 2.8, swayAmp: 0.9, wing: 30, bank: 0.12, bob: 2.6, scale: 0.9 },
    split: { sway: 3.8, swayAmp: 1.25, wing: 34, bank: 0.15, bob: 2.8, scale: 0.9 },
    mini: { sway: 7.2, swayAmp: 1.8, wing: 48, bank: 0.26, bob: 4.2, scale: 0.72 },
    boss: { sway: 0.85, swayAmp: 0.35, wing: 18, bank: 0.03, bob: 0.9, scale: 1.22 },
  };

  const MOS_IMG = {};
  for (const k of ['house', 'flower', 'armor', 'bomb', 'split']) {
    const img = new Image();
    img.src = 'assets/mosquito/' + k + '.png';
    MOS_IMG[k] = img;
  }

  const ROOM_IMG = new Image();
  ROOM_IMG.src = 'assets/room.webp';

  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
  }

  function easeOutCubic(t) {
    return 1 - (1 - t) ** 3;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  }

  const S = {
    mode: 'home',
    levelId: 1,
    levelDef: LEVELS[0],
    rows: ROWS,
    time: LEVELS[0].time,
    quota: LEVELS[0].quota,
    spawned: 0,
    progress: 0,
    elapsed: 0,
    life: LEVELS[0].life,
    lifeMax: LEVELS[0].life,
    score: 0,
    coins: 0,
    gold: 0,
    goldPulse: 0,
    boss: null,
    bossSpawned: false,
    bossKilled: false,
    bossAddT: 0,
    bossWarnT: 0,
    bossPhase: 'summon',
    bossWaves: 0,
    bossChargeT: 0,
    kills: 0,
    merges: 0,
    attacks: 0,
    misses: 0,
    produced: 0,
    handHits: 0,
    nestsCleared: 0,
    maxTier: 1,
    combo: 0,
    maxCombo: 0,
    comboT: 0,
    stamina: STAMINA_PLAN_1.start,
    staminaMax: STAMINA_PLAN_1.max,
    staminaRegen: STAMINA_PLAN_1.regen,
    adCd: 0,
    adKind: null,
    adPrevMode: null,
    adT: 0,
    adMax: 3,
    revived: false,
    adSalaryClaimed: false,
    rescueCd: 0,
    airdrop: null,
    airdropDrag: null,
    airdropCount: 0,
    carryGain: [],
    adOfferLatch: false,
    bubbleShowT: 0,
    bubbleCd: 0,
    bubblePulse: 0,
    bubbleLevel: 0,
    baseRows: ROWS,
    tempRowT: 0,
    tempRowActive: false,
    tempRowWarnCd: 0,
    diamondsEarned: 0,
    autoT: 2.8,
    autoUnlocked: false,
    produceCd: 0,
    produceQueue: [],
    workLevel: 1,
    workXp: 0,
    workNeed: 8,
    runFinished: false,
    earnedSalary: 0,
    starCount: 0,
    supplyGain: 0,
    supplyUsed: 0,
    producer: { col: 2, row: 3, pulse: 0, family: 'control' },
    items: [],
    nextItemId: 1,
    sealed: [],
    nextSealId: 1,
    blockers: [],
    nextBlockerId: 1,
    nests: [],
    nextNestId: 1,
    mosquitos: [],
    nextMosId: 1,
    turrets: [],
    nextTurretId: 1,
    laneFx: [],
    drops: [],
    nextDropId: 1,
    floats: [],
    parts: [],
    rings: [],
    zones: [],
    arcs: [],
    beams: [],
    blasts: [],
    strikes: [],
    toasts: [],
    drag: null,
    tapPending: null,
    lastTap: null,
    spawnTimer: 1,
    shake: 0,
    flash: 0,
    screenFlash: 0,
    storm: 0,
    stormColor: '#bf6f47',
    fullFlash: 0,
    staminaFlash: 0,
    lifePulse: 0,
    sound: true,
    haptics: true,
    lastHitSfx: 0,
    nestHintShown: false,
    nestFullHintShown: false,
    tagHintShown: false,
    now: 0,
  };

  let W = 0;
  let H = 0;
  let DPR = 1;
  let OX = 0;
  let VW = 0;
  let safeTop = 0;
  let safeBottom = 0;
  const L = {};

  const AudioFX = (() => {
    let ac = null;
    let master = null;

    function init() {
      if (ac) {
        if (ac.state === 'suspended') ac.resume();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        ac = new AC();
        master = ac.createGain();
        master.gain.value = 0.5;
        master.connect(ac.destination);
      } catch (err) {
        ac = null;
      }
    }

    function tone(freq, dur, type, vol, slide = 0, delay = 0) {
      if (!ac || !S.sound) return;
      const t0 = ac.currentTime + delay;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(master);
      o.start(t0);
      o.stop(t0 + dur + 0.03);
    }

    return {
      init,
      produce() {
        tone(620, 0.06, 'sine', 0.028, 90);
        tone(920, 0.08, 'sine', 0.02, 60, 0.05);
      },
      deny() {
        tone(170, 0.12, 'square', 0.025, -40);
      },
      nest() {
        tone(120, 0.18, 'sawtooth', 0.035, -40);
        tone(80, 0.24, 'sine', 0.04, -20, 0.04);
      },
      attack(level) {
        if (level >= 6) {
          tone(240, 0.12, 'sawtooth', 0.05, 900);
          tone(1200, 0.18, 'square', 0.03, -800, 0.04);
        } else if (level >= 4) {
          tone(180, 0.14, 'sawtooth', 0.04, -80);
          tone(90, 0.2, 'sine', 0.05, -30, 0.02);
        } else if (level === 3) {
          tone(1400, 0.07, 'square', 0.018, -1100);
        } else {
          tone(420, 0.08, 'triangle', 0.03, 180);
        }
      },
      storm() {
        tone(90, 0.7, 'sawtooth', 0.05, 400);
        tone(180, 0.6, 'triangle', 0.04, 800, 0.08);
        tone(1200, 0.5, 'sine', 0.035, -900, 0.16);
      },
      hit() {
        const t = performance.now();
        if (t - S.lastHitSfx < 45) return;
        S.lastHitSfx = t;
        tone(200, 0.06, 'sine', 0.018, -80);
      },
      merge() {
        tone(620, 0.12, 'sine', 0.05);
        tone(930, 0.18, 'sine', 0.04, 0, 0.07);
      },
      bigMerge() {
        tone(520, 0.12, 'triangle', 0.06);
        tone(780, 0.14, 'triangle', 0.05, 0, 0.08);
        tone(1180, 0.22, 'sine', 0.045, 0, 0.16);
      },
      supply() {
        tone(740, 0.1, 'sine', 0.035);
        tone(1100, 0.14, 'sine', 0.03, 0, 0.06);
      },
      coin() {
        tone(1180, 0.05, 'sine', 0.02);
        tone(1560, 0.07, 'sine', 0.016, 80, 0.03);
      },
      zap() {
        tone(1400, 0.07, 'square', 0.018, -1100);
      },
      bite() {
        tone(110, 0.22, 'sawtooth', 0.05, -60);
        tone(70, 0.28, 'sine', 0.055, -30, 0.02);
      },
      win() {
        tone(523, 0.16, 'sine', 0.05);
        tone(659, 0.16, 'sine', 0.05, 0, 0.12);
        tone(880, 0.34, 'sine', 0.05, 0, 0.24);
      },
      fail() {
        tone(330, 0.2, 'triangle', 0.05, -80);
        tone(220, 0.28, 'triangle', 0.05, -70, 0.14);
        tone(150, 0.4, 'sine', 0.05, -50, 0.3);
      },
      ui() {
        tone(480, 0.06, 'sine', 0.028, 120);
      },
    };
  })();

  function buzz(ms) {
    if (!S.haptics || !navigator.vibrate) return;
    try {
      navigator.vibrate(ms);
    } catch (err) {
      /* ignore */
    }
  }

  function resize() {
    const winW = Math.round(window.innerWidth);
    const winH = Math.round(window.innerHeight);
    const cs = getComputedStyle(safeEl);
    const insL = parseFloat(cs.paddingLeft) || 0;
    const insR = parseFloat(cs.paddingRight) || 0;
    const insT = parseFloat(cs.paddingTop) || 0;
    const insB = parseFloat(cs.paddingBottom) || 0;

    const availW = Math.max(220, winW - insL - insR - 8);
    const availH = Math.max(320, winH - insT - insB - 12);
    const stageW = Math.max(180, Math.min(availW, availH / STAGE_RATIO, 480));
    const stageH = stageW * STAGE_RATIO;
    const left = insL + (winW - insL - insR - stageW) / 2;
    const top = insT + (winH - insT - insB - stageH) / 2;

    W = stageW;
    H = stageH;
    OX = 0;
    VW = stageW;
    safeTop = 0;
    safeBottom = 0;

    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.left = Math.round(left) + 'px';
    canvas.style.top = Math.round(top) + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    L.hudY = 10;
    L.hudH = 42;
    L.fieldTop = L.hudY + L.hudH + 4;
    L.dockHead = 24;
    L.bottomPad = 18;
    L.dockTop = 0;

    const minField = Math.min(280, Math.max(150, H * 0.33));
    const cwW = Math.min((VW - 8 - GAP * (COLS - 1)) / COLS, 76);
    const baseCwH = (H - L.bottomPad - L.dockHead - 12 - (L.fieldTop + minField) - GAP * (ROWS - 1)) / ROWS;
    const baseCw = Math.max(28, Math.min(cwW, baseCwH));
    const baseGridH = baseCw * ROWS + GAP * (ROWS - 1);
    const cwRows = (baseGridH - GAP * (S.rows - 1)) / S.rows;
    L.cw = Math.max(28, Math.min(cwW, cwRows));
    L.gridW = L.cw * COLS + GAP * (COLS - 1);
    L.gridH = L.cw * S.rows + GAP * (S.rows - 1);
    L.gx = OX + (VW - L.gridW) / 2;
    L.dockTop = H - L.bottomPad - L.dockHead - L.gridH - 12;
    L.dockTop = Math.max(L.dockTop, L.fieldTop + minField);
    L.gy = L.dockTop + L.dockHead + Math.max(3, (H - L.bottomPad - L.dockTop - L.dockHead - L.gridH) / 2);
    L.biteY = L.dockTop - 30;
    L.barY = L.dockTop - 11;
    L.spaceY = L.dockTop + 15;
    L.laneW = L.cw + GAP;
    L.laneX0 = L.gx - GAP / 2;

    if (S.drag) S.drag = null;
    S.airdropDrag = null;
  }

  function tempRowBlocked() {
    const base = S.baseRows;
    if (S.nests.some((n) => n.row >= base)) return true;
    if (S.sealed.some((n) => n.row >= base)) return true;
    if (S.blockers.some((b) => b.row >= base)) return true;
    return false;
  }

  function retireTempRow() {
    if (!S.tempRowActive) return true;
    if (tempRowBlocked()) return false;
    const oldRows = S.rows;
    const movers = S.items.filter((it) => it.row + (it.size || 1) - 1 >= S.baseRows);
    S.rows = S.baseRows;
    for (const it of movers) {
      let spot = null;
      for (let row = 0; row <= S.baseRows - (it.size || 1) && !spot; row += 1) {
        for (let c = 0; c < COLS; c += 1) {
          if (footprintFits(c, row, it.size || 1, [it])) {
            spot = { c, r: row };
            break;
          }
        }
      }
      if (!spot) {
        S.rows = oldRows;
        return false;
      }
      it.col = spot.c;
      it.row = spot.r;
      it.pop = 0.4;
    }
    S.tempRowActive = false;
    S.tempRowT = 0;
    resize();
    toast('扩建收回 · 工位恢复', 1.3);
    AudioFX.ui();
    return true;
  }

  function activateTempRow() {
    if (S.tempRowActive) return false;
    S.tempRowActive = true;
    S.tempRowT = 20;
    S.tempRowWarnCd = 0;
    S.rows = S.baseRows + 1;
    resize();
    toast('临时扩建 · +1 行 20 秒', 1.7);
    addFloat(OX + VW / 2, L.gy - 10, '临时 +1 行', '#8fd3c7', 13);
    S.screenFlash = Math.max(S.screenFlash, 0.16);
    AudioFX.bigMerge();
    return true;
  }

  function updateTempRow(dt) {
    if (!S.tempRowActive) return;
    S.tempRowT = Math.max(0, S.tempRowT - dt);
    S.tempRowWarnCd = Math.max(0, S.tempRowWarnCd - dt);
    if (S.tempRowT > 0) return;
    if (retireTempRow()) return;
    S.tempRowT = 0;
    if (S.tempRowWarnCd <= 0) {
      S.tempRowWarnCd = 4;
      toast('扩建区仍有目标 · 清出后收回', 1.4);
    }
  }

  function cellRect(c, r) {
    return {
      x: L.gx + c * (L.cw + GAP),
      y: L.gy + r * (L.cw + GAP),
      w: L.cw,
      h: L.cw,
    };
  }

  function cellAt(x, y) {
    const px = x - L.gx;
    const py = y - L.gy;
    if (px < 0 || py < 0 || px > L.gridW || py > L.gridH) return null;
    const c = Math.floor(px / (L.cw + GAP));
    const r = Math.floor(py / (L.cw + GAP));
    if (c < 0 || c >= COLS || r < 0 || r >= S.rows) return null;
    return { c, r };
  }

  function laneCenter(c) {
    return L.laneX0 + c * L.laneW + L.laneW / 2;
  }

  function laneLeft(c) {
    return L.laneX0 + c * L.laneW;
  }

  function laneAtX(x) {
    return clamp(Math.floor((x - L.laneX0) / L.laneW), 0, COLS - 1);
  }

  function inLane(m, lane, pad = 0) {
    return m.x >= laneLeft(lane) - pad && m.x <= laneLeft(lane) + L.laneW + pad;
  }

  function laneThreats(lane) {
    return S.mosquitos.filter((m) => m.hp > 0 && inLane(m, lane, m.r * 0.18));
  }

  function laneThreat(lane) {
    let best = null;
    for (const m of S.mosquitos) {
      if (m.hp <= 0 || !inLane(m, lane, m.r * 0.18)) continue;
      if (!best || m.y > best.y) best = m;
    }
    return best;
  }

  function lanesAround(lane, span) {
    const list = [];
    for (let l = Math.max(0, lane - span); l <= Math.min(COLS - 1, lane + span); l++) list.push(l);
    return list;
  }

  function threatSpan(lane, span) {
    let best = null;
    for (const m of S.mosquitos) {
      if (m.hp <= 0) continue;
      if (Math.abs(laneAtX(m.x) - lane) > span) continue;
      if (!best || m.y > best.y) best = m;
    }
    return best;
  }

  function chainTargets(start, lane, span, max) {
    const list = start ? [start] : [];
    let anchor = start;
    while (anchor && list.length < max) {
      let next = null;
      let bestD = 230 * 230;
      for (const m of S.mosquitos) {
        if (m.hp <= 0 || list.includes(m)) continue;
        if (Math.abs(laneAtX(m.x) - lane) > span) continue;
        const d = dist2(m.x, m.y, anchor.x, anchor.y);
        if (d < bestD) {
          bestD = d;
          next = m;
        }
      }
      if (!next) break;
      list.push(next);
      anchor = next;
    }
    return list;
  }

  function strikeImpactY() {
    return L.fieldTop + (L.biteY - L.fieldTop) * 0.58;
  }

  function toolTier(level) {
    return TOOLS[level] ? TOOLS[level].tier : 1;
  }

  function itemSize(level) {
    const def = TOOLS[level];
    if (!def) return 1;
    if (def.tier >= 3) return 2;
    if (def.tier >= 2 && def.family !== 'control') return 2;
    return 1;
  }

  const TOOL_BY_TIER = {
    control: [1, 2, 3, 7],
    burst: [4, 5, 6, 8],
  };

  function toolIdFor(family, tier) {
    const pool = TOOL_BY_TIER[family] || TOOL_BY_TIER.control;
    return pool[clamp(tier - 1, 0, pool.length - 1)];
  }

  function randomToolId(tier, families) {
    const pool = families && families.length ? families : ['control', 'burst'];
    const family = pool[Math.floor(Math.random() * pool.length)];
    return toolIdFor(family, clamp(tier, 1, MAX_TIER));
  }

  const FAMILY_WEIGHT = { control: 1, burst: 1.1 };

  function pickWeightedFamily(pool) {
    let total = 0;
    for (const f of pool) total += FAMILY_WEIGHT[f] || 1;
    let roll = Math.random() * total;
    for (const f of pool) {
      roll -= FAMILY_WEIGHT[f] || 1;
      if (roll <= 0) return f;
    }
    return pool[pool.length - 1];
  }

  function footprintHeight(size) {
    return size * L.cw + (size - 1) * GAP;
  }

  function footprintCells(col, row, size) {
    const out = [];
    for (let i = 0; i < size; i++) out.push({ c: col, r: row + i });
    return out;
  }

  function footprintFits(col, row, size, ignore = []) {
    if (col < 0 || col >= COLS || row < 0 || row + size > S.rows) return false;
    for (let i = 0; i < size; i++) {
      const c = col;
      const r = row + i;
      const it = itemAt(c, r);
      if (it && !ignore.includes(it)) return false;
      if (nestAt(c, r) || sealedAt(c, r) || blockerAt(c, r) || producerAt(c, r)) return false;
    }
    return true;
  }

  function itemAt(c, r) {
    for (const it of S.items) {
      const size = it.size || 1;
      if (it.col === c && r >= it.row && r < it.row + size) return it;
    }
    return null;
  }

  function nestAt(c, r) {
    return S.nests.find((n) => n.col === c && n.row === r) || null;
  }

  function sealedAt(c, r) {
    return S.sealed.find((n) => n.col === c && n.row === r) || null;
  }

  function blockerAt(c, r) {
    return S.blockers.find((b) => b.col === c && b.row === r) || null;
  }

  function producerAt(c, r) {
    return S.producer.col === c && S.producer.row === r;
  }

  function occupiedAt(c, r) {
    return !!(itemAt(c, r) || nestAt(c, r) || sealedAt(c, r) || blockerAt(c, r) || producerAt(c, r));
  }

  function freeCells() {
    const out = [];
    for (let r = 0; r < S.rows; r++) {
      for (let c = 0; c < COLS; c++) {
        if (!occupiedAt(c, r)) out.push({ c, r });
      }
    }
    return out;
  }

  function freeCount() {
    return freeCells().length;
  }

  function levelCanUpgrade(kind, level) {
    return kind === 'tool' ? toolTier(level) < MAX_TIER : level < 3;
  }

  function hasMergePair() {
    const list = S.items;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        if (a.coin !== b.coin || a.blood !== b.blood) continue;
        if (a.level !== b.level) continue;
        if (levelCanUpgrade(itemKind(a), a.level)) return true;
      }
    }
    for (const bl of S.blockers) {
      if (bl.type !== 'web' || !bl.tool) continue;
      if (list.some((it) => !it.coin && !it.blood && it.level === bl.tool)) return true;
    }
    return false;
  }

  function highMergeLevel() {
    const list = S.items.filter((it) => !it.coin && !it.blood);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        if (list[i].level !== list[j].level) continue;
        const tier = toolTier(list[i].level);
        if (tier >= 2 && tier < MAX_TIER) return list[i].level;
      }
    }
    for (const bl of S.blockers) {
      if (bl.type !== 'web' || !bl.tool) continue;
      const tier = toolTier(bl.tool);
      if (tier < 2 || tier >= MAX_TIER) continue;
      if (list.some((it) => it.level === bl.tool)) return bl.tool;
    }
    return 0;
  }

  function carryItemName(item) {
    if (!item) return '';
    if (item.type === 'expand') return '临时扩建';
    return '二阶' + (TOOLS[item.level] ? TOOLS[item.level].name : '工具');
  }

  function grantCarryItem(item) {
    if (!item || SAVE.carry.length >= 2) return false;
    if (item.type === 'expand' && SAVE.carry.some((it) => it.type === 'expand')) return false;
    SAVE.carry.push(item);
    saveSave();
    return true;
  }

  function grantLevelCarry() {
    S.carryGain = [];
    const fam = pickWeightedFamily(activeFamilies());
    if (!SAVE.carry.some((it) => it.type === 'expand') && SAVE.carry.length < 2) {
      const item = { type: 'expand' };
      if (grantCarryItem(item)) S.carryGain.push(carryItemName(item));
    }
    if (SAVE.carry.length < 2) {
      const item = { type: 'tool', level: toolIdFor(fam, 2) };
      if (grantCarryItem(item)) S.carryGain.push(carryItemName(item));
    }
    if (S.carryGain.length) AudioFX.supply();
  }

  function bubbleRewardItem(level) {
    if (!SAVE.carry.some((it) => it.type === 'expand')) return { type: 'expand' };
    const fam = TOOLS[level] ? TOOLS[level].family : activeFamilies()[0];
    return { type: 'tool', level: toolIdFor(fam, 2) };
  }

  function itemCenter(it) {
    const q = cellRect(it.col, it.row);
    const h = footprintHeight(it.size || 1);
    return { x: q.x + q.w / 2, y: q.y + h / 2 };
  }

  function nearestFitSpot(col, row, size, ignore = []) {
    if (footprintFits(col, row, size, ignore)) return { c: col, r: row };
    let best = null;
    let bd = Infinity;
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r <= S.rows - size; r++) {
        if (!footprintFits(c, r, size, ignore)) continue;
        const d = Math.abs(c - col) * 2.2 + Math.abs(r - row);
        if (d < bd) {
          bd = d;
          best = { c, r };
        }
      }
    }
    return best;
  }

  function toast(text, dur = 1.4) {
    S.toasts = [{ text, t: 0, dur }];
  }

  function addItem(level, col, row) {
    const size = itemSize(level);
    const spot = nearestFitSpot(col, row, size);
    const it = {
      id: S.nextItemId++,
      level,
      col: spot ? spot.c : clamp(col, 0, COLS - 1),
      row: spot ? spot.r : clamp(row, 0, Math.max(0, S.rows - size)),
      size,
      pop: 0,
      appear: 0,
    };
    S.items.push(it);
    return it;
  }

  function emptyCell() {
    const free = freeCells();
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }

  function nearestEmptyCell(col, row) {
    const free = freeCells();
    if (!free.length) return null;
    let best = [];
    let bd = Infinity;
    for (const f of free) {
      const d = Math.abs(f.c - col) + Math.abs(f.r - row);
      if (d < bd) {
        bd = d;
        best = [f];
      } else if (d === bd) {
        best.push(f);
      }
    }
    return best[Math.floor(Math.random() * best.length)];
  }

  function emptyCellNear(x) {
    const free = freeCells();
    if (!free.length) return null;
    let best = [];
    let bd = Infinity;
    for (const f of free) {
      const q = cellRect(f.c, f.r);
      const d = Math.abs(q.x + q.w / 2 - x);
      if (d < bd) {
        bd = d;
        best = [f];
      } else if (d === bd) {
        best.push(f);
      }
    }
    return best[Math.floor(Math.random() * best.length)];
  }

  function makeNest(col, row, hp, breedLeft, kind) {
    const maxHp = hp || NEST_HP_BASE;
    return {
      id: S.nextNestId++,
      col,
      row,
      hp: maxHp,
      maxHp,
      kind: kind || 'normal',
      flash: 0,
      breedT: NEST_BREED_TIME,
      maxBreedT: NEST_BREED_TIME,
      breedLeft: breedLeft == null ? NEST_BREED_LIMIT : breedLeft,
      gen: 0,
      pauseT: 0,
    };
  }

  function initLevel(levelId) {
    const def = LEVELS[clamp(levelId, 1, LEVELS.length) - 1];
    S.levelId = def.id;
    S.levelDef = def;
    S.rows = ROWS + (SAVE.upgrades.board || 0);
    S.baseRows = S.rows;
    S.tempRowActive = false;
    S.tempRowT = 0;
    S.tempRowWarnCd = 0;
    S.bubbleShowT = 0;
    S.bubbleCd = 4;
    S.bubblePulse = 0;
    S.bubbleLevel = 0;
    S.carryGain = [];
    resize();
    S.time = def.time;
    S.quota = def.quota;
    S.spawned = 0;
    S.progress = 0;
    S.elapsed = 0;
    S.life = def.life + SAVE.upgrades.life;
    S.lifeMax = S.life;
    S.score = 0;
    S.coins = 0;
    S.gold = 0;
    S.goldPulse = 0;
    S.boss = null;
    S.bossSpawned = false;
    S.bossKilled = false;
    S.bossAddT = 0;
    S.bossWarnT = 0;
    S.bossPhase = 'summon';
    S.bossWaves = 0;
    S.bossChargeT = 0;
    S.kills = 0;
    S.merges = 0;
    S.attacks = 0;
    S.misses = 0;
    S.produced = 0;
    S.handHits = 0;
    S.nestsCleared = 0;
    S.maxTier = 1;
    S.combo = 0;
    S.maxCombo = 0;
    S.comboT = 0;
    const plan = staminaPlan(def, SAVE.upgrades.stamina);
    S.staminaMax = plan.max;
    S.stamina = plan.start;
    S.staminaRegen = plan.regen;
    S.adCd = 0;
    S.adKind = null;
    S.adPrevMode = null;
    S.adT = 0;
    S.revived = false;
    S.adSalaryClaimed = false;
    S.rescueCd = 0;
    S.airdrop = null;
    S.airdropDrag = null;
    S.airdropCount = 0;
    S.adOfferLatch = false;
    S.autoUnlocked = SAVE.upgrades.auto > 0;
    S.autoT = 2.8 * Math.max(0.75, 1 - SAVE.upgrades.speed * 0.08);
    S.produceCd = 0;
    S.produceQueue = [];
    S.workLevel = 1;
    S.workXp = 0;
    S.workNeed = 8;
    S.runFinished = false;
    S.earnedSalary = 0;
    S.starCount = 0;
    S.supplyGain = 0;
    S.supplyUsed = 0;
    S.diamondsEarned = 0;
    S.producer = { col: 2, row: 3, pulse: 0, family: activeFamilies()[0] };
    S.items = [];
    S.nextItemId = 1;
    S.sealed = [];
    S.nextSealId = 1;
    S.blockers = [];
    S.nextBlockerId = 1;
    S.nests = [];
    S.nextNestId = 1;
    S.mosquitos = [];
    S.turrets = [];
    S.nextTurretId = 1;
    S.laneFx = [];
    S.drops = [];
    S.nextDropId = 1;
    S.floats = [];
    S.parts = [];
    S.rings = [];
    S.zones = [];
    S.arcs = [];
    S.beams = [];
    S.blasts = [];
    S.strikes = [];
    S.toasts = [];
    S.drag = null;
    S.tapPending = null;
    S.lastTap = null;
    S.spawnTimer = 1.1;
    S.shake = 0;
    S.flash = 0;
    S.screenFlash = 0;
    S.storm = 0;
    S.stormColor = TOOLS[6].color;
    S.fullFlash = 0;
    S.staminaFlash = 0;
    S.lifePulse = 0;
    S.nestHintShown = false;
    S.nestFullHintShown = false;
    S.coinHintShown = false;
    S.bloodHintShown = false;
    S.tagHintShown = false;

    for (const s of def.seals) {
      S.sealed.push({
        id: S.nextSealId++,
        col: s.col,
        row: s.row,
        level: s.level,
        dust: s.dust,
        maxDust: s.dust,
        flash: 0,
      });
    }
    for (const b of def.blockers) {
      S.blockers.push({ id: S.nextBlockerId++, type: b.type, col: b.col, row: b.row, tool: b.tool || 0, flash: 0 });
    }
    for (const n of def.startNests) {
      S.nests.push(makeNest(n.col, n.row, n.hp, n.breedLeft, n.kind));
    }
    for (const [id, col, row] of def.startItems) {
      const it = addItem(id, col, row);
      it.appear = 1;
      it.pop = 0.35;
      S.maxTier = Math.max(S.maxTier, toolTier(id));
    }
    if (SAVE.supply > 0) {
      const cell = nearestEmptyCell(S.producer.col, S.producer.row);
      if (cell) {
        const id = toolIdFor(pickWeightedFamily(activeFamilies()), 1);
        const it = addItem(id, cell.c, cell.r);
        it.appear = 1;
        it.pop = 0.6;
        S.maxTier = Math.max(S.maxTier, toolTier(id));
        SAVE.supply -= 1;
        S.supplyUsed = 1;
        saveSave();
        const q = cellRect(cell.c, cell.r);
        addFloat(q.x + q.w / 2, q.y + q.h / 2 - 18, '免费补给', '#8fd3c7', 11);
        addRing(q.x + q.w / 2, q.y + q.h / 2, '#8fd3c7', 6, 180, 0.5);
      }
    }
    if (SAVE.abilities && SAVE.abilities.starterT2) {
      const cell = nearestEmptyCell(S.producer.col - 1, S.producer.row);
      if (cell) {
        const id = toolIdFor(pickWeightedFamily(activeFamilies()), 2);
        const it = addItem(id, cell.c, cell.r);
        it.appear = 1;
        it.pop = 0.6;
        S.maxTier = Math.max(S.maxTier, toolTier(id));
        const q = cellRect(cell.c, cell.r);
        addFloat(q.x + q.w / 2, q.y + q.h / 2 - 18, '高阶补给 · 二阶', '#8fd3f0', 11);
        addRing(q.x + q.w / 2, q.y + q.h / 2, '#8fd3f0', 6, 180, 0.5);
      }
    }
  }

  function startLevel(levelId) {
    initLevel(levelId);
    S.mode = 'playing';
    toast(S.levelDef.name, 1.1);
    AudioFX.ui();
  }

  function resetGame(levelId) {
    startLevel(levelId || S.levelId || 1);
  }

  function showHome() {
    S.mode = 'home';
    S.drag = null;
    S.tapPending = null;
    AudioFX.ui();
  }

  function openDiamondShop() {
    if (S.mode !== 'home' && S.mode !== 'workshop') return;
    S.diamondReturn = S.mode;
    S.mode = 'diamond';
    S.drag = null;
    S.tapPending = null;
    S.lastTap = null;
    AudioFX.ui();
  }

  function closeDiamondShop() {
    S.mode = S.diamondReturn === 'workshop' ? 'workshop' : 'home';
    S.diamondReturn = null;
    AudioFX.ui();
  }

  function buyDiamondPack(index) {
    const pack = DIAMOND_PACKS[index];
    if (!pack) return;
    SAVE.diamonds += pack.diamonds;
    saveSave();
    toast('模拟内购 · +' + pack.diamonds + ' 钻石（演示，不产生真实扣费）', 2.2);
    AudioFX.coin();
  }

  function buyDiamondExchange(index) {
    const item = DIAMOND_EXCHANGES[index];
    if (!item) return;
    if (item.kind === 'skin' && SAVE.skin === 'neon') {
      toast('已装备 · 霓虹夜巡', 1.4);
      AudioFX.ui();
      return;
    }
    if (item.kind === 'ability' && SAVE.abilities.starterT2) {
      toast('已解锁 · 开局二阶补给', 1.4);
      AudioFX.ui();
      return;
    }
    if (SAVE.diamonds < item.cost) {
      toast('钻石不足 · 需要 ' + item.cost + ' 钻石', 1.5);
      AudioFX.deny();
      return;
    }
    SAVE.diamonds -= item.cost;
    if (item.kind === 'skin') SAVE.skin = 'neon';
    if (item.kind === 'ability') SAVE.abilities.starterT2 = true;
    saveSave();
    toast('兑换成功 · ' + item.name, 1.8);
    AudioFX.bigMerge();
  }

  function burst(x, y, n, color, spread = 2) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(30, 120) * spread;
      S.parts.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: rand(0.25, 0.6),
        maxLife: 0.6,
        size: rand(1.5, 3.5),
        color,
        g: 120,
      });
    }
  }

  function spawnTypeFor(level, p) {
    const roll = Math.random();
    if (level === 1) {
      if (p > 0.68 && roll < 0.22) return 'fast';
      if (p > 0.86 && roll < 0.3) return 'tank';
      return 'normal';
    }
    if (level === 2) {
      if (p > 0.62 && roll < 0.08) return 'bomb';
      if (p > 0.3 && roll < 0.2) return 'split';
      if (p > 0.28 && roll < 0.4) return 'tank';
      if (roll < 0.7) return 'fast';
      return 'normal';
    }
    if (p > 0.58 && roll < 0.15) return 'bomb';
    if (p > 0.26 && roll < 0.29) return 'split';
    if (p > 0.2 && roll < 0.5) return 'tank';
    if (roll < 0.76) return 'fast';
    return 'normal';
  }

  function spawnMosquito(typeOverride, opts = {}) {
    const def = S.levelDef;
    if (!opts.force && S.mosquitos.length >= def.maxMos) return false;
    if (!typeOverride && S.spawned >= def.quota) return false;
    if (!typeOverride) {
      S.spawned += 1;
      S.progress = clamp(S.spawned / def.quota, 0, 1);
    }
    const type = typeOverride || spawnTypeFor(def.id, S.progress);
    const x = opts.x != null
      ? opts.x
      : typeOverride === 'boss'
        ? OX + VW / 2
        : rand(OX + 34, OX + VW - 34);
    const y = opts.y != null ? opts.y : L.fieldTop + rand(10, 22);
    const m = makeMosquito(type, x, y, {
      target: opts.target != null
        ? opts.target
        : typeOverride
          ? x + rand(-16, 16)
          : x + rand(-80, 80),
      diff: opts.diff != null ? opts.diff : S.progress,
      breeder: opts.breeder != null ? opts.breeder : (type === 'boss' ? false : undefined),
      bloodTier: type === 'boss' ? 3 : undefined,
    });
    if (type === 'boss') {
      m.boss = true;
      m.y = L.fieldTop + 58;
      m.baseX = x;
      m.targetX = x;
      S.boss = m;
      S.bossSpawned = true;
      S.bossPhase = 'summon';
      S.bossWaves = 0;
      S.bossChargeT = 0;
      S.bossAddT = 3.0;
      addFloat(x, L.fieldTop + 54, '蚊后降临', '#ffb35c', 16);
      addRing(x, L.fieldTop + 34, '#ffb35c', 14, 360, 0.7);
      S.screenFlash = Math.max(S.screenFlash, 0.5);
      S.shake = Math.max(S.shake, 0.7);
      AudioFX.bigMerge();
    }
    S.mosquitos.push(m);
    if (!S.tagHintShown && (m.breeder || m.bloodDrop || m.gold > 1)) {
      S.tagHintShown = true;
      toast('血滴=回血 · 金标=高工资', 2.0);
    }
    return true;
  }

  function makeMosquito(type, x, y, opts = {}) {
    const def = MOS_TYPES[type];
    const motion = MOS_MOTION[type] || MOS_MOTION.normal;
    const r = rand(def.r[0], def.r[1]) * 0.86 * (opts.scale || 1);
    const diff = opts.diff != null ? opts.diff : S.progress;
    const hp = Math.max(1, Math.round(def.hp[0] + def.hp[1] * diff * 90));
    const scale = clamp((L.dockTop - L.fieldTop) / 430, 0.85, 1.25);
    const breedChance = ((BREED_CHANCE[type] || 0.3) + (S.nests.length === 0 && S.elapsed > 6 ? 0.25 : 0)) * (S.levelDef.breedMul || 1);
    const breeder = opts.breeder != null ? opts.breeder : Math.random() < breedChance;
    const splitTime = type === 'split' ? rand(6.0, 7.5) : 0;
    const elite = type === 'tank' || type === 'bomb' || type === 'boss';
    const bloodChance = elite ? 0.26 : type === 'split' ? 0.18 : 0.09;
    const bloodRoll = opts.blood != null ? opts.blood : Math.random() < bloodChance;
    const bloodTier = opts.bloodTier != null
      ? opts.bloodTier
      : (bloodRoll ? (type === 'tank' && Math.random() < 0.3 ? 2 : 1) : 0);
    return {
      id: S.nextMosId++,
      type,
      x,
      prevX: x,
      baseX: x,
      targetX: clamp(opts.target ?? x, OX + 28, OX + VW - 28),
      y,
      r,
      hp,
      maxHp: hp,
      vy: rand(def.speed[0], def.speed[1]) * scale * MOS_SPEED_MUL,
      phase: rand(0, Math.PI * 2),
      amp: rand(0.7, 1.25) * motion.swayAmp * (type === 'mini' ? 7 : 14),
      swaySpeed: motion.sway * rand(0.9, 1.15),
      wingSpeed: motion.wing * rand(0.85, 1.2),
      wingPhase: rand(0, Math.PI * 2),
      bank: motion.bank,
      bob: motion.bob,
      drawScale: motion.scale,
      facing: -1,
      vx: 0,
      trail: [],
      trailT: 0,
      bite: def.bite,
      breeder,
      coinDrop: false,
      bloodDrop: bloodTier,
      gold: def.gold || 1,
      score: def.score,
      boss: !!def.boss,
      flash: 0,
      slowT: 0,
      slowMul: 1,
      reverseT: 0,
      vulnT: 0,
      vulnMul: 1,
      poisonT: 0,
      poisonDps: 0,
      poisonAcc: 0,
      splitT: splitTime,
      splitMaxT: splitTime,
      spawnPop: 1,
    };
  }

  function addFloat(x, y, text, color, size = 14) {
    S.floats.push({ x, y, text, color, size, life: 0.9, maxLife: 0.9 });
  }

  function addCoins(n, x, y) {
    S.coins += n;
    if (x != null) addFloat(x, y, '+' + n + ' 金币', '#ffd166', 12);
    AudioFX.coin();
  }

  function drawCoinIcon(x, y, r) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#fff2b8');
    g.addColorStop(0.55, '#ffd166');
    g.addColorStop(1, '#c58b1d');
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,210,0.75)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(120,78,12,0.5)';
    ctx.stroke();
  }

  function drawDiamondIcon(x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    const g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, '#d9f6ff');
    g.addColorStop(0.5, '#8fd3f0');
    g.addColorStop(1, '#4d8fb8');
    ctx.fillStyle = g;
    ctx.fillRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
    ctx.strokeStyle = 'rgba(230,250,255,0.82)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
    ctx.restore();
  }

  function dropCoin(x, y, tier = 1) {
    const cell = emptyCellNear(x);
    if (!cell) {
      addCoins(COINS[tier].value, x, y - 6);
      return;
    }
    const it = {
      id: S.nextItemId++,
      level: tier,
      col: cell.c,
      row: cell.r,
      size: 1,
      pop: 0.6,
      appear: 0,
      coin: true,
      value: COINS[tier].value,
    };
    S.items.push(it);
    const q = cellRect(cell.c, cell.r);
    burst(q.x + q.w / 2, q.y + q.h / 2, 10, COINS[tier].color, 2);
    addRing(q.x + q.w / 2, q.y + q.h / 2, COINS[tier].color, 5, 170, 0.35);
    addFloat(q.x + q.w / 2, q.y + q.h / 2 - 14, COINS[tier].name + '掉落', COINS[tier].color, 11);
    if (!S.coinHintShown) {
      S.coinHintShown = true;
      toast('精英掉金币 · 拖同阶合成，点按收割', 2.2);
    }
  }

  function healLife(amount, x, y) {
    const before = S.life;
    S.life = Math.min(S.lifeMax, S.life + amount);
    const gain = Math.round(S.life - before);
    S.lifePulse = 1;
    if (gain > 0) {
      addFloat(x, y - 18, '+' + gain + ' 生命', '#ff8fa3', 13);
      addRing(x, y, '#ff8fa3', 6, 190, 0.35);
      AudioFX.supply();
      buzz(6);
    } else {
      toast('生命已满 · 留作合成', 1.1);
      addFloat(x, y - 16, '生命已满', '#d8b9c0', 11);
    }
  }

  function dropBlood(x, y, tier = 1) {
    const info = BLOODS[tier] || BLOODS[1];
    const cell = emptyCellNear(x);
    if (!cell) {
      healLife(info.heal, x, y - 6);
      return;
    }
    const it = {
      id: S.nextItemId++,
      level: tier,
      col: cell.c,
      row: cell.r,
      size: 1,
      pop: 0.6,
      appear: 0,
      blood: true,
      heal: info.heal,
    };
    S.items.push(it);
    const q = cellRect(cell.c, cell.r);
    burst(q.x + q.w / 2, q.y + q.h / 2, 10, info.color, 2);
    addRing(q.x + q.w / 2, q.y + q.h / 2, info.color, 5, 170, 0.35);
    addFloat(q.x + q.w / 2, q.y + q.h / 2 - 14, info.name, info.color, 11);
    if (!S.bloodHintShown) {
      S.bloodHintShown = true;
      toast('蚊子爆血 · 同阶可合成，点按回血', 2.4);
    }
  }

  function unseal(n) {
    if (!n || !S.sealed.includes(n)) return;
    const size = itemSize(n.level);
    S.sealed = S.sealed.filter((x) => x !== n);
    if (!footprintFits(n.col, n.row, size)) {
      S.sealed.push(n);
      n.dust = 1;
      n.flash = 1;
      toast('尘封将解 · 本列需要 ' + size + ' 格空间', 1.6);
      return;
    }
    const q = cellRect(n.col, n.row);
    const def = TOOLS[n.level];
    const it = addItem(n.level, n.col, n.row);
    it.pop = 1;
    it.appear = 1;
    S.maxTier = Math.max(S.maxTier, def.tier);
    S.score += def.tier * 10;
    addFloat(q.x + q.w / 2, q.y + q.h / 2 - 8, '尘封解除', '#ffd166', 13);
    burst(q.x + q.w / 2, q.y + q.h / 2, 20, def.color, 2.8);
    addRing(q.x + q.w / 2, q.y + q.h / 2, def.color, 8, 220, 0.5);
    toast('尘封解除 · ' + def.name, 2.1);
    AudioFX.bigMerge();
    S.screenFlash = Math.max(S.screenFlash, 0.5);
    S.shake = Math.max(S.shake, 0.5);
    buzz(20);
  }

  function damageSeals() {
    for (const n of [...S.sealed]) {
      n.dust = Math.max(0, n.dust - 1);
      n.flash = 1;
      if (n.dust === 0) unseal(n);
    }
  }

  function onKill(m) {
    S.kills += 1;
    S.combo = S.comboT > 0 ? S.combo + 1 : 1;
    S.comboT = COMBO_WINDOW;
    S.maxCombo = Math.max(S.maxCombo, S.combo);
    const mult = 1 + Math.min(2, (S.combo - 1) * 0.06);
    const gain = Math.round(m.score * mult);
    S.score += gain;
    S.gold += m.gold || 1;
    S.goldPulse = 1;
    S.workXp += 1;
    if (S.kills % 12 === 0 && S.stamina < S.staminaMax) {
      S.stamina = Math.min(S.staminaMax, S.stamina + 1);
      addFloat(m.x, m.y - 28, '体力 +1', '#8fd3c7', 11);
      S.staminaFlash = 0.8;
    }
    if (S.workXp >= S.workNeed && S.workLevel < 5) {
      S.workXp = 0;
      S.workLevel += 1;
      S.workNeed = 8 + S.workLevel * 2;
      S.stamina = Math.min(S.staminaMax, S.stamina + 1);
      addRing(OX + VW / 2, L.dockTop - 4, '#ffcf7a', 10, 260, 0.45);
      const chance = Math.round(workTier2Chance() * 100);
      addFloat(
        OX + VW / 2,
        L.dockTop - 30,
        '工作台 Lv.' + S.workLevel + (chance ? ' · 二阶 ' + chance + '%' : ''),
        '#ffcf7a',
        13
      );
      toast('工作台升级 · 产速 / 高阶提升', 1.4);
      AudioFX.bigMerge();
    }
    addFloat(m.x, m.y - 10, '+' + gain + (S.combo >= 3 ? ' 连击×' + S.combo : ''), '#ffd166', S.combo >= 5 ? 15 : 13);
    burst(m.x, m.y, 10, '#ffcf9a', 2.2);
    addRing(m.x, m.y, '#ffb26b', 4, 150, 0.28);
    S.shake = Math.max(S.shake, 0.16);
    damageSeals();

    if (m.type === 'bomb') {
      burst(m.x, m.y, 26, '#ff8b7d', 3.4);
      addRing(m.x, m.y, '#ff8b7d', 10, 380, 0.45);
      addFloat(m.x, m.y - 26, '爆破!', '#ffb26b', 14);
      for (const o of [...S.mosquitos]) {
        if (o !== m && o.hp > 0 && dist2(o.x, o.y, m.x, m.y) < (74 + o.r) ** 2) {
          damageMosquito(o, 9);
        }
      }
      S.shake = Math.max(S.shake, 0.55);
    }

    if (m.bloodDrop) {
      dropBlood(m.x, m.y - 4, m.bloodDrop);
    }
    if (m.boss) {
      S.bossKilled = true;
      S.boss = null;
      S.screenFlash = Math.max(S.screenFlash, 0.7);
      S.shake = Math.max(S.shake, 1);
      addRing(m.x, m.y, '#ffb35c', 20, 520, 0.75);
      addFloat(m.x, m.y - 60, '蚊后击破', '#ffd166', 20);
      toast('蚊后击破 · 清剿残余', 2.2);
      AudioFX.bigMerge();
      for (const o of [...S.mosquitos]) {
        if (o !== m && o.hp > 0) damageMosquito(o, 12);
      }
    }
    if ((m.type === 'tank' || m.type === 'bomb') && Math.random() < 0.16) {
      SAVE.diamonds += 1;
      S.diamondsEarned = (S.diamondsEarned || 0) + 1;
      saveSave();
      addFloat(m.x, m.y - 36, '钻石 +1', '#8fd3f0', 12);
      burst(m.x, m.y, 14, '#8fd3f0', 2.2);
    }
  }

  function damageMosquito(m, dmg) {
    if (!m || m.hp <= 0) return 0;
    if (m.vulnT > 0 && m.vulnMul > 1) dmg = Math.round(dmg * m.vulnMul);
    const before = m.hp;
    m.hp -= dmg;
    m.flash = 1;
    if (dmg >= 8) {
      addFloat(m.x + rand(-4, 4), m.y - m.r * 1.9, String(Math.round(dmg)), dmg >= 30 ? '#ffd166' : '#fff0c2', dmg >= 30 ? 15 : 12);
    }
    if (m.hp <= 0) {
      m.dead = true;
      onKill(m);
    }
    return Math.max(0, dmg - before);
  }

  function rewardOverkill(over, def, x, y) {
    if (over <= 0) return;
    const bonus = Math.min(120, Math.floor(over * (0.4 + def.tier * 0.3)));
    S.score += bonus;
    if (def.tier >= 2) {
      S.stamina = Math.min(S.staminaMax, S.stamina + Math.min(1.2, over * 0.03));
    }
    if (over >= 12) addFloat(x, y - 34, '溢出 +' + bonus, '#8fd3c7', 10);
  }

  function biteLine(damage) {
    S.life = Math.max(0, S.life - damage);
    S.flash = 1;
    S.shake = 1;
    S.lifePulse = 1;
    addFloat(OX + VW / 2, L.barY - 14, '-' + damage + ' 生命', '#ff6b5e', 15);
    AudioFX.bite();
    buzz(35);
    if (S.life <= 0) {
      S.drag = null;
      S.tapPending = null;
      S.lastTap = null;
      triggerLastStand();
    }
  }

  function loseRun() {
    if (S.mode === 'lose') return;
    S.mode = 'lose';
    S.drag = null;
    S.tapPending = null;
    S.lastTap = null;
    S.airdropDrag = null;
    finishRun();
    AudioFX.fail();
    buzz([30, 60, 60]);
  }

  function triggerLastStand() {
    if (S.mode !== 'playing') return;
    if (S.revived) {
      loseRun();
      return;
    }
    S.mode = 'laststand';
    AudioFX.fail();
    buzz([40, 60, 40]);
  }

  function computeStars() {
    let stars = 1;
    const maxLife = S.lifeMax || S.levelDef.life;
    if (S.life >= Math.ceil(maxLife * 0.5)) stars = 2;
    if (S.life >= Math.ceil(maxLife * 0.7) && S.nestsCleared >= S.levelDef.starNests) stars = 3;
    return clamp(stars, 1, 3);
  }

  function finishRun() {
    if (S.runFinished) return;
    S.runFinished = true;
    const win = S.mode === 'win';
    S.starCount = win ? computeStars() : 0;
    const clearBonus = win ? 15 + S.levelDef.id * 8 + S.starCount * 8 + Math.floor(S.score / 80) : 0;
    const earned = S.gold + clearBonus;
    S.clearBonus = clearBonus;
    S.earnedSalary = earned;
    SAVE.salary += earned;
    if (win) {
      SAVE.stars[S.levelId] = Math.max(SAVE.stars[S.levelId] || 0, S.starCount);
      SAVE.unlocked = Math.max(SAVE.unlocked, Math.min(LEVELS.length, S.levelId + 1));
      const gain = S.starCount >= 3 ? 2 : 1;
      SAVE.supply = Math.min(5, (SAVE.supply || 0) + gain);
      S.supplyGain = gain;
      grantLevelCarry();
    }
    saveSave();
  }

  function landMosquito(m) {
    if (m.type === 'bomb') {
      burst(m.x, L.biteY, 20, '#ff8b7d', 3);
      addRing(m.x, L.biteY, '#ff8b7d', 12, 320, 0.4);
      biteLine(1);
      if (S.mode !== 'playing') return;
    }
    if (!m.breeder) {
      biteLine(m.bite);
      addFloat(clamp(m.x, OX + 34, OX + VW - 34), L.biteY - 6, '叮!', '#ff8b7d', 12);
      return;
    }
    const cell = emptyCellNear(m.x);
    if (!cell) {
      biteLine(m.bite);
      if (!S.nestFullHintShown) {
        S.nestFullHintShown = true;
        toast('棋盘已满 · 筑巢蚊改为叮咬', 1.8);
      }
      return;
    }
    const hp = (NEST_HP_BASE + S.progress * 14) * (m.type === 'tank' || m.type === 'bomb' ? 1.25 : 1);
    const nest = makeNest(cell.c, cell.r, hp, NEST_BREED_LIMIT, m.type);
    S.nests.push(nest);
    const q = cellRect(cell.c, cell.r);
    addFloat(clamp(q.x + q.w / 2, OX + 30, OX + VW - 30), q.y + q.h / 2 - q.h * 0.46, '筑巢 · 繁衍中', '#ffb26b', 11);
    addRing(q.x + q.w / 2, q.y + q.h / 2, '#ffb26b', 8, 180, 0.4);
    AudioFX.nest();
    S.shake = Math.max(S.shake, 0.35);
    buzz(18);
    if (!S.nestHintShown) {
      S.nestHintShown = true;
      toast('点蚊巢直接手拍 · 倒计时满会繁衍占格', 3.0);
    }
  }

  function adjacentFreeCell(n) {
    const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    for (const [dc, dr] of dirs) {
      const c = n.col + dc;
      const r = n.row + dr;
      if (c < 0 || c >= COLS || r < 0 || r >= S.rows) continue;
      if (footprintFits(c, r, 1)) return { c, r };
    }
    return null;
  }

  function breedNest(n) {
    if (!S.nests.includes(n) || n.breedLeft <= 0) return;
    const cell = adjacentFreeCell(n);
    if (!cell) {
      n.breedT = NEST_RETRY_TIME;
      n.flash = 1;
      const q = cellRect(n.col, n.row);
      addFloat(q.x + q.w / 2, q.y + q.h / 2 - q.h * 0.35, '无空位 · 叮!', '#ff6b5e', 10);
      biteLine(1);
      return;
    }
    n.breedLeft -= 1;
    const hp = Math.max(8, n.maxHp * 0.7);
    const child = makeNest(cell.c, cell.r, hp, 0, n.kind);
    child.gen = n.gen + 1;
    S.nests.push(child);
    const q = cellRect(cell.c, cell.r);
    burst(q.x + q.w / 2, q.y + q.h / 2, 10, '#ffb26b', 2);
    addRing(q.x + q.w / 2, q.y + q.h / 2, '#ffb26b', 6, 160, 0.36);
    addFloat(q.x + q.w / 2, q.y + q.h / 2 - q.h * 0.3, '繁衍 +1格', '#ffb26b', 11);
    AudioFX.nest();
    S.shake = Math.max(S.shake, 0.22);
    buzz(10);
    n.flash = 1;
  }

  function spawnUpdate(dt) {
    const def = S.levelDef;
    if (S.spawned < def.quota) {
      S.spawnTimer -= dt;
      if (S.spawnTimer <= 0) {
        const ok = spawnMosquito();
        S.spawnTimer = ok
          ? lerp(def.spawn[0], def.spawn[1], S.progress) * rand(0.85, 1.2)
          : 0.35;
      }
      return;
    }
    if (def.boss && !S.bossSpawned) {
      if (S.bossWarnT === 0) {
        S.bossWarnT = 2.4;
        toast('蚊后即将降临 · 准备迎战', 2.2);
        addFloat(OX + VW / 2, L.fieldTop + 54, '警告 · 大型生命反应', '#ff8b7d', 14);
        S.screenFlash = Math.max(S.screenFlash, 0.35);
        AudioFX.fail();
      }
      S.bossWarnT = Math.max(0, S.bossWarnT - dt);
      if (S.bossWarnT <= 0) spawnMosquito('boss', { force: true, diff: 1 });
      return;
    }
    if (S.boss && S.boss.hp > 0) {
      if (S.bossPhase === 'assault') return;
      const adds = S.mosquitos.filter((o) => o !== S.boss && o.hp > 0);
      if (adds.length === 0 && S.bossWaves > 0) {
        if (S.bossChargeT === 0) {
          addFloat(S.boss.x, S.boss.y + 34, '破绽', '#ffe08a', 12);
          addRing(S.boss.x, S.boss.y, '#ffe08a', 8, 200, 0.35);
        }
        S.bossChargeT += dt;
        if (S.bossWaves >= BOSS_WAVES) {
          if (S.bossChargeT >= 1.2) beginBossAssault();
          return;
        }
        if (S.bossChargeT >= 1.7) {
          S.bossChargeT = 0;
          summonBossWave();
        }
        return;
      }
      S.bossChargeT = 0;
      if (S.bossWaves > 0) return;
      S.bossAddT -= dt;
      if (S.bossAddT > 0) return;
      summonBossWave();
    }
  }

  function summonBossWave() {
    if (!S.boss || S.bossPhase !== 'summon') return;
    const bx = S.boss.x;
    const by = S.boss.y;
    S.bossAddT = 5.2;
    S.bossWaves += 1;
    for (let i = 0; i < 2; i += 1) {
      const mx = clamp(bx + (i === 0 ? -18 : 18), OX + 20, OX + VW - 20);
      const my = by + 22;
      spawnMosquito('mini', { force: true, diff: 1, x: mx, y: my, target: mx });
      addArc([{ x: bx, y: by }, { x: mx, y: my + 6 }], '#ffb35c', 0.38);
    }
    addFloat(bx, by + 42, '蚊后号令', '#ffb35c', 12);
    addRing(bx, by, '#ffb35c', 10, 240, 0.45);
    S.shake = Math.max(S.shake, 0.2);
  }

  function beginBossAssault() {
    if (!S.boss || S.bossPhase === 'assault') return;
    S.bossPhase = 'assault';
    S.bossChargeT = 0;
    const b = S.boss;
    b.retreatT = 0;
    b.baseX = b.x;
    b.targetX = clamp(b.x, OX + b.r + 6, OX + VW - b.r - 6);
    b.spawnPop = 1;
    toast('小兵已清 · 蚊后亲征', 2.2);
    addFloat(b.x, b.y + 40, '亲征!', '#ff6b5e', 16);
    addRing(b.x, b.y, '#ff6b5e', 18, 480, 0.7);
    S.screenFlash = Math.max(S.screenFlash, 0.5);
    S.shake = Math.max(S.shake, 0.85);
    AudioFX.fail();
  }

  function updateStamina(dt) {
    const p = clamp(S.spawned / S.levelDef.quota, 0, 1);
    const regen = S.staminaRegen * (1.2 - 0.8 * p);
    S.stamina = Math.min(S.staminaMax, S.stamina + dt * regen);
    S.produceCd = Math.max(0, S.produceCd - dt);
    S.adCd = Math.max(0, (S.adCd || 0) - dt);
    S.rescueCd = Math.max(0, (S.rescueCd || 0) - dt);
  }

  function updateCombo(dt) {
    if (S.comboT <= 0) return;
    S.comboT = Math.max(0, S.comboT - dt);
    if (S.comboT === 0) S.combo = 0;
  }

  function activeFamilies() {
    const lv = S.levelDef.families;
    const on = lv.filter((f) => SAVE.lines[f] !== false);
    return on.length ? on : [lv[0]];
  }

  function nextProduceFamily() {
    const fams = activeFamilies();
    if (!fams.includes(S.producer.family)) S.producer.family = fams[0];
    const pool = fams.filter((f) => f !== S.producer.family);
    return pool.length ? pickWeightedFamily(pool) : fams[0];
  }

  function workTier2Chance() {
    return S.workLevel <= 1 ? 0 : Math.min(0.15, (S.workLevel - 1) * 0.04);
  }

  function produceItem(manual) {
    if (freeCount() <= 0) return false;
    const cell = nearestEmptyCell(S.producer.col, S.producer.row);
    if (!cell) return false;
    const fams = activeFamilies();
    const family = fams.includes(S.producer.family) ? S.producer.family : fams[0];
    const tier = Math.random() < workTier2Chance() ? 2 : 1;
    const id = toolIdFor(family, tier);
    const def = TOOLS[id];
    const it = addItem(id, cell.c, cell.r);
    it.pop = 0.5;
    const q = cellRect(cell.c, cell.r);
    burst(q.x + q.w / 2, q.y + q.h / 2, manual ? 8 : 5, def.color, 1.6);
    addRing(q.x + q.w / 2, q.y + q.h / 2, def.color, 4, 120, 0.3);
    S.producer.pulse = 1;
    S.producer.family = nextProduceFamily();
    return true;
  }

  function autoProduceInterval() {
    const work = 1 - (S.workLevel - 1) * 0.06;
    const meta = 1 - SAVE.upgrades.speed * 0.08;
    return AUTO_PRODUCE * Math.max(0.55, work * meta);
  }

  function updateAuto(dt) {
    if (!S.autoUnlocked) return;
    S.autoT -= dt;
    if (S.autoT > 0) return;
    if (S.stamina < PRODUCE_COST) {
      S.autoT = 1.2;
      return;
    }
    if (produceItem(false)) {
      S.stamina -= PRODUCE_COST;
      S.autoT = autoProduceInterval();
      S.produced += 1;
      AudioFX.produce();
      buzz(3);
    } else {
      S.autoT = 0.8;
    }
  }

  function updateTap(dt) {
    for (const it of S.items) {
      it.appear = Math.min(1, it.appear + dt * 4.5);
      if (it.pop > 0) it.pop = Math.max(0, it.pop - dt * 3.2);
    }
  }

  function updateNests(dt) {
    for (const n of [...S.nests]) {
      if (n.flash > 0) n.flash = Math.max(0, n.flash - dt * 5);
      if (n.pauseT > 0) {
        n.pauseT = Math.max(0, n.pauseT - dt);
        continue;
      }
      if (n.breedLeft <= 0) continue;
      n.breedT -= dt;
      if (n.breedT <= 0) breedNest(n);
    }
  }

  function updateZones(dt) {
    for (const z of S.zones) {
      z.life -= dt;
      z.tick -= dt;
      if (z.tick <= 0) {
        z.tick = 0.22;
        for (const m of S.mosquitos) {
          if (m.hp > 0 && dist2(m.x, m.y, z.x, z.y) < (z.r + m.r) ** 2) {
            damageMosquito(m, z.dps * 0.22);
            if (z.slow) {
              m.slowT = Math.max(m.slowT, 0.2);
              m.slowMul = z.slow;
            }
          }
        }
      }
    }
    S.zones = S.zones.filter((z) => z.life > 0);
  }

  function updateLaneFx(dt) {
    for (const z of S.laneFx) {
      z.life -= dt;
      z.tick -= dt;
      if (z.tick <= 0) {
        z.tick = 0.22;
        for (const m of S.mosquitos) {
          if (m.hp <= 0 || !inLane(m, z.lane, m.r * 0.12)) continue;
          damageMosquito(m, z.dps * 0.22);
          if (z.slow) {
            m.slowT = Math.max(m.slowT, 0.2);
            m.slowMul = z.slow;
          }
        }
      }
    }
    S.laneFx = S.laneFx.filter((z) => z.life > 0);
  }

  function updateTurrets(dt) {
    for (const t of S.turrets) {
      t.t -= dt;
      t.flash = Math.max(0, t.flash - dt * 5);
      t.strike = Math.max(0, (t.strike || 0) - dt * 3.8);
      if (t.t <= 0) {
        expireTurret(t);
        continue;
      }
      t.fireT -= dt;
      if (t.fireT <= 0) fireTurret(t);
    }
    S.turrets = S.turrets.filter((t) => t.t > 0);
  }

  function expireTurret(t) {
    const def = TOOLS[t.level];
    const td = TURRET[t.level];
    if (!def || !td) return;
    const x = laneCenter(t.lane);
    const topTier = def.tier >= 4;
    if (td.kind === 'burst') {
      if (topTier) {
        const list = S.mosquitos.filter((m) => m.hp > 0);
        if (!list.length) {
          addRing(x, L.biteY - 16, def.color, 8, 200, 0.35);
          return;
        }
        for (const m of list) {
          damageMosquito(m, 18);
          burst(m.x, m.y, 7, def.color, 2.2);
        }
        for (let l = 0; l < COLS; l += 1) {
          const lx = laneCenter(l);
          addBeam(lx, L.laneW * 0.96, def.color, 0.55);
          addRing(lx, L.biteY - 18, def.color, 12, 420, 0.55);
          addStrike(
            { x: lx + rand(-L.laneW * 0.3, L.laneW * 0.3), y: L.fieldTop - 8 },
            { x: lx + rand(-L.laneW * 0.32, L.laneW * 0.32), y: L.biteY - 24 },
            t.level
          );
        }
        addFloat(OX + VW / 2, L.fieldTop + 42, '过载 · 全屏清屏', def.color, 16);
        addRing(OX + VW / 2, L.biteY - 18, def.color, 16, 520, 0.6);
        addRing(OX + VW / 2, L.biteY - 18, def.color, 34, 720, 0.72);
        S.storm = Math.max(S.storm, 1.05);
        S.stormColor = def.color;
        S.screenFlash = Math.max(S.screenFlash, 0.5);
        S.shake = Math.max(S.shake, 1.0);
        AudioFX.fail();
        return;
      }
      for (const m of laneThreats(t.lane)) {
        damageMosquito(m, 16);
        burst(m.x, m.y, 6, def.color, 2.0);
      }
      for (const l of lanesAround(t.lane, 1)) {
        if (l === t.lane) continue;
        for (const m of laneThreats(l)) damageMosquito(m, 8);
      }
      addBeam(x, L.laneW * 0.94, def.color, 0.4);
      addFloat(x, L.fieldTop + 42, '电弧收束 · 三列', def.color, 13);
      addRing(x, L.biteY - 18, def.color, 12, 360, 0.45);
      S.screenFlash = Math.max(S.screenFlash, 0.12);
      S.shake = Math.max(S.shake, 0.35);
      AudioFX.zap();
      return;
    }
    if (!topTier) {
      for (const l of lanesAround(t.lane, 1)) {
        applyControl(def, l);
        addLaneFx(l, 1.7, 0, def.color, def.slowMul);
      }
      addFloat(x, L.fieldTop + 42, '蚊香余烬 · 三列迟滞', def.color, 13);
      addRing(x, L.biteY - 18, def.color, 11, 320, 0.45);
      S.screenFlash = Math.max(S.screenFlash, 0.12);
      S.shake = Math.max(S.shake, 0.3);
      AudioFX.ui();
      return;
    }
    for (const m of S.mosquitos) {
      if (m.hp <= 0) continue;
      m.slowT = Math.max(m.slowT, def.slowT || 0);
      m.slowMul = Math.min(m.slowMul || 1, def.slowMul || 0.6);
      m.vulnT = Math.max(m.vulnT, def.vulnT || 0);
      m.vulnMul = Math.max(m.vulnMul || 1, def.vulnMul || 1);
      m.poisonT = Math.max(m.poisonT || 0, def.slowT || 4);
      m.poisonDps = Math.max(m.poisonDps || 0, def.poison || 0);
    }
    for (let l = 0; l < COLS; l += 1) {
      addLaneFx(l, 1.8, 0, def.color, def.slowMul);
      const lx = laneCenter(l);
      addBeam(lx, L.laneW * 0.92, def.color, 0.45);
      addRing(lx, L.biteY - 16, def.color, 10, 380, 0.5);
      addArc(
        [{ x, y: L.biteY - 24 }, { x: lx, y: L.fieldTop + 60 }],
        def.color,
        0.55
      );
    }
    addFloat(OX + VW / 2, L.fieldTop + 42, '蚊香风暴 · 全场封锁', def.color, 16);
    addRing(OX + VW / 2, L.biteY - 18, def.color, 18, 480, 0.62);
    addRing(OX + VW / 2, L.biteY - 18, def.color, 38, 680, 0.78);
    S.storm = Math.max(S.storm, 1.05);
    S.stormColor = def.color;
    S.screenFlash = Math.max(S.screenFlash, 0.3);
    S.shake = Math.max(S.shake, 0.55);
    AudioFX.ui();
  }

  function fireTopTurret(t, def, td, x, y) {
    let hits = 0;
    if (td.kind === 'control') {
      for (let l = 0; l < COLS; l += 1) {
        const m = laneThreat(l);
        if (m) {
          const tx = clamp(
            x + (l - t.lane) * L.laneW * 0.6 + rand(-14, 14),
            OX + m.r + 6,
            OX + VW - m.r - 6
          );
          m.targetX = tx;
          addArc([{ x: m.x, y: m.y }, { x: tx, y: m.y }], def.color, 0.4);
        }
        hits += applyControl(def, l);
        addLaneFx(l, 1.6, 0, def.color, def.slowMul);
        addBeam(laneCenter(l), L.laneW * 0.9, def.color, 0.34);
      }
      if (!hits) {
        t.idleShots = (t.idleShots || 0) + 1;
        if (t.idleShots % 3 === 1) addFloat(x, y - 4, '空', '#9c8a73', 9);
        return;
      }
      t.idleShots = 0;
      addRing(OX + VW / 2, L.biteY - 16, def.color, 18, 520, 0.55);
      addFloat(OX + VW / 2, L.fieldTop + 38, '全场迟滞 ×' + hits, def.color, 13);
      S.storm = Math.max(S.storm, 0.65);
      S.stormColor = def.color;
      S.screenFlash = Math.max(S.screenFlash, 0.14);
      S.shake = Math.max(S.shake, 0.4);
      AudioFX.ui();
      return;
    }

    for (let l = 0; l < COLS; l += 1) {
      const list = laneThreats(l);
      if (!list.length) continue;
      for (const m of list) {
        damageMosquito(m, td.dmg);
        burst(m.x, m.y, 8, def.color, 2.3);
        hits += 1;
      }
      addBeam(laneCenter(l), L.laneW * 0.94, def.color, 0.34);
      addRing(laneCenter(l), L.biteY - 16, def.color, 9, 300, 0.4);
    }
    if (!hits) {
      t.idleShots = (t.idleShots || 0) + 1;
      if (t.idleShots % 3 === 1) addFloat(x, y - 4, '空', '#9c8a73', 9);
      return;
    }
    t.idleShots = 0;
    addRing(OX + VW / 2, L.biteY - 18, def.color, 20, 560, 0.6);
    addFloat(OX + VW / 2, L.fieldTop + 38, '全屏雷击 ×' + hits, def.color, 14);
    S.storm = Math.max(S.storm, 0.55);
    S.stormColor = def.color;
    S.screenFlash = Math.max(S.screenFlash, 0.26);
    S.shake = Math.max(S.shake, 0.6);
    AudioFX.zap();
  }

  function fireTurret(t) {
    const def = TOOLS[t.level];
    const td = TURRET[t.level];
    if (!def || !td) return;
    const lane = t.lane;
    const x = laneCenter(lane);
    const y = L.biteY - 17;
    t.fireT = td.interval;
    t.flash = 1;
    t.strike = 1;

    if (def.tier >= 4) {
      fireTopTurret(t, def, td, x, y);
      return;
    }

    if (td.kind === 'control') {
      let pulled = 0;
      for (const l of lanesAround(lane, 1)) {
        if (l === lane) continue;
        const m = laneThreat(l);
        if (!m) continue;
        m.targetX = clamp(x + rand(-16, 16), OX + m.r + 6, OX + VW - m.r - 6);
        addArc([{ x: m.x, y: m.y }, { x, y: m.y }], def.color, 0.36);
        pulled += 1;
      }
      let hit = 0;
      for (const l of lanesAround(lane, 1)) hit += applyControl(def, l);
      addLaneFx(lane, 1.4, 0, def.color, def.slowMul);
      if (pulled) addFloat(x, L.fieldTop + 38, '聚蚊 ×' + pulled, def.color, 10);
      if (!hit) {
        t.idleShots = (t.idleShots || 0) + 1;
        if (t.idleShots % 3 === 1) addFloat(x, y - 4, '空', '#9c8a73', 9);
        return;
      }
      t.idleShots = 0;
      addRing(x, L.biteY - 20, def.color, 5, 120, 0.3);
      return;
    }

    const list = laneThreats(lane);
    const side = [];
    for (const l of lanesAround(lane, 1)) {
      if (l === lane) continue;
      for (const m of laneThreats(l)) side.push(m);
    }
    if (!list.length && !side.length) {
      t.idleShots = (t.idleShots || 0) + 1;
      if (t.idleShots % 3 === 1) addFloat(x, y - 4, '空', '#9c8a73', 9);
      return;
    }
    t.idleShots = 0;
    addBeam(x, L.laneW * 0.94, def.color, 0.32);
    for (const m of list) {
      damageMosquito(m, td.dmg);
      burst(m.x, m.y, 7, def.color, 2.1);
    }
    let sideHits = 0;
    for (const m of side) {
      damageMosquito(m, Math.round(td.dmg * td.splash));
      sideHits += 1;
    }
    if (list.length) addFloat(x, L.fieldTop + 38, '贯穿 ×' + list.length, def.color, 10);
    if (sideHits) addFloat(x, L.fieldTop + 56, '溅射 ×' + sideHits, def.color, 9);
    S.shake = Math.max(S.shake, 0.3);
    AudioFX.zap();
  }

  function deployTurret(it, origin, laneOverride) {
    const level = it.level;
    const lane = laneOverride == null ? it.col : laneOverride;
    const def = TOOLS[level];
    const td = TURRET[level];
    if (!it.virtual) removeItem(it);
    S.drag = null;
    S.tapPending = null;
    S.lastTap = null;
    S.attacks += 1;
    S.score += def.tier * 10;
    S.maxTier = Math.max(S.maxTier, def.tier);
    if (S.turrets.length >= MAX_TURRETS) {
      const old = S.turrets.shift();
      addFloat(laneCenter(old.lane), L.biteY - 34, '旧炮台撤下', '#ffb26b', 10);
    }
    S.turrets.push({
      id: S.nextTurretId++,
      lane,
      level,
      t: td.dur,
      maxT: td.dur,
      fireT: 0.28,
      flash: 0,
      strike: 0.7,
      pop: 1,
    });

    const lx = laneCenter(lane);
    const ly = L.biteY - 14;
    const topTier = def.tier >= 4;
    if (topTier) {
      for (let l = 0; l < COLS; l += 1) addBeam(laneCenter(l), L.laneW * 0.94, def.color, 0.55);
      addRing(OX + VW / 2, ly, def.color, 22, 560, 0.62);
      addRing(OX + VW / 2, ly, def.color, 42, 760, 0.78);
      S.storm = Math.max(S.storm, 0.95);
      S.stormColor = def.color;
      S.screenFlash = Math.max(S.screenFlash, 0.4);
      S.shake = Math.max(S.shake, 0.85);
    } else {
      addBeam(lx, L.laneW * 0.9, def.color, 0.5);
      addRing(lx, ly, def.color, 8, 260, 0.4);
      S.screenFlash = Math.max(S.screenFlash, 0.24);
      S.shake = Math.max(S.shake, 0.55);
    }
    addFloat(topTier ? OX + VW / 2 : lx, L.fieldTop + 30, td.label + ' ' + td.dur + 's', def.color, topTier ? 13 : 11);
    burst(lx, ly, 14, def.color, 2.6);
    if (topTier) addFloat(OX + VW / 2, L.fieldTop + 48, '四阶 · 全场覆盖', '#ffd166', 11);
    toast(td.label + '启动 · ' + td.tip, 1.5);
    AudioFX.bigMerge();
    AudioFX.attack(level);
    buzz(18);
  }

  function updateBlasts(dt) {
    for (const b of S.blasts) {
      if (b.delay > 0) {
        b.delay -= dt;
        const pull = dt * 40;
        for (const m of S.mosquitos) {
          if (m.hp <= 0) continue;
          const dx = b.x - m.x;
          const dy = b.y - m.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < b.r * 2.2) {
            m.baseX += (dx / d) * pull;
            m.targetX = clamp(m.baseX, OX + m.r + 6, OX + VW - m.r - 6);
            m.y = Math.max(L.fieldTop + m.r, m.y + (dy / d) * pull);
          }
        }
        if (b.delay <= 0) {
          b.life = 0.45;
          for (const m of S.mosquitos) {
            if (m.hp > 0 && dist2(m.x, m.y, b.x, b.y) < (b.r + m.r) ** 2) {
              damageMosquito(m, b.dmg);
            }
          }
          burst(b.x, b.y, 18, b.color, 3);
          S.shake = Math.max(S.shake, 0.5);
          AudioFX.hit();
        }
      } else {
        b.life -= dt;
      }
    }
    S.blasts = S.blasts.filter((b) => b.delay > 0 || b.life > 0);
  }

  function updateAttackFx(dt) {
    for (const a of S.arcs) a.life -= dt;
    S.arcs = S.arcs.filter((a) => a.life > 0);
    for (const b of S.beams) b.life -= dt;
    S.beams = S.beams.filter((b) => b.life > 0);
    for (const s of S.strikes) s.life -= dt;
    S.strikes = S.strikes.filter((s) => s.life > 0);
    S.screenFlash = Math.max(0, S.screenFlash - dt * 2.2);
    S.storm = Math.max(0, S.storm - dt * 1.4);
    S.fullFlash = Math.max(0, S.fullFlash - dt * 2);
    S.staminaFlash = Math.max(0, S.staminaFlash - dt * 2);
    S.goldPulse = Math.max(0, S.goldPulse - dt * 2.5);
    S.producer.pulse = Math.max(0, S.producer.pulse - dt * 4);
  }

  function updateMosquitos(dt) {
    const drift = Math.min(1, dt * 1.4);
    for (const m of S.mosquitos) {
      let mul = 1;
      if (m.slowT > 0) {
        m.slowT = Math.max(0, m.slowT - dt);
        mul = m.slowMul || 0.6;
      }
      if (m.vulnT > 0) m.vulnT = Math.max(0, m.vulnT - dt);
      if (m.poisonT > 0) {
        m.poisonT = Math.max(0, m.poisonT - dt);
        m.poisonAcc += dt * (m.poisonDps || 0);
        while (m.poisonAcc >= 1 && m.hp > 0) {
          m.poisonAcc -= 1;
          damageMosquito(m, 1);
        }
        if (m.poisonT <= 0) m.poisonAcc = 0;
        if (m.hp <= 0) continue;
      }
      let dir = 1;
      if (m.reverseT > 0) {
        m.reverseT = Math.max(0, m.reverseT - dt);
        dir = -1.35;
      }
      m.prevX = m.x;
      if (m.boss && S.bossPhase !== 'assault') {
        const anchorY = L.fieldTop + 58 + Math.sin(S.elapsed * 1.3 + m.phase) * 5;
        m.y += (anchorY - m.y) * Math.min(1, dt * 4);
        m.targetX = OX + VW / 2;
      } else if (m.boss && m.retreatT > 0) {
        m.retreatT = Math.max(0, m.retreatT - dt);
        m.y += (L.fieldTop + 26 - m.y) * Math.min(1, dt * 6);
      } else {
        m.y += m.vy * mul * dir * dt;
      }
      if (dir < 0 && m.y < L.fieldTop + 8) {
        m.y = L.fieldTop + 8;
        m.reverseT = 0;
      }
      m.baseX += (m.targetX - m.baseX) * drift;
      const sway = Math.sin(S.elapsed * m.swaySpeed + m.phase);
      m.x = clamp(m.baseX + sway * m.amp, OX + m.r + 6, OX + VW - m.r - 6);
      m.vx = dt > 0 ? (m.x - m.prevX) / dt : 0;
      if (m.vx > 14) m.facing = 1;
      else if (m.vx < -14) m.facing = -1;
      m.wingPhase += dt * m.wingSpeed;
      if (m.type === 'fast' || m.type === 'mini') {
        m.trailT -= dt;
        if (m.trailT <= 0) {
          m.trailT = 0.05;
          m.trail.push({ x: m.x, y: m.y, f: m.facing });
          if (m.trail.length > 5) m.trail.shift();
        }
      }
      if (m.flash > 0) m.flash = Math.max(0, m.flash - dt * 6);
      if (m.spawnPop > 0) m.spawnPop = Math.max(0, m.spawnPop - dt * 4.5);
      if (m.y >= L.biteY) {
        if (m.boss) {
          m.y = L.fieldTop + 26;
          m.x = OX + VW / 2;
          m.baseX = m.x;
          m.targetX = m.x;
          m.spawnPop = 1;
          m.retreatT = 1.3;
          m.slowT = 0;
          m.poisonT = 0;
          m.reverseT = 0;
          biteLine(m.bite);
          addFloat(m.x, L.biteY - 18, '蚊后重击!', '#ff6b5e', 17);
          addRing(m.x, L.biteY, '#ff6b5e', 18, 460, 0.55);
          S.shake = Math.max(S.shake, 0.9);
          if (S.mode !== 'playing') return;
        } else {
          m.dead = true;
          landMosquito(m);
          burst(m.x, L.biteY, 12, '#ff6b5e', 2.4);
        }
      }
    }
    S.mosquitos = S.mosquitos.filter((m) => !m.dead && m.hp > 0);
  }

  function updateSplits(dt) {
    if (S.mode !== 'playing') return;
    for (const m of [...S.mosquitos]) {
      if (m.type !== 'split' || m.hp <= 0 || m.splitT <= 0) continue;
      m.splitT -= dt;
      if (m.splitT > 0) continue;
      if (m.y > L.biteY - 34) {
        m.splitT = 1.2;
        continue;
      }
      if (S.mosquitos.length >= 9) {
        m.splitT = 1.5;
        continue;
      }
      m.dead = true;
      m.hp = 0;
      addFloat(m.x, m.y - 24, '分裂!', '#8fd3c7', 13);
      burst(m.x, m.y, 16, '#8fd3c7', 2.6);
      addRing(m.x, m.y, '#8fd3c7', 6, 230, 0.42);
      for (const off of [-16, 16]) {
        S.mosquitos.push(
          makeMosquito('mini', clamp(m.x + off, OX + 16, OX + VW - 16), m.y + 4, { scale: 0.92 })
        );
      }
    }
    S.mosquitos = S.mosquitos.filter((m) => !m.dead && m.hp > 0);
  }

  function updateFx(dt) {
    for (const p of S.parts) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.g || 0) * dt;
      p.vx *= 0.985;
      p.vy *= 0.985;
    }
    S.parts = S.parts.filter((p) => p.life > 0);

    for (const r of S.rings) {
      r.life -= dt;
      r.r += r.speed * dt;
    }
    S.rings = S.rings.filter((r) => r.life > 0);

    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 2.6);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 2.2);
    if (S.lifePulse > 0) S.lifePulse = Math.max(0, S.lifePulse - dt * 3.2);

    for (const t of S.toasts) t.t += dt;
    S.toasts = S.toasts.filter((t) => t.t < t.dur);

    for (const f of S.floats) {
      f.life -= dt;
      f.y -= 28 * dt;
    }
    S.floats = S.floats.filter((f) => f.life > 0);

    for (const d of S.drops) d.t += dt;
    S.drops = S.drops.filter((d) => d.t < d.dur);

    for (const n of S.sealed) {
      if (n.flash > 0) n.flash = Math.max(0, n.flash - dt * 5);
    }
  }

  function update(dt) {
    if (S.mode === 'ad') {
      updateAttackFx(dt);
      updateFx(dt);
      S.adT = Math.max(0, S.adT - dt);
      if (S.adT <= 0) finishAd();
      return;
    }
    if (S.mode !== 'playing') {
      updateAttackFx(dt);
      updateFx(dt);
      return;
    }

    S.elapsed += dt;
    if (S.time > 0) S.time = Math.max(0, S.time - dt);

    updateStamina(dt);
    updateCombo(dt);
    updateAuto(dt);
    updateTap(dt);
    updateAdOffer();
    updateBubbleShop(dt);
    updateTempRow(dt);
    spawnUpdate(dt);
    updateNests(dt);
    updateTurrets(dt);
    updateLaneFx(dt);
    updateZones(dt);
    updateBlasts(dt);
    updateMosquitos(dt);
    updateSplits(dt);
    checkObjective();
    updateAttackFx(dt);
    updateFx(dt);
  }

  function checkObjective() {
    if (S.mode !== 'playing' || S.runFinished) return;
    const def = S.levelDef;
    if (S.spawned < def.quota) return;
    if (def.boss && (!S.bossSpawned || !S.bossKilled)) return;
    if (S.mosquitos.some((m) => m.hp > 0)) return;
    if (S.nests.length > 0) return;
    S.mode = 'win';
    S.drag = null;
    S.tapPending = null;
    S.lastTap = null;
    S.airdropDrag = null;
    finishRun();
    AudioFX.win();
    toast('区域清剿完成', 2.2);
  }

  function removeItem(it) {
    S.items = S.items.filter((x) => x !== it);
    if (S.tapPending && S.tapPending.it === it) S.tapPending = null;
    if (S.drag && S.drag.it === it) S.drag = null;
  }

  function unlockWeb(blocker, it) {
    if (!blocker || blocker.type !== 'web' || !blocker.tool) return false;
    if (it.coin || it.blood || it.level !== blocker.tool) return false;
    S.blockers = S.blockers.filter((b) => b !== blocker);
    const hidden = addItem(blocker.tool, blocker.col, blocker.row);
    hidden.appear = 1;
    if (!performMerge(it, hidden)) {
      removeItem(hidden);
      S.blockers.push(blocker);
      it.pop = 0.4;
      return false;
    }
    const q = cellRect(blocker.col, blocker.row);
    addRing(q.x + q.w / 2, q.y + q.h / 2, '#f0f4f8', 7, 230, 0.38);
    addFloat(q.x + q.w / 2, q.y + q.h / 2 - 16, '蛛网解除', '#e8eef4', 12);
    return true;
  }

  function itemKind(it) {
    if (!it) return 'tool';
    return it.coin ? 'coin' : it.blood ? 'blood' : 'tool';
  }

  function performMerge(src, dst) {
    if (!src || !dst || src === dst || src.level !== dst.level) return false;
    if (itemKind(src) !== itemKind(dst)) return false;

    if (dst.coin) {
      if (dst.level >= 3) {
        toast('金币已到最高阶', 1.2);
        return false;
      }
      dst.value = (src.value || 0) + (dst.value || 0) + 1;
      dst.level += 1;
      dst.pop = 1;
      dst.appear = 1;
      S.merges += 1;
      S.score += dst.level * 10;
      S.stamina = Math.min(S.staminaMax, S.stamina + 0.4);
      removeItem(src);
      const center = itemCenter(dst);
      addFloat(center.x, center.y - 20, '价值 ' + dst.value, '#ffd166', 13);
      addRing(center.x, center.y, '#ffd166', 6, 180, 0.32);
      burst(center.x, center.y, 14, '#ffd166', 2.4);
      toast(COINS[dst.level].name + ' · 点按收割', 1.3);
      S.shake = Math.max(S.shake, 0.18);
      AudioFX.merge();
      return true;
    }

    if (dst.blood) {
      if (dst.level >= 3) {
        toast('血包已到最高阶', 1.2);
        return false;
      }
      const info = BLOODS[dst.level + 1];
      const mergedHeal = (src.heal || BLOODS[dst.level].heal) + (dst.heal || BLOODS[dst.level].heal) + 1;
      dst.level += 1;
      dst.heal = mergedHeal;
      dst.pop = 1;
      dst.appear = 1;
      S.merges += 1;
      S.score += dst.level * 10;
      S.stamina = Math.min(S.staminaMax, S.stamina + 0.4);
      removeItem(src);
      const center = itemCenter(dst);
      addFloat(center.x, center.y - 20, '回复 ' + mergedHeal, '#ff8fa3', 13);
      addRing(center.x, center.y, info.color, 6, 180, 0.32);
      burst(center.x, center.y, 14, info.color, 2.4);
      toast(info.name + ' · 点按回血', 1.3);
      S.shake = Math.max(S.shake, 0.18);
      AudioFX.merge();
      return true;
    }

    if (toolTier(dst.level) >= MAX_TIER) return false;
    S.tapPending = null;
    S.lastTap = null;

    const newTier = toolTier(dst.level) + 1;
    const newLevel = toolIdFor(TOOLS[dst.level].family, newTier);
    const newSize = itemSize(newLevel);
    const grew = newSize !== (dst.size || 1);
    const growth = planMergeGrowth(dst, src, newSize);
    if (!growth) {
      toast('升阶需要本列 ' + newSize + ' 格 · 先清空间', 1.5);
      AudioFX.deny();
      S.shake = Math.max(S.shake, 0.12);
      return false;
    }
    const newRow = growth.row;
    for (const p of growth.pushes) {
      p.it.col = p.col;
      p.it.row = p.row;
      p.it.pop = 0.5;
      const pq = cellRect(p.col, p.row);
      addFloat(pq.x + pq.w / 2, pq.y + pq.h / 2 - 10, '顶位', '#8fd3c7', 11);
    }

    dst.level = newLevel;
    dst.row = newRow;
    dst.size = newSize;
    dst.pop = 1;
    dst.appear = 1;
    S.merges += 1;
    S.maxTier = Math.max(S.maxTier, newTier);
    S.score += newTier * 10;
    S.stamina = Math.min(S.staminaMax, S.stamina + 0.4);
    removeItem(src);
    const center = itemCenter(dst);
    const def = TOOLS[dst.level];
    toast(
      def.tier >= 4
        ? def.name + ' · 点按部署四阶塔'
        : def.tier >= 3
          ? def.name + ' · 点按部署自动塔'
          : def.name + ' · 点按' + def.atk,
      1.4
    );
    addFloat(center.x, center.y - 20, 'T' + newTier, def.color, 13);
    if (grew) addFloat(center.x, center.y - 4, '占 ' + newSize + ' 格', '#ffd166', 12);
    addRing(center.x, center.y, def.color, 6, 180, 0.32);
    S.shake = Math.max(S.shake, 0.22);
    AudioFX.merge();
    burst(center.x, center.y, 14, def.color, 2.4);
    buzz(12);
    if (newTier >= 3) {
      const dmg = 4 + newTier * 2;
      for (const m of [...S.mosquitos]) if (m.hp > 0) damageMosquito(m, dmg);
      addFloat(center.x, center.y - 16, '合成冲击', def.color, 13);
      addRing(center.x, L.biteY, def.color, 12, 420, 0.45);
      S.shake = Math.max(S.shake, 0.6);
      AudioFX.bigMerge();
    }
    return true;
  }

  function rectsOverlap(c1, r1, s1, c2, r2, s2) {
    return c1 === c2 && !(r1 + s1 <= r2 || r2 + s2 <= r1);
  }

  function rowCovers(row, size, target) {
    return target >= row && target < row + size;
  }

  function planSwap(a, b) {
    if (!a || !b || a === b) return null;
    const sizeA = a.size || 1;
    const sizeB = b.size || 1;
    const baseA = clamp(b.row, 0, S.rows - sizeA);
    let best = null;
    let bestCost = Infinity;
    for (let rowA = 0; rowA <= S.rows - sizeA; rowA += 1) {
      if (!footprintFits(b.col, rowA, sizeA, [a, b])) continue;
      for (let rowB = 0; rowB <= S.rows - sizeB; rowB += 1) {
        if (!footprintFits(a.col, rowB, sizeB, [a, b])) continue;
        if (rectsOverlap(b.col, rowA, sizeA, a.col, rowB, sizeB)) continue;
        let cost = Math.abs(rowA - b.row) * 0.6 + Math.abs(rowB - a.row) * 0.6;
        if (!rowCovers(rowA, sizeA, b.row)) cost += 8;
        if (!rowCovers(rowB, sizeB, a.row)) cost += 4;
        if (rowA !== baseA) cost += 1.5;
        if (cost < bestCost) {
          bestCost = cost;
          best = { rowA, rowB };
        }
      }
    }
    return best ? { rowA: best.rowA, rowB: best.rowB } : null;
  }

  function findPushSpot(newCol, newRow, newSize, it, ignore, reserved) {
    const size = it.size || 1;
    let best = null;
    let bestCost = Infinity;
    for (let c = 0; c < COLS; c += 1) {
      for (let r = 0; r <= S.rows - size; r += 1) {
        if (rectsOverlap(c, r, size, newCol, newRow, newSize)) continue;
        if (!footprintFits(c, r, size, ignore)) continue;
        let taken = false;
        for (let k = 0; k < size; k += 1) {
          if (reserved.has(c + ',' + (r + k))) {
            taken = true;
            break;
          }
        }
        if (taken) continue;
        const above = r + size <= newRow;
        let cost;
        if (c === newCol && above) cost = (newRow - (r + size)) * 2;
        else if (above) cost = 40 + Math.abs(c - newCol) * 8 + (newRow - (r + size)) * 2;
        else if (c === newCol) cost = 120 + (r - (newRow + newSize)) * 2;
        else cost = 160 + Math.abs(c - newCol) * 8 + Math.abs(r - newRow);
        if (cost < bestCost) {
          bestCost = cost;
          best = { c, r };
        }
      }
    }
    return best;
  }

  function planMergeGrowth(dst, src, newSize) {
    const rows = [];
    for (let row = 0; row <= S.rows - newSize; row += 1) {
      if (rowCovers(row, newSize, dst.row)) rows.push(row);
    }
    rows.sort((a, b) => Math.abs(a - dst.row) - Math.abs(b - dst.row) || a - b);
    for (const row of rows) {
      const pushed = [];
      let blocked = false;
      for (let r = row; r < row + newSize; r += 1) {
        if (producerAt(dst.col, r) || nestAt(dst.col, r) || sealedAt(dst.col, r) || blockerAt(dst.col, r)) {
          blocked = true;
          break;
        }
        const it = itemAt(dst.col, r);
        if (it && it !== dst && it !== src && !pushed.includes(it)) pushed.push(it);
      }
      if (blocked) continue;
      const ignore = [src, dst, ...pushed];
      const reserved = new Set();
      const pushes = [];
      let ok = true;
      for (const it of pushed) {
        const spot = findPushSpot(dst.col, row, newSize, it, ignore, reserved);
        if (!spot) {
          ok = false;
          break;
        }
        pushes.push({ it, col: spot.c, row: spot.r });
        for (let k = 0; k < (it.size || 1); k += 1) reserved.add(spot.c + ',' + (spot.r + k));
      }
      if (ok) return { row, pushes };
    }
    return null;
  }

  function addRing(x, y, color, r = 8, speed = 220, life = 0.4) {
    S.rings.push({ x, y, r, speed, life, maxLife: life, color });
  }

  function addArc(points, color, life = 0.32) {
    S.arcs.push({ points, color, life, maxLife: life });
  }

  function addBeam(x, w, color, life = 0.35) {
    S.beams.push({ x, w, color, life, maxLife: life });
  }

  function addLaneFx(lane, life, dps, color, slow = 0) {
    S.laneFx.push({ lane, life, maxLife: life, dps, color, slow, tick: 0 });
  }

  function addBlast(x, y, r, delay, dmg, color) {
    S.blasts.push({ x, y, r, delay, maxDelay: delay, dmg, color, life: 0 });
  }

  function addStrike(from, to, level) {
    const def = TOOLS[level];
    if (!def) return;
    S.strikes.push({
      x0: from.x,
      y0: from.y,
      x1: to.x,
      y1: to.y,
      level,
      color: def.color,
      family: def.family,
      life: 0.34,
      maxLife: 0.34,
    });
  }

  function addZone(x, y, r, life, dps, color, slow = 0) {
    S.zones.push({ x, y, r, life, maxLife: life, dps, color, slow, tick: 0 });
  }

  function damageNest(n, dmg, how = 'attack') {
    if (!n || n.hp <= 0) return;
    n.hp -= dmg;
    n.flash = 1;
    const q = cellRect(n.col, n.row);
    burst(q.x + q.w / 2, q.y + q.h / 2, 4, '#ff9f68', 1.5);
    if (n.hp <= 0) clearNest(n, how);
  }

  function hitNest(n) {
    if (!n || !S.nests.includes(n) || S.mode !== 'playing') return;
    S.handHits += 1;
    n.hp -= HAND_DMG;
    n.flash = 1;
    const q = cellRect(n.col, n.row);
    const cx = q.x + q.w / 2;
    const cy = q.y + q.h / 2;
    burst(cx, cy, 9, '#ffe0b2', 2);
    addRing(cx, cy, '#ffe0b2', 5, 210, 0.25);
    addFloat(cx, cy - q.h * 0.36, '-' + HAND_DMG, '#ffe0b2', 13);
    AudioFX.hit();
    buzz(12);
    S.shake = Math.max(S.shake, 0.4);
    if (n.hp <= 0) clearNest(n, 'hand');
  }

  function clearNest(n, how) {
    if (!n || !S.nests.includes(n)) return;
    S.nests = S.nests.filter((x) => x !== n);
    S.nestsCleared += 1;
    const gain = how === 'tool' ? 20 : how === 'hand' ? 15 : 10;
    S.score += gain;
    const q = cellRect(n.col, n.row);
    burst(q.x + q.w / 2, q.y + q.h / 2, 14, '#ffb26b', 2.2);
    addRing(q.x + q.w / 2, q.y + q.h / 2, '#ffb26b', 6, 160, 0.35);
    AudioFX.merge();
    const label = how === 'hand' ? '手拍清巢' : how === 'tool' ? '工具重击' : '攻击清巢';
    toast(label + ' +' + gain, 1.3);
    buzz(8);
  }

  function showMiss(lane) {
    S.misses += 1;
    const x = laneCenter(lane);
    const y = strikeImpactY();
    addFloat(x, y - 18, '本列无目标', '#cfc7b6', 12);
    addRing(x, y, '#8c8578', 6, 180, 0.34);
    toast('丢空 · 工具已消耗', 1.0);
    AudioFX.deny();
    buzz(6);
  }

  function harvestCoin(it) {
    if (!it || !it.coin || !S.items.includes(it) || S.mode !== 'playing') return;
    const info = COINS[it.level] || COINS[1];
    const gain = Math.max(1, it.value || info.value);
    const center = itemCenter(it);
    removeItem(it);
    S.drag = null;
    S.tapPending = null;
    S.lastTap = null;
    addCoins(gain, center.x, center.y - 18);
    S.score += gain * 4;
    addRing(center.x, center.y, info.color, 6, 200, 0.32);
    burst(center.x, center.y, 12, info.color, 2);
    S.shake = Math.max(S.shake, 0.1);
  }

  function harvestBlood(it) {
    if (!it || !it.blood || !S.items.includes(it) || S.mode !== 'playing') return;
    const info = BLOODS[it.level] || BLOODS[1];
    const center = itemCenter(it);
    if (S.life >= S.lifeMax) {
      it.pop = 0.4;
      toast('生命已满 · 留作合成血包', 1.2);
      addFloat(center.x, center.y - 16, '生命已满', '#d8b9c0', 11);
      AudioFX.deny();
      return;
    }
    removeItem(it);
    S.drag = null;
    S.tapPending = null;
    S.lastTap = null;
    healLife(info.heal, center.x, center.y);
    burst(center.x, center.y, 12, info.color, 2);
    S.shake = Math.max(S.shake, 0.1);
  }

  function attackItem(it) {
    if (!it || !S.items.includes(it) || S.mode !== 'playing') return;
    if (it.coin) {
      harvestCoin(it);
      return;
    }
    if (it.blood) {
      harvestBlood(it);
      return;
    }
    const level = it.level;
    const def = TOOLS[level];
    const center = itemCenter(it);
    const lane = it.col;
    if (def.tier >= 3) {
      deployTurret(it);
      return;
    }
    const span = def.family === 'control'
      ? (def.tier >= 2 ? 1 : 0)
      : (def.tier >= 2 ? 1 : 0);
    const target = span ? threatSpan(lane, span) : laneThreat(lane);
    removeItem(it);
    S.drag = null;
    S.tapPending = null;
    S.lastTap = null;
    S.attacks += 1;
    S.score += def.tier * 8;
    if (!target) {
      showMiss(lane);
      addFloat(center.x, center.y - 14, '丢空', '#cfc7b6', 11);
      S.shake = Math.max(S.shake, 0.12);
      AudioFX.deny();
      return;
    }
    doAttack(level, {
      lane,
      target,
      origin: center,
    });
    addFloat(center.x, center.y - 14, def.family === 'control' ? '控场' : '爆发', def.color, 11);
    addRing(center.x, center.y, def.color, 8, 240, 0.32);
    burst(center.x, center.y, 8, def.color, 2);
  }

  function applyControl(def, lane) {
    const list = laneThreats(lane);
    for (const m of list) {
      m.slowT = Math.max(m.slowT, def.slowT || 0);
      m.slowMul = Math.min(m.slowMul || 1, def.slowMul || 0.6);
      if (def.vulnT) {
        m.vulnT = Math.max(m.vulnT, def.vulnT);
        m.vulnMul = Math.max(m.vulnMul || 1, def.vulnMul || 1);
      }
      if (def.poison) {
        m.poisonT = Math.max(m.poisonT, def.slowT || 4);
        m.poisonDps = Math.max(m.poisonDps || 0, def.poison);
      }
      if (def.reverse) m.reverseT = Math.max(m.reverseT, def.reverse);
      if (def.knock) {
        m.y = Math.max(L.fieldTop + m.r, m.y - def.knock);
        m.baseX = m.x + rand(-6, 6);
        m.targetX = clamp(m.baseX, OX + m.r + 6, OX + VW - m.r - 6);
      }
    }
    return list.length;
  }

  function doAttack(level, o) {
    const def = TOOLS[level];
    const lane = clamp(o.lane, 0, COLS - 1);
    const x = laneCenter(lane);
    const target = o.target || laneThreat(lane);
    const hitX = target ? target.x : x;
    const hitY = target ? target.y : strikeImpactY();
    if (o.origin) addStrike(o.origin, { x: hitX, y: hitY }, level);

    if (def.family === 'control') {
      const lanes = def.tier >= 2 ? lanesAround(lane, 1) : [lane];
      let n = 0;
      for (const l of lanes) {
        n += applyControl(def, l);
        if (l !== lane) {
          addLaneFx(l, def.tier >= 3 ? 2.2 : 1.5, 0, def.color, def.slowMul);
          addRing(laneCenter(l), hitY, def.color, 7, 190, 0.42);
        }
      }
      addLaneFx(lane, def.tier >= 3 ? 2.6 : 1.7, 0, def.color, def.slowMul);
      addRing(hitX, hitY, def.color, 9 + def.tier * 3, 260, 0.45);
      addRing(hitX, hitY - 18, def.color, 6, 190, 0.5);
      burst(hitX, hitY, 10 + def.tier * 4, def.color, 1.8);
      addFloat(hitX, hitY - 26, def.reverse ? '反向' : def.tier >= 2 ? '三列控场' : '减速', def.color, 11);
      if (!n) addFloat(hitX, hitY - 10, '三列已清', def.color, 9);
      AudioFX.attack(level);
      return;
    }

    if (def.tier === 1) {
      if (target) {
        const dmg = Math.round(def.dmg * (target.slowT > 0 ? 1.2 : 1));
        const over = damageMosquito(target, dmg);
        rewardOverkill(over, def, hitX, hitY);
        burst(target.x, target.y, 8, def.color, 2.1);
      }
      addRing(hitX, hitY, def.color, 6, 210, 0.32);
      addFloat(hitX, hitY - 26, '重拍', def.color, 11);
      AudioFX.hit();
      S.shake = Math.max(S.shake, 0.24);
      return;
    }

    if (def.tier === 2) {
      const list = chainTargets(target, lane, 1, def.chain || 3);
      const points = [{ x: hitX, y: hitY }];
      let over = 0;
      for (const m of list) {
        points.push({ x: m.x, y: m.y });
        const dmg = Math.round(def.dmg * (m.slowT > 0 ? (def.bonusSlow || 1.4) : 1));
        over += damageMosquito(m, dmg);
        burst(m.x, m.y, 5, def.color, 1.9);
      }
      rewardOverkill(over, def, hitX, hitY);
      addArc(points, def.color);
      addRing(hitX, hitY, def.color, 6, 200, 0.35);
      addFloat(hitX, hitY - 28, '跨列链击 ×' + Math.max(1, list.length), def.color, 11);
      AudioFX.zap();
      S.shake = Math.max(S.shake, 0.32);
      return;
    }

    addBeam(x, L.laneW * 0.94, def.color, 0.4);
    let over = 0;
    let total = 0;
    for (const m of laneThreats(lane)) {
      over += damageMosquito(m, def.dmg);
      total += 1;
      burst(m.x, m.y, 8, def.color, 2.2);
    }
    const splash = def.splash || 0.45;
    let sideHits = 0;
    for (const l of lanesAround(lane, 1)) {
      if (l === lane) continue;
      addBeam(laneCenter(l), L.laneW * 0.55, def.color, 0.28);
      for (const m of laneThreats(l)) {
        over += damageMosquito(m, Math.round(def.dmg * splash));
        sideHits += 1;
        burst(m.x, m.y, 5, def.color, 1.7);
      }
    }
    rewardOverkill(over, def, hitX, hitY);
    addRing(hitX, hitY, def.color, 10, 300, 0.4);
    addFloat(hitX, hitY - 28, total ? '贯穿 ×' + total : '邻列溅射', def.color, 12);
    if (sideHits) addFloat(hitX, hitY - 48, '溅射 ×' + sideHits, def.color, 10);
    S.shake = Math.max(S.shake, 0.8);
    AudioFX.zap();
  }

  function tryProduce() {
    if (S.mode !== 'playing') return;
    if (S.produceCd > 0) return;
    if (freeCount() <= 0) {
      toast('棋盘已满 · 合成或出击腾格', 1.3);
      S.staminaFlash = 1;
      AudioFX.deny();
      buzz(14);
      return;
    }
    if (S.stamina < PRODUCE_COST) {
      toast('体力耗尽 · 击杀回体，或 ▶ 广告 +3', 1.4);
      S.staminaFlash = 1;
      AudioFX.deny();
      return;
    }
    S.stamina -= PRODUCE_COST;
    if (!produceItem(true)) return;
    S.produceCd = MANUAL_PRODUCE_CD * Math.max(0.55, 1 - SAVE.upgrades.speed * 0.07 - (S.workLevel - 1) * 0.03);
    S.produced += 1;
    AudioFX.produce();
    buzz(4);
  }

  // ---------- input ----------

  function pointerPos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function pauseGame() {
    if (S.mode !== 'playing') return;
    S.mode = 'paused';
    S.drag = null;
    S.airdropDrag = null;
    AudioFX.ui();
  }

  function resumeGame() {
    if (S.mode !== 'paused') return;
    S.mode = 'playing';
    AudioFX.ui();
  }

  function beginDrag(it, x, y, pointerId) {
    S.drag = { it, x, y, sx: x, sy: y, moved: false, pid: pointerId };
  }

  function moveDrag(x, y) {
    if (!S.drag) return;
    S.drag.x = x;
    S.drag.y = y;
    if (Math.hypot(x - S.drag.sx, y - S.drag.sy) > 7) S.drag.moved = true;
  }

  function dragPreview() {
    if (!S.drag) return null;
    const cell = cellAt(S.drag.x, S.drag.y);
    if (!cell) return null;
    const it = S.drag.it;
    const blocker = blockerAt(cell.c, cell.r);
    if (blocker && blocker.type === 'web' && blocker.tool) {
      const canOpen = !it.coin && !it.blood && it.level === blocker.tool;
      return {
        kind: 'web',
        dst: blocker,
        cells: [{ c: cell.c, r: cell.r }],
        valid: canOpen,
        merge: canOpen,
        hint: canOpen ? '解封合成' : '需同款道具',
      };
    }
    const dst = itemAt(cell.c, cell.r);
    if (dst && dst !== it) {
      const sameKind = itemKind(dst) === itemKind(it);
      const canMerge = sameKind && dst.level === it.level;
      const canUpgrade = it.coin || it.blood ? dst.level < 3 : toolTier(dst.level) < MAX_TIER;
      if (canMerge && canUpgrade) {
        const nextSize = it.coin || it.blood
          ? 1
          : itemSize(toolIdFor(TOOLS[dst.level].family, toolTier(dst.level) + 1));
        const growth = planMergeGrowth(dst, it, nextSize);
        if (growth) {
          return {
            kind: 'item',
            dst,
            cells: footprintCells(dst.col, growth.row, nextSize),
            valid: true,
            merge: true,
            size: nextSize,
            pushes: growth.pushes,
          };
        }
        return {
          kind: 'item',
          dst,
          cells: footprintCells(dst.col, dst.row, dst.size || 1),
          valid: false,
          merge: true,
        };
      }
      const swapPlan = planSwap(it, dst);
      return {
        kind: 'item',
        dst,
        cells: footprintCells(dst.col, dst.row, dst.size || 1),
        valid: !!swapPlan,
        merge: canMerge,
        swap: !!swapPlan,
        swapPlan,
      };
    }
    const row = clamp(cell.r, 0, S.rows - it.size);
    const fits = footprintFits(cell.c, row, it.size, [it]);
    return {
      kind: 'place',
      col: cell.c,
      row,
      cells: footprintCells(cell.c, row, it.size),
      valid: fits,
    };
  }

  function endDrag() {
    const d = S.drag;
    if (!d) return;
    const it = d.it;
    const travel = Math.hypot((d.x || d.sx) - d.sx, (d.y || d.sy) - d.sy);
    S.drag = null;

    if (!d.moved || travel <= 14) {
      attackItem(it);
      return;
    }

    const cell = cellAt(d.x, d.y);
    if (!cell) {
      it.pop = 0.35;
      return;
    }

    if (cell.c === it.col && cell.r === it.row && travel <= 22) {
      attackItem(it);
      return;
    }

    const nest = nestAt(cell.c, cell.r);
    if (nest) {
      if (it.coin) {
        it.pop = 0.4;
        toast('金币不砸巢 · 点按收割', 1.2);
        return;
      }
      if (it.blood) {
        it.pop = 0.4;
        toast('血滴不砸巢 · 点按回血', 1.2);
        return;
      }
      const def = TOOLS[it.level];
      const dmg = 8 + def.tier * 6;
      removeItem(it);
      const q = cellRect(cell.c, cell.r);
      burst(q.x + q.w / 2, q.y + q.h / 2, 18, def.color, 2.6);
      addRing(q.x + q.w / 2, q.y + q.h / 2, def.color, 8, 220, 0.4);
      addFloat(q.x + q.w / 2, q.y + q.h / 2 - q.h * 0.35, '重击 -' + dmg, def.color, 13);
      if (def.family === 'control') nest.pauseT = Math.max(nest.pauseT, def.pause || 4);
      damageNest(nest, dmg, 'tool');
      S.shake = Math.max(S.shake, 0.5);
      buzz(12);
      return;
    }

    if (producerAt(cell.c, cell.r)) {
      it.pop = 0.5;
      toast('产料台不放工具，点它加急产料', 1.2);
      return;
    }

    const seal = sealedAt(cell.c, cell.r);
    if (seal) {
      it.pop = 0.5;
      toast('尘封物占格 · 击杀蚊子唤醒', 1.2);
      return;
    }

    const blocker = blockerAt(cell.c, cell.r);
    if (blocker) {
      if (blocker.type === 'web' && blocker.tool && !it.coin && !it.blood && it.level === blocker.tool) {
        unlockWeb(blocker, it);
        return;
      }
      it.pop = 0.5;
      toast(blocker.type === 'web' ? '蛛网 · 拖同款道具来合成解封' : '冰格 · 本关不可用', 1.4);
      AudioFX.deny();
      return;
    }

    const dst = itemAt(cell.c, cell.r);
    if (dst && dst !== it) {
      const sameKind = itemKind(dst) === itemKind(it);
      const canUpgrade = it.coin || it.blood ? dst.level < 3 : toolTier(dst.level) < MAX_TIER;
      const canMerge = sameKind && dst.level === it.level && canUpgrade;
      if (canMerge) {
        if (it.coin || it.blood) {
          if (performMerge(it, dst)) return;
        } else {
          const nextLevel = toolIdFor(TOOLS[dst.level].family, toolTier(dst.level) + 1);
          const nextSize = itemSize(nextLevel);
          if (planMergeGrowth(dst, it, nextSize) && performMerge(it, dst)) return;
        }
      }
      const swap = planSwap(it, dst);
      if (swap) {
        const c0 = it.col;
        const c1 = dst.col;
        it.col = c1;
        it.row = swap.rowA;
        dst.col = c0;
        dst.row = swap.rowB;
        it.pop = 0.5;
        dst.pop = 0.5;
        AudioFX.ui();
        const q = cellRect(it.col, it.row);
        addFloat(q.x + q.w / 2, q.y + q.h / 2, '换位', '#8fd3c7', 9);
      } else {
        it.pop = 0.4;
        toast('空间不足 · 无法直接替换', 1.2);
        AudioFX.deny();
      }
      return;
    }

    const row = clamp(cell.r, 0, S.rows - it.size);
    if (!footprintFits(cell.c, row, it.size, [it])) {
      it.pop = 0.4;
      toast('需要本列连续 ' + it.size + ' 格', 1.3);
      AudioFX.deny();
      return;
    }
    it.col = cell.c;
    it.row = row;
    AudioFX.ui();
  }

  function onDown(e) {
    e.preventDefault();
    AudioFX.init();
    if (S.drag || S.airdropDrag) return;
    const p = pointerPos(e);
    const b = hitButton(p.x, p.y);
    if (b) {
      onButton(b);
      return;
    }
    if (S.mode !== 'playing') return;

    if (S.airdrop) {
      const r = airdropCardRect();
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
        S.airdropDrag = { x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false, pid: e.pointerId };
        if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
        return;
      }
    }

    if (p.y >= L.dockTop) {
      const cell = cellAt(p.x, p.y);
      if (!cell) return;

      if (producerAt(cell.c, cell.r)) {
        tryProduce();
        return;
      }

      const nest = nestAt(cell.c, cell.r);
      if (nest) {
        hitNest(nest);
        return;
      }

      const seal = sealedAt(cell.c, cell.r);
      if (seal) {
        toast('尘封 · 再击杀 ' + seal.dust + ' 只唤醒', 1.2);
        AudioFX.ui();
        return;
      }

      const blocker = blockerAt(cell.c, cell.r);
      if (blocker) {
        toast(blocker.type === 'web' ? '蛛网 · 拖同款道具来合成解封' : '冰格 · 本关不可用', 1.2);
        AudioFX.ui();
        return;
      }

      const it = itemAt(cell.c, cell.r);
      if (it) {
        beginDrag(it, p.x, p.y, e.pointerId);
        if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      }
    }
  }

  function onMove(e) {
    if (S.airdropDrag && e.pointerId === S.airdropDrag.pid) {
      e.preventDefault();
      const p = pointerPos(e);
      const d = S.airdropDrag;
      d.x = p.x;
      d.y = p.y;
      if (Math.hypot(p.x - d.sx, p.y - d.sy) > 8) d.moved = true;
      return;
    }
    if (!S.drag || e.pointerId !== S.drag.pid) return;
    e.preventDefault();
    const p = pointerPos(e);
    moveDrag(p.x, p.y);
  }

  function onUp(e) {
    if (S.airdropDrag && e.pointerId === S.airdropDrag.pid) {
      e.preventDefault();
      const d = S.airdropDrag;
      S.airdropDrag = null;
      const p = pointerPos(e);
      if (!d.moved) {
        const lane = mostThreatLane();
        if (!laneThreats(lane).length) {
          toast('蚊道已清 · 拖到指定蚊道', 1.3);
          return;
        }
        useAirdrop(lane);
        return;
      }
      if (p.y < L.dockTop) {
        useAirdrop(laneAtX(p.x));
        return;
      }
      toast('空投卡 · 拖到蚊道释放', 1.3);
      AudioFX.deny();
      return;
    }
    if (!S.drag || e.pointerId !== S.drag.pid) return;
    e.preventDefault();
    const p = pointerPos(e);
    moveDrag(p.x, p.y);
    S.drag.x = p.x;
    S.drag.y = p.y;
    endDrag();
  }

  function onCancel(e) {
    S.airdropDrag = null;
    if (!S.drag) return;
    if (e && e.pointerId !== S.drag.pid) return;
    S.drag = null;
  }

  // ---------- UI geometry ----------

  function pauseBtnRect() {
    return { x: OX + VW - 14 - 34, y: L.hudY + 2, w: 34, h: 34 };
  }

  function staminaBuyRect() {
    return { x: OX + VW - 37, y: L.spaceY - 6, w: 24, h: 22 };
  }

  function carrySlotRect(i) {
    return { x: OX + 16 + i * 24, y: L.spaceY - 4, w: 20, h: 18 };
  }

  function diamondChipRect() {
    return { x: OX + 16, y: 20, w: 74, h: 26 };
  }

  function diamondPackRowRect(i) {
    return { x: OX + 16, y: 90 + i * 54, w: VW - 32, h: 48 };
  }

  function diamondExchangeRowRect(i) {
    return { x: OX + 16, y: 280 + i * 58, w: VW - 32, h: 52 };
  }

  function diamondRowActionRect(r) {
    return { x: r.x + r.w - 80, y: r.y + r.h / 2 - 14, w: 70, h: 28 };
  }

  function diamondBackRect() {
    return { x: OX + 16, y: H - 64, w: VW - 32, h: 44 };
  }

  function adFieldRect() {
    const w = 96;
    return { x: OX + VW - w - 8, y: L.fieldTop + 6, w, h: 24 };
  }

  function airdropCardRect() {
    const w = Math.min(116, VW - 24);
    return { x: OX + VW - w - 8, y: L.fieldTop + 6, w, h: 32 };
  }

  function requestStaminaAd() {
    if (S.mode !== 'playing') return;
    if (S.stamina >= S.staminaMax - 0.01) {
      toast('体力已满', 0.9);
      AudioFX.deny();
      return;
    }
    if ((S.adCd || 0) > 0) {
      toast('广告冷却 ' + Math.ceil(S.adCd) + 's', 1.1);
      AudioFX.deny();
      return;
    }
    startAd('stamina');
  }

  function adOfferLevel() {
    return [5, 2, 6][(S.airdropCount || 0) % 3];
  }

  function rescueOfferState() {
    if (S.mode !== 'playing' || S.airdrop || S.airdropDrag) return null;
    if ((S.rescueCd || 0) > 0) return null;
    const free = freeCount();
    const merge = hasMergePair();
    if (free <= 2 || (!merge && S.items.length >= 5 && free <= 4)) {
      return { free, merge };
    }
    return null;
  }

  function updateAdOffer() {
    const offer = rescueOfferState();
    if (offer && !S.adOfferLatch) {
      S.adOfferLatch = true;
      toast('急救空投 · 看广告领 T2 工具', 2.0);
      AudioFX.ui();
    } else if (!offer) {
      S.adOfferLatch = false;
    }
  }

  function bubbleShopPos() {
    return { x: OX + VW - 20, y: L.fieldTop + 112, r: 15 };
  }

  function bubbleShopVisible() {
    return S.mode === 'playing' && S.bubbleShowT > 0 && S.bubbleLevel > 0 && SAVE.carry.length < 2;
  }

  function bubbleShopRect() {
    const p = bubbleShopPos();
    return { x: p.x - p.r - 6, y: p.y - p.r - 6, w: (p.r + 6) * 2, h: (p.r + 6) * 2 + 32 };
  }

  function bubbleActionRects() {
    const p = bubbleShopPos();
    const h = 16;
    const gap = 5;
    const adW = 22;
    const buyW = 31;
    const y = p.y + p.r + 6;
    const x = OX + VW - 8 - adW - gap - buyW;
    return {
      ad: { x, y, w: adW, h },
      buy: { x: x + adW + gap, y, w: buyW, h },
    };
  }

  function bubbleDiamondCost() {
    return 3;
  }

  function requestBubbleDiamond() {
    if (!bubbleShopVisible()) return;
    if (SAVE.carry.length >= 2) {
      toast('带入栏已满', 1.1);
      AudioFX.deny();
      return;
    }
    const cost = bubbleDiamondCost();
    if (SAVE.diamonds < cost) {
      toast('钻石不足 · 需要 ' + cost + ' 钻石', 1.4);
      AudioFX.deny();
      return;
    }
    const reward = bubbleRewardItem(S.bubbleLevel);
    if (!grantCarryItem(reward)) {
      toast('带入栏已满', 1.1);
      AudioFX.deny();
      return;
    }
    SAVE.diamonds -= cost;
    saveSave();
    S.bubbleShowT = 0;
    S.bubbleLevel = 0;
    S.bubbleCd = 22;
    toast(cost + ' 钻石 · ' + carryItemName(reward) + ' 已放入带入栏', 2.1);
    addFloat(OX + VW - 48, L.fieldTop + 94, '-' + cost + ' 钻石 带入 +1', '#8fd3f0', 12);
    S.screenFlash = Math.max(S.screenFlash, 0.16);
    AudioFX.bigMerge();
  }

  function updateBubbleShop(dt) {
    S.bubblePulse += dt;
    S.bubbleCd = Math.max(0, (S.bubbleCd || 0) - dt);
    if (S.bubbleShowT > 0) {
      S.bubbleShowT = Math.max(0, S.bubbleShowT - dt);
      if (S.bubbleShowT === 0) S.bubbleCd = 22;
      return;
    }
    if (S.bubbleCd > 0) return;
    if (SAVE.carry.length >= 2) return;
    const level = highMergeLevel();
    if (!level) return;
    S.bubbleLevel = level;
    S.bubbleShowT = 7;
    toast('泡泡商店 · 广告或 ' + bubbleDiamondCost() + ' 钻石领取', 1.8);
    AudioFX.ui();
  }

  function requestBubbleAd() {
    if (!bubbleShopVisible()) return;
    if (SAVE.carry.length >= 2) {
      toast('带入栏已满', 1.1);
      AudioFX.deny();
      return;
    }
    startAd('bubble');
  }

  function useCarryItem(index) {
    if (S.mode !== 'playing') return;
    const item = SAVE.carry[index];
    if (!item) return;
    if (item.type === 'expand') {
      if (S.tempRowActive) {
        toast('临时扩建已开启', 1.1);
        AudioFX.deny();
        return;
      }
      SAVE.carry.splice(index, 1);
      saveSave();
      activateTempRow();
      return;
    }
    const cell = nearestEmptyCell(S.producer.col, S.producer.row);
    if (!cell) {
      toast('棋盘已满 · 先清出空格', 1.2);
      AudioFX.deny();
      return;
    }
    SAVE.carry.splice(index, 1);
    saveSave();
    const it = addItem(item.level, cell.c, cell.r);
    it.appear = 1;
    it.pop = 0.6;
    S.maxTier = Math.max(S.maxTier, toolTier(item.level));
    const def = TOOLS[item.level];
    const q = cellRect(cell.c, cell.r);
    burst(q.x + q.w / 2, q.y + q.h / 2, 12, def.color, 2);
    addRing(q.x + q.w / 2, q.y + q.h / 2, def.color, 6, 220, 0.4);
    addFloat(q.x + q.w / 2, q.y + q.h / 2 - 16, '带入 · ' + def.name, def.color, 12);
    toast('带入 · ' + def.name, 1.4);
    AudioFX.supply();
  }

  function requestRescueAd() {
    if (S.mode !== 'playing') return;
    if (S.airdrop) {
      toast('空投已就位 · 拖到蚊道释放', 1.3);
      return;
    }
    if ((S.rescueCd || 0) > 0) {
      toast('急救冷却 ' + Math.ceil(S.rescueCd) + 's', 1.1);
      AudioFX.deny();
      return;
    }
    if (!rescueOfferState()) return;
    startAd('airdrop');
  }

  function mostThreatLane() {
    let best = 0;
    let bestN = -1;
    for (let c = 0; c < COLS; c++) {
      const n = laneThreats(c).length;
      if (n > bestN) {
        bestN = n;
        best = c;
      }
    }
    return best;
  }

  function useAirdrop(lane) {
    if (!S.airdrop || S.mode !== 'playing') return;
    const level = S.airdrop.level;
    const def = TOOLS[level];
    S.airdrop = null;
    S.airdropDrag = null;
    if (def.tier >= 3) {
      deployTurret({ level, virtual: true }, { x: laneCenter(lane), y: strikeImpactY() }, lane);
    } else {
      S.attacks += 1;
      S.score += def.tier * 14;
      S.maxTier = Math.max(S.maxTier, def.tier);
      doAttack(level, {
        lane,
        target: laneThreat(lane),
        origin: { x: laneCenter(lane), y: L.fieldTop + 10 },
      });
    }
    addFloat(laneCenter(lane), L.fieldTop + 32, '空投 · ' + def.name, def.color, 13);
    S.screenFlash = Math.max(S.screenFlash, 0.28);
    S.shake = Math.max(S.shake, 0.5);
    AudioFX.bigMerge();
    toast('空投命中 · ' + def.name, 1.4);
  }

  function startAd(kind) {
    if (S.mode !== 'win' && S.mode !== 'lose' && S.mode !== 'playing' && S.mode !== 'laststand') return;
    S.adPrevMode = S.mode;
    S.adKind = kind;
    S.adT = 3;
    S.adMax = 3;
    S.mode = 'ad';
    S.drag = null;
    S.tapPending = null;
    S.airdropDrag = null;
    AudioFX.ui();
  }

  function finishAd() {
    const kind = S.adKind;
    S.adKind = null;
    if (kind === 'revive') {
      S.revived = true;
      S.life = Math.max(3, Math.ceil(S.lifeMax * 0.4));
      S.stamina = Math.min(S.staminaMax, S.stamina + 4);
      for (const m of S.mosquitos) burst(m.x, m.y, 8, '#8fd3c7', 2);
      S.mosquitos = [];
      S.mode = 'playing';
      S.shake = Math.max(S.shake, 0.5);
      S.lifePulse = 1;
      addFloat(OX + VW / 2, L.barY - 18, '复活 · 清场', '#8fd3c7', 15);
      toast('广告复活 · 生命恢复 + 蚊子清场', 2.4);
      AudioFX.win();
    } else if (kind === 'salary') {
      S.adSalaryClaimed = true;
      const bonus = S.earnedSalary || 0;
      SAVE.salary += bonus;
      S.mode = 'win';
      S.lifePulse = 1;
      toast('广告加成 · 工资翻倍 +' + bonus, 2.2);
      AudioFX.coin();
    } else if (kind === 'stamina') {
      S.adCd = 30;
      S.stamina = Math.min(S.staminaMax, S.stamina + 3);
      S.mode = 'playing';
      const r = staminaBuyRect();
      addFloat(r.x + 12, r.y - 12, '+3 体力', '#8fd3c7', 12);
      toast('广告补给 · 体力 +3', 1.6);
      AudioFX.bigMerge();
    } else if (kind === 'airdrop') {
      const level = adOfferLevel();
      S.airdrop = { level };
      S.airdropCount = (S.airdropCount || 0) + 1;
      S.rescueCd = 45;
      S.mode = 'playing';
      const def = TOOLS[level];
      toast('空投就位 · ' + def.name + ' 免占格', 2.0);
      addFloat(OX + VW / 2, L.fieldTop + 30, '空投 ' + def.name, def.color, 13);
      AudioFX.bigMerge();
      buzz(16);
    } else if (kind === 'bubble') {
      const reward = bubbleRewardItem(S.bubbleLevel);
      const added = grantCarryItem(reward);
      S.bubbleShowT = 0;
      S.bubbleLevel = 0;
      S.bubbleCd = 22;
      S.mode = 'playing';
      if (added) {
        toast('泡泡奖励 · ' + carryItemName(reward) + ' 已放入带入栏', 2.1);
        addFloat(OX + VW - 48, L.fieldTop + 94, '带入 +1', '#8fd3c7', 13);
        AudioFX.bigMerge();
      } else {
        toast('带入栏已满', 1.1);
      }
    } else {
      S.mode = S.adPrevMode === 'laststand' ? 'laststand' : 'lose';
    }
    S.adPrevMode = null;
    saveSave();
  }

  function pausePanel() {
    const pw = Math.min(VW - 52, 316);
    const ph = 264;
    return { x: OX + (VW - pw) / 2, y: (H - ph) / 2 - 16, w: pw, h: ph };
  }

  function resultPanel() {
    const pw = Math.min(VW - 44, 330);
    const ph = Math.min(H - 36, S.mode === 'win' ? 392 : 300);
    return { x: OX + (VW - pw) / 2, y: (H - ph) / 2, w: pw, h: ph };
  }

  function lastStandPanel() {
    const pw = Math.min(VW - 36, 336);
    const ph = Math.min(H - 80, 312);
    return { x: OX + (VW - pw) / 2, y: (H - ph) / 2 - 12, w: pw, h: ph };
  }

  function homeCardRect(i) {
    const w = Math.min(VW - 48, 340);
    const h = Math.min(84, Math.max(66, H * 0.095));
    const gap = 12;
    const total = LEVELS.length * h + (LEVELS.length - 1) * gap;
    const y0 = Math.max(H * 0.27, H * 0.5 - total / 2);
    return { x: (VW - w) / 2, y: y0 + i * (h + gap), w, h };
  }

  function homeWorkshopRect() {
    const w = Math.min(VW - 48, 340);
    return { x: (VW - w) / 2, y: H - 92, w, h: 48 };
  }

  function workshopRowRect(i) {
    const w = Math.min(VW - 40, 352);
    const gap = 8;
    const top = Math.max(84, H * 0.14);
    const bottom = H - 176;
    const h = Math.min(78, Math.max(44, (bottom - top - gap * (UPGRADES.length - 1)) / UPGRADES.length));
    const total = UPGRADES.length * h + gap * (UPGRADES.length - 1);
    const y0 = top + Math.max(0, (bottom - top - total) / 2);
    return { x: (VW - w) / 2, y: y0 + i * (h + gap), w, h };
  }

  function workshopBackRect() {
    const w = Math.min(VW - 48, 340);
    return { x: (VW - w) / 2, y: H - 84, w, h: 46 };
  }

  function workshopLineRect(i) {
    const n = Math.max(1, LINES.length);
    const w = Math.min((Math.min(VW - 40, 352) - 20) / n, 112);
    const gap = 10;
    const x0 = (VW - (w * n + gap * (n - 1))) / 2;
    return { x: x0 + i * (w + gap), y: H - 152, w, h: 42 };
  }

  function uiButtons() {
    const list = [];
    if (S.mode === 'home') {
      LEVELS.forEach((lv, i) => {
        const r = homeCardRect(i);
        list.push({ id: 'level-' + lv.id, ...r, locked: lv.id > SAVE.unlocked });
      });
      list.push({ id: 'workshop', ...homeWorkshopRect(), label: '工坊 · 强化' });
      list.push({ id: 'diamond-shop', ...diamondChipRect() });
      return list;
    }
    if (S.mode === 'workshop') {
      UPGRADES.forEach((u, i) => {
        const r = workshopRowRect(i);
        const lv = SAVE.upgrades[u.id];
        const maxed = lv >= u.max;
        const cost = maxed ? 0 : u.costs[lv];
        list.push({
          id: 'upgrade-' + u.id,
          x: r.x + r.w - 84,
          y: r.y + r.h / 2 - 16,
          w: 72,
          h: 32,
          label: maxed ? '满级' : '升级 ' + cost,
          small: true,
          disabled: maxed || SAVE.salary < cost,
        });
      });
      LINES.forEach((ln, i) => {
        const r = workshopLineRect(i);
        const on = SAVE.lines[ln.id] !== false;
        list.push({
          id: 'line-' + ln.id,
          ...r,
          label: ln.name + (on ? ' 开' : ' 关'),
          small: true,
          on,
        });
      });
      list.push({ id: 'back-home', ...workshopBackRect(), label: '返回' });
      list.push({ id: 'diamond-shop', ...diamondChipRect() });
      return list;
    }
    if (S.mode === 'diamond') {
      DIAMOND_PACKS.forEach((pack, i) => {
        const r = diamondPackRowRect(i);
        list.push({ id: 'diamond-pack-' + i, ...diamondRowActionRect(r), label: '模拟购买', small: true });
      });
      DIAMOND_EXCHANGES.forEach((item, i) => {
        const r = diamondExchangeRowRect(i);
        const owned = item.kind === 'skin' ? SAVE.skin === 'neon' : SAVE.abilities.starterT2;
        list.push({
          id: 'diamond-exchange-' + i,
          ...diamondRowActionRect(r),
          label: owned ? '已拥有' : item.cost + ' 钻石',
          small: true,
          disabled: owned,
        });
      });
      list.push({ id: 'diamond-back', ...diamondBackRect(), label: '返回' });
      return list;
    }
    if (S.mode === 'playing') {
      list.push({ id: 'pause', ...pauseBtnRect() });
      list.push({ id: 'stamina-ad', ...staminaBuyRect() });
      SAVE.carry.forEach((item, i) => {
        list.push({ id: 'carry-' + i, ...carrySlotRect(i) });
      });
      if (bubbleShopVisible()) {
        const pills = bubbleActionRects();
        list.push({ id: 'bubble-ad', ...pills.ad });
        list.push({ id: 'bubble-buy', ...pills.buy });
      }
      if (rescueOfferState()) list.push({ id: 'rescue-ad', ...adFieldRect() });
      return list;
    }
    if (S.mode === 'paused') {
      const p = pausePanel();
      const w = p.w - 56;
      const x = p.x + 28;
      list.push({ id: 'resume', x, y: p.y + 62, w, h: 46, label: '继续', primary: true });
      list.push({ id: 'restart', x, y: p.y + 116, w, h: 40, label: '重新开始' });
      list.push({ id: 'home', x, y: p.y + 162, w, h: 40, label: '返回事务所' });
      const tw = 112;
      const gap = 12;
      const tx = p.x + (p.w - tw * 2 - gap) / 2;
      list.push({
        id: 'sound',
        x: tx,
        y: p.y + 214,
        w: tw,
        h: 32,
        label: '音效 ' + (S.sound ? '开' : '关'),
        small: true,
        on: S.sound,
      });
      list.push({
        id: 'haptics',
        x: tx + tw + gap,
        y: p.y + 214,
        w: tw,
        h: 32,
        label: '振动 ' + (S.haptics ? '开' : '关'),
        small: true,
        on: S.haptics,
      });
      return list;
    }
    if (S.mode === 'ad') return list;
    if (S.mode === 'laststand') {
      const p = lastStandPanel();
      list.push({
        id: 'ad-laststand',
        x: p.x + 26,
        y: p.y + p.h - 132,
        w: p.w - 52,
        h: 54,
        label: '看广告 · 清场续命',
        primary: true,
      });
      list.push({
        id: 'give-up',
        x: p.x + 26,
        y: p.y + p.h - 62,
        w: p.w - 52,
        h: 38,
        label: '放弃 · 结算',
      });
      return list;
    }
    if (S.mode === 'win' || S.mode === 'lose') {
      const p = resultPanel();
      const win = S.mode === 'win';
      if (win && !S.adSalaryClaimed) {
        list.push({
          id: 'ad-salary',
          x: p.x + 28,
          y: p.y + (S.levelId < LEVELS.length ? Math.min(216, p.h - 160) : p.h - 120),
          w: p.w - 56,
          h: 38,
          label: '看广告 · 工资翻倍',
          ad: true,
        });
      }
      if (win && S.levelId < LEVELS.length) {
        list.push({ id: 'next', x: p.x + 28, y: p.y + Math.min(270, p.h - 112), w: p.w - 56, h: 44, label: '进入下一关', primary: true });
        list.push({ id: 'again', x: p.x + 28, y: p.y + p.h - 58, w: (p.w - 68) / 2, h: 38, label: '再来一次' });
        list.push({ id: 'home', x: p.x + 40 + (p.w - 68) / 2, y: p.y + p.h - 58, w: (p.w - 68) / 2, h: 38, label: '回事务所' });
      } else {
        list.push({ id: 'again', x: p.x + 28, y: p.y + p.h - 64, w: (p.w - 68) / 2, h: 44, label: '再来一次', primary: true });
        list.push({ id: 'home', x: p.x + 40 + (p.w - 68) / 2, y: p.y + p.h - 64, w: (p.w - 68) / 2, h: 44, label: '回事务所' });
      }
      return list;
    }
    return list;
  }

  function hitButton(x, y) {
    const list = uiButtons();
    for (const b of list) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
    }
    return null;
  }

  function toggleLine(id) {
    const ln = LINES.find((x) => x.id === id);
    if (!ln) return;
    const onCount = LINES.filter((x) => SAVE.lines[x.id] !== false).length;
    const cur = SAVE.lines[id] !== false;
    if (cur && onCount <= 1) {
      toast('至少保留一条产线', 1.1);
      AudioFX.deny();
      return;
    }
    SAVE.lines[id] = !cur;
    saveSave();
    toast(ln.name + (SAVE.lines[id] ? ' 开启' : ' 关闭'), 1.0);
    AudioFX.ui();
  }

  function buyUpgrade(id) {
    const u = UPGRADES.find((x) => x.id === id);
    if (!u) return;
    const lv = SAVE.upgrades[id] || 0;
    if (lv >= u.max) {
      toast('已经满级', 1.0);
      AudioFX.deny();
      return;
    }
    const cost = u.costs[lv];
    if (SAVE.salary < cost) {
      toast('工资不足 · 再守几夜', 1.2);
      AudioFX.deny();
      return;
    }
    SAVE.salary -= cost;
    SAVE.upgrades[id] = lv + 1;
    saveSave();
    toast(u.name + ' 升级', 1.2);
    AudioFX.bigMerge();
    buzz(12);
  }

  function onButton(b) {
    if (b.id === 'pause') pauseGame();
    else if (b.id === 'resume') resumeGame();
    else if (b.id === 'restart') {
      resetGame(S.levelId);
      AudioFX.ui();
    } else if (b.id === 'again') {
      resetGame(S.levelId);
      AudioFX.ui();
    } else if (b.id === 'next') {
      startLevel(Math.min(LEVELS.length, S.levelId + 1));
    } else if (b.id === 'home') {
      showHome();
    } else if (b.id === 'workshop') {
      S.mode = 'workshop';
      AudioFX.ui();
    } else if (b.id === 'back-home') {
      showHome();
    } else if (b.id === 'diamond-shop') {
      openDiamondShop();
    } else if (b.id === 'diamond-back') {
      closeDiamondShop();
    } else if (b.id.startsWith('diamond-pack-')) {
      buyDiamondPack(Number(b.id.slice(13)));
    } else if (b.id.startsWith('diamond-exchange-')) {
      buyDiamondExchange(Number(b.id.slice(17)));
    } else if (b.id.startsWith('level-')) {
      const id = Number(b.id.slice(6));
      if (id > SAVE.unlocked) {
        toast('先通关上一夜', 1.1);
        AudioFX.deny();
        return;
      }
      startLevel(id);
    } else if (b.id.startsWith('upgrade-')) {
      buyUpgrade(b.id.slice(8));
    } else if (b.id.startsWith('line-')) {
      toggleLine(b.id.slice(5));
    } else if (b.id === 'stamina-ad') {
      requestStaminaAd();
    } else if (b.id.startsWith('carry-')) {
      useCarryItem(Number(b.id.slice(6)));
    } else if (b.id === 'bubble-ad') {
      requestBubbleAd();
    } else if (b.id === 'bubble-buy') {
      requestBubbleDiamond();
    } else if (b.id === 'rescue-ad') {
      requestRescueAd();
    } else if (b.id === 'ad-laststand') {
      startAd('revive');
    } else if (b.id === 'give-up') {
      loseRun();
    } else if (b.id === 'ad-salary') {
      startAd('salary');
    } else if (b.id === 'sound') {
      S.sound = !S.sound;
      AudioFX.ui();
    } else if (b.id === 'haptics') {
      S.haptics = !S.haptics;
      if (S.haptics) buzz(10);
    }
  }

  // ---------- rendering ----------

  function drawBackground() {
    const base = ctx.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, '#0b1210');
    base.addColorStop(0.55, '#0d1714');
    base.addColorStop(1, '#070b0a');
    ctx.fillStyle = base;
    ctx.fillRect(OX, 0, VW, H);

    if (ROOM_IMG.complete && ROOM_IMG.naturalWidth) {
      const iw = ROOM_IMG.naturalWidth;
      const ih = ROOM_IMG.naturalHeight;
      const s = Math.max(VW / iw, H / ih);
      const dw = iw * s;
      const dh = ih * s;
      ctx.drawImage(ROOM_IMG, OX + (VW - dw) / 2, (H - dh) / 2, dw, dh);
    }

    const topShade = ctx.createLinearGradient(0, 0, 0, L.dockTop);
    topShade.addColorStop(0, 'rgba(4,8,7,0.72)');
    topShade.addColorStop(0.22, 'rgba(4,8,7,0.38)');
    topShade.addColorStop(0.72, 'rgba(4,8,7,0.5)');
    topShade.addColorStop(1, 'rgba(4,8,7,0.8)');
    ctx.fillStyle = topShade;
    ctx.fillRect(OX, 0, VW, L.dockTop);

    const lamp = ctx.createRadialGradient(
      OX + VW * 0.14,
      L.fieldTop + H * 0.34,
      4,
      OX + VW * 0.14,
      L.fieldTop + H * 0.34,
      VW * 0.72
    );
    lamp.addColorStop(0, 'rgba(255,190,104,0.12)');
    lamp.addColorStop(0.55, 'rgba(255,160,80,0.04)');
    lamp.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(OX, L.fieldTop, VW, L.dockTop - L.fieldTop);

    const vg = ctx.createRadialGradient(
      OX + VW / 2,
      L.fieldTop + (L.dockTop - L.fieldTop) * 0.5,
      VW * 0.2,
      OX + VW / 2,
      L.fieldTop + (L.dockTop - L.fieldTop) * 0.5,
      VW * 0.92
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(2,4,3,0.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(OX, L.fieldTop, VW, L.dockTop - L.fieldTop + 40);

    ctx.save();
    for (let i = 0; i < 18; i++) {
      const x = OX + VW * (0.08 + ((i * 37) % 80) / 100);
      const y = L.fieldTop + ((i * 53) % 100) / 100 * (L.dockTop - L.fieldTop);
      ctx.globalAlpha = 0.1 + 0.08 * Math.sin(S.now * 0.001 + i);
      ctx.fillStyle = '#f0d8a8';
      ctx.beginPath();
      ctx.arc(x, y + Math.sin(S.now * 0.0008 + i * 2) * 4, 0.8 + (i % 3) * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (SAVE.skin === 'neon') {
      ctx.save();
      const tint = ctx.createLinearGradient(0, 0, 0, H);
      tint.addColorStop(0, 'rgba(48,190,235,0.12)');
      tint.addColorStop(0.55, 'rgba(40,220,205,0.06)');
      tint.addColorStop(1, 'rgba(20,80,130,0.1)');
      ctx.fillStyle = tint;
      ctx.fillRect(OX, 0, VW, H);
      ctx.globalAlpha = 0.16;
      ctx.strokeStyle = '#5fe3ff';
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i += 1) {
        const y = L.fieldTop + 40 + i * 46 + Math.sin(S.now * 0.001 + i) * 5;
        ctx.beginPath();
        ctx.moveTo(OX + 10, y);
        ctx.lineTo(OX + VW - 10, y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawLaneGuides() {
    const top = L.fieldTop;
    const bot = L.dockTop;
    for (let c = 0; c < COLS; c++) {
      if (c % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.012)';
        ctx.fillRect(laneLeft(c), top, L.laneW, bot - top);
      }
    }
    ctx.save();
    ctx.strokeStyle = 'rgba(255,238,214,0.055)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    for (let c = 1; c < COLS; c++) {
      const x = laneLeft(c);
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, bot);
      ctx.stroke();
    }
    ctx.restore();

    for (const t of S.turrets) {
      const x0 = laneLeft(t.lane);
      const color = TOOLS[t.level].color;
      const a = 0.05 + 0.025 * Math.sin(S.now * 0.008);
      const g = ctx.createLinearGradient(0, bot, 0, top);
      g.addColorStop(0, hexA(color, a * 2.2));
      g.addColorStop(1, hexA(color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x0, top, L.laneW, bot - top);
      ctx.strokeStyle = hexA(color, 0.16);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x0 + 0.5, top);
      ctx.lineTo(x0 + 0.5, bot);
      ctx.moveTo(x0 + L.laneW - 0.5, top);
      ctx.lineTo(x0 + L.laneW - 0.5, bot);
      ctx.stroke();
    }

    if (S.drag) {
      const lane = laneAtX(S.drag.x);
      const x0 = laneLeft(lane);
      const color = TOOLS[S.drag.it.level].color;
      const g = ctx.createLinearGradient(0, bot, 0, top);
      g.addColorStop(0, hexA(color, 0.11));
      g.addColorStop(0.6, hexA(color, 0.055));
      g.addColorStop(1, hexA(color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x0, top, L.laneW, bot - top);
      ctx.strokeStyle = hexA(color, 0.42);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(x0 + 1, top);
      ctx.lineTo(x0 + 1, bot);
      ctx.moveTo(x0 + L.laneW - 1, top);
      ctx.lineTo(x0 + L.laneW - 1, bot);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = hexA(color, 0.9);
      ctx.font = `700 10px ${UI_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('攻击列', laneCenter(lane), top + 14);
      ctx.beginPath();
      ctx.moveTo(laneCenter(lane) - 4, top + 22);
      ctx.lineTo(laneCenter(lane) + 4, top + 22);
      ctx.lineTo(laneCenter(lane), top + 27);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawTagBadge(cx, cy, color, r) {
    ctx.fillStyle = 'rgba(6,14,16,0.62)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hexA(color, 0.55);
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  function drawCoinTagIcon(cx, cy, s) {
    const g = ctx.createRadialGradient(cx - s * 0.35, cy - s * 0.4, s * 0.1, cx, cy, s);
    g.addColorStop(0, '#fff2b8');
    g.addColorStop(0.65, '#ffd166');
    g.addColorStop(1, '#c58b1d');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,210,0.8)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120,78,12,0.6)';
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.48, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawMosquitoTags(m) {
    const tags = [];
    if (m.gold > 1 || m.type === 'boss') tags.push({ kind: 'gold', c: '#ffd166', value: m.gold });
    if (m.bloodDrop) tags.push({ kind: 'blood', c: '#ff6b7d', value: (BLOODS[m.bloodDrop] || BLOODS[1]).heal });
    if (!tags.length) return;
    const pillW = 27;
    const pillH = 14;
    const gap = 3;
    const total = tags.length * pillW + (tags.length - 1) * gap;
    const y = m.y + m.r * 0.7;
    const startX = m.x - total / 2;
    const pulse = 0.7 + 0.3 * Math.sin(S.now * 0.009 + m.phase);
    ctx.save();
    for (let i = 0; i < tags.length; i++) {
      const tag = tags[i];
      const cx = startX + i * (pillW + gap) + pillW / 2;
      ctx.save();
      ctx.shadowColor = hexA(tag.c, 0.55);
      ctx.shadowBlur = 5 + pulse * 4;
      ctx.fillStyle = 'rgba(7,12,12,0.9)';
      rr(cx - pillW / 2, y - pillH / 2, pillW, pillH, pillH / 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = hexA(tag.c, 0.8);
      ctx.lineWidth = 1;
      rr(cx - pillW / 2, y - pillH / 2, pillW, pillH, pillH / 2);
      ctx.stroke();
      if (tag.kind === 'gold') drawCoinIcon(cx - 7, y, 4.4);
      else drawBloodIcon(cx - 7, y + 0.5, 4.6);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 9px ${UI_FONT}`;
      ctx.fillStyle = tag.kind === 'gold' ? '#ffe6a8' : '#ffd0d8';
      ctx.fillText('+' + tag.value, cx + 3.5, y + 0.5);
    }
    ctx.restore();
  }

  function drawMosquitos() {
    if (S.boss && S.boss.hp > 0 && S.bossPhase === 'summon') {
      const bp = 0.32 + 0.18 * Math.sin(S.now * 0.008);
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.lineDashOffset = -S.now * 0.02;
      ctx.strokeStyle = `rgba(255,179,92,${bp})`;
      ctx.lineWidth = 1.2;
      for (const o of S.mosquitos) {
        if (o.type !== 'mini' || o.hp <= 0) continue;
        ctx.beginPath();
        ctx.moveTo(S.boss.x, S.boss.y);
        ctx.lineTo(o.x, o.y);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (const m of S.mosquitos) {
      if (m.hp <= 0) continue;
      const def = MOS_TYPES[m.type];
      const motion = MOS_MOTION[m.type] || MOS_MOTION.normal;
      const pop = 1 - clamp(m.spawnPop, 0, 1);
      const scale = 0.55 + 0.45 * easeOutBack(clamp(pop, 0, 1));
      const spriteS = m.r * 3.15 * scale * (m.drawScale || 1);
      const img = MOS_IMG[def.sprite];
      const ready = img && img.complete && img.naturalWidth;
      const bobY = Math.sin(S.elapsed * 2.2 + m.phase * 1.3) * (m.bob || 2);
      const wing = Math.sin(m.wingPhase || 0);
      const flap = 0.45 + Math.abs(wing) * 0.55;

      for (let i = 0; i < (m.trail ? m.trail.length : 0); i++) {
        const t = m.trail[i];
        const k = (i + 1) / m.trail.length;
        ctx.save();
        ctx.globalAlpha = 0.12 * k;
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.ellipse(t.x, t.y + bobY * 0.5, spriteS * 0.28 * k, spriteS * 0.12 * k, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(m.x, m.y + bobY);

      if (m.boss) {
        const bp = 0.5 + 0.5 * Math.sin(S.now * 0.006);
        const g = ctx.createRadialGradient(0, 0, m.r * 0.4, 0, 0, m.r * 2.4);
        g.addColorStop(0, 'rgba(255,179,92,0.22)');
        g.addColorStop(0.6, 'rgba(255,107,94,0.08)');
        g.addColorStop(1, 'rgba(255,107,94,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, m.r * 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.rotate(-S.now * 0.0012);
        ctx.strokeStyle = `rgba(255,179,92,${0.35 + bp * 0.3})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, m.r * 2.05, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (m.slowT > 0) {
        const pulse = 0.55 + 0.45 * Math.sin(S.now * 0.011 + m.phase);
        ctx.save();
        ctx.globalAlpha = 0.16 + 0.12 * pulse;
        ctx.fillStyle = m.reverseT > 0 ? '#9fb8ff' : '#8fd3f0';
        ctx.beginPath();
        ctx.arc(0, 0, m.r * (1.65 + 0.18 * pulse), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.55 + 0.25 * pulse;
        ctx.strokeStyle = m.reverseT > 0 ? '#c3d0ff' : '#a8e6ff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, m.r * 1.85, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (m.type === 'bomb') {
        const danger = clamp((m.y - (L.biteY - 110)) / 110, 0, 1);
        if (danger > 0.02) {
          ctx.strokeStyle = `rgba(255,107,94,${0.25 + 0.4 * danger * (0.6 + 0.4 * Math.sin(S.now * 0.018))})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, m.r * 2.1 + (1 - danger) * 2, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (m.type === 'split') {
        const prog = m.splitMaxT > 0 ? clamp(1 - m.splitT / m.splitMaxT, 0, 1) : 0;
        const rr = m.r * 2.15;
        ctx.strokeStyle = 'rgba(143,211,199,0.16)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(143,211,199,${0.55 + 0.25 * Math.sin(S.now * 0.014 + m.phase)})`;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
        ctx.stroke();
        ctx.lineCap = 'butt';
        if (m.splitT > 0 && m.splitT < 1.6) {
          const blink = 0.5 + 0.5 * Math.sin(S.now * 0.028);
          const iy = rr + 10;
          ctx.save();
          ctx.translate(0, iy);
          ctx.globalAlpha = 0.55 + 0.4 * blink;
          ctx.strokeStyle = '#ffeec2';
          ctx.fillStyle = '#ffeec2';
          ctx.lineWidth = 1.5;
          ctx.lineCap = 'round';
          for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(dir * 3.6, 0, 1.7, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(dir * 6.2, 0);
            ctx.lineTo(dir * 9.2, 0);
            ctx.moveTo(dir * 9.2, 0);
            ctx.lineTo(dir * 8, -1.5);
            ctx.moveTo(dir * 9.2, 0);
            ctx.lineTo(dir * 8, 1.5);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      if (m.vulnT > 0) {
        const vp = 0.6 + 0.4 * Math.sin(S.now * 0.02 + m.phase);
        ctx.save();
        ctx.rotate(S.now * 0.0016);
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = `rgba(255,138,190,${0.4 + 0.35 * vp})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, m.r * 1.62, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (m.poisonT > 0) {
        for (let i = 0; i < 3; i++) {
          const t = (S.now * 0.0009 + i * 0.33 + m.phase * 0.05) % 1;
          const px = Math.sin((m.phase + i) * 2.1) * m.r * 0.7;
          const py = -m.r * 0.3 - t * m.r * 1.5;
          ctx.globalAlpha = (1 - t) * 0.8;
          ctx.fillStyle = '#8fe07a';
          ctx.beginPath();
          ctx.arc(px, py, 1.4 + (1 - t) * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      ctx.save();
      const bank = clamp((m.vx || 0) * 0.0011, -0.16, 0.16) + Math.sin(S.elapsed * 1.8 + m.phase) * (m.bank || 0.1);
      ctx.rotate(bank);
      if ((m.facing || -1) > 0) ctx.scale(-1, 1);

      ctx.globalAlpha = 0.2 + 0.12 * flap;
      ctx.fillStyle = 'rgba(220,246,255,0.9)';
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.rotate(side * (0.42 + wing * 0.28));
        ctx.beginPath();
        ctx.ellipse(-spriteS * 0.18, side * spriteS * 0.12, spriteS * 0.3 * flap, spriteS * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.scale(1, 1 + Math.abs(wing) * 0.018);
      if (ready) {
        if (m.flash > 0) ctx.filter = `brightness(${1 + m.flash * 1.7}) saturate(1.3)`;
        ctx.drawImage(img, -spriteS / 2, -spriteS / 2, spriteS, spriteS);
        ctx.filter = 'none';
      } else {
        ctx.fillStyle = m.flash > 0 ? '#fff3d8' : def.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, m.r * 0.5, m.r * 0.82, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = def.dark;
        ctx.lineWidth = Math.max(1, m.r * 0.1);
        ctx.beginPath();
        ctx.moveTo(-m.r * 0.3, 0);
        ctx.lineTo(m.r * 0.3, 0);
        ctx.stroke();
      }
      ctx.restore();

      if (m.boss) {
        const bw = m.r * 2.5;
        const by = -m.r * 1.95;
        ctx.fillStyle = 'rgba(8,12,12,0.7)';
        rr(-bw / 2, by, bw, 5, 2.5);
        ctx.fill();
        ctx.fillStyle = '#ffb35c';
        rr(-bw / 2, by, Math.max(3, bw * clamp(m.hp / m.maxHp, 0, 1)), 5, 2.5);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 9px ${UI_FONT}`;
        ctx.fillStyle = '#ffe0b8';
        ctx.fillText(S.bossPhase === 'assault' ? '蚊后·亲征' : '蚊后·指挥', 0, by - 7);
      }

      if (m.breeder) {
        const bp = 0.7 + 0.3 * Math.sin(S.now * 0.012 + m.phase);
        ctx.save();
        ctx.setLineDash([5, 3]);
        ctx.strokeStyle = `rgba(255,159,104,${0.55 + 0.35 * bp})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, m.r * 1.68, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,159,104,0.72)';
        ctx.lineWidth = Math.max(1, m.r * 0.08);
        ctx.beginPath();
        ctx.arc(0, m.r * 0.92, m.r * 0.46, 0.12 * Math.PI, 0.88 * Math.PI);
        ctx.stroke();
        ctx.fillStyle = '#ffcf9a';
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.arc(i * m.r * 0.22, m.r * 0.94, Math.max(1.5, m.r * 0.105), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (m.type === 'bomb' || m.type === 'tank') {
        ctx.strokeStyle = m.type === 'bomb' ? 'rgba(255,139,125,0.55)' : 'rgba(255,224,163,0.5)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, m.r * 1.75, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();

      if (m.hp < m.maxHp || m.type === 'tank') {
        const isTank = m.type === 'tank';
        const isBomb = m.type === 'bomb';
        const bw = m.r * (isTank ? 2.55 : 2.2);
        const bh = isTank ? 5 : isBomb ? 4 : 3;
        const bx = m.x - bw / 2;
        const by = m.y - m.r * 2 - (isTank ? 7 : 4);
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.58)';
        rr(bx - 1, by - 1, bw + 2, bh + 2, 3);
        ctx.fill();
        const frac = clamp(m.hp / m.maxHp, 0, 1);
        const g = ctx.createLinearGradient(bx, by, bx, by + bh);
        if (isTank) {
          g.addColorStop(0, '#ffe3a3');
          g.addColorStop(1, '#d99a3f');
        } else if (isBomb) {
          g.addColorStop(0, '#ffb3a8');
          g.addColorStop(1, '#d94c3f');
        } else {
          g.addColorStop(0, '#a9f5c4');
          g.addColorStop(1, '#46b978');
        }
        ctx.fillStyle = g;
        rr(bx, by, Math.max(1, bw * frac), bh, 2);
        ctx.fill();
        ctx.strokeStyle = isTank ? 'rgba(255,231,178,0.65)' : 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1;
        rr(bx + 0.5, by + 0.5, bw - 1, bh - 1, 2);
        ctx.stroke();
        if (isTank) {
          ctx.strokeStyle = 'rgba(24,15,8,0.55)';
          for (const k of [1 / 3, 2 / 3]) {
            ctx.beginPath();
            ctx.moveTo(bx + bw * k, by + 1);
            ctx.lineTo(bx + bw * k, by + bh - 1);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
      drawMosquitoTags(m);
    }
  }

  function drawZones() {
    for (const z of S.zones) {
      const k = clamp(z.life / z.maxLife, 0, 1);
      const pulse = 0.9 + 0.1 * Math.sin(S.now * 0.01 + z.x);
      ctx.save();
      const g = ctx.createRadialGradient(z.x, z.y, 2, z.x, z.y, z.r * pulse);
      g.addColorStop(0, hexA(z.color, 0.3 * k));
      g.addColorStop(0.55, hexA(z.color, 0.16 * k));
      g.addColorStop(1, hexA(z.color, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.r * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hexA(z.color, 0.35 * k);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.r * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawLaneFx() {
    for (const z of S.laneFx) {
      const k = clamp(z.life / z.maxLife, 0, 1);
      const x0 = laneLeft(z.lane);
      const top = L.fieldTop;
      const bot = L.dockTop;
      const g = ctx.createLinearGradient(0, bot, 0, top);
      g.addColorStop(0, hexA(z.color, 0.26 * k));
      g.addColorStop(0.55, hexA(z.color, 0.13 * k));
      g.addColorStop(1, hexA(z.color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x0, top, L.laneW, bot - top);
      ctx.strokeStyle = hexA(z.color, 0.24 * k);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x0 + 1, top);
      ctx.lineTo(x0 + 1, bot);
      ctx.moveTo(x0 + L.laneW - 1, top);
      ctx.lineTo(x0 + L.laneW - 1, bot);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const t = (S.now * 0.00022 + i * 0.23) % 1;
        const x = x0 + L.laneW * (0.2 + 0.6 * ((i * 0.37) % 1));
        const y = bot - (bot - top) * t;
        ctx.fillStyle = hexA(z.color, 0.16 * k * (1 - t));
        ctx.beginPath();
        ctx.arc(x, y, 8 + 10 * t, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawArcs() {
    for (const a of S.arcs) {
      const k = clamp(a.life / a.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = k;
      ctx.strokeStyle = a.color;
      ctx.shadowColor = a.color;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < a.points.length; i++) {
        const p = a.points[i];
        const jx = i === 0 ? 0 : rand(-4, 4);
        const jy = i === 0 ? 0 : rand(-4, 4);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x + jx, p.y + jy);
      }
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#fff6dd';
      ctx.shadowBlur = 0;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawBeams() {
    for (const b of S.beams) {
      const k = clamp(b.life / b.maxLife, 0, 1);
      ctx.save();
      const g = ctx.createLinearGradient(0, L.fieldTop, 0, L.dockTop);
      g.addColorStop(0, hexA(b.color, 0.1 * k));
      g.addColorStop(0.75, hexA(b.color, 0.5 * k));
      g.addColorStop(1, hexA(b.color, 0.95 * k));
      ctx.fillStyle = g;
      ctx.fillRect(b.x - b.w / 2, L.fieldTop, b.w, L.dockTop - L.fieldTop);
      ctx.fillStyle = `rgba(255,250,235,${0.75 * k})`;
      ctx.fillRect(b.x - 2, L.fieldTop, 4, L.dockTop - L.fieldTop);
      ctx.restore();
    }
  }

  function drawBlasts() {
    for (const b of S.blasts) {
      if (b.delay > 0) {
        const k = 1 - clamp(b.delay / b.maxDelay, 0, 1);
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.3 * Math.sin(S.now * 0.02);
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * (1.25 - k * 0.25), 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 3; i++) {
          const a = S.now * 0.006 + (i * Math.PI * 2) / 3;
          const d = b.r * (1.2 - k * 0.7);
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else {
        const k = clamp(b.life / 0.45, 0, 1);
        ctx.save();
        const g = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, b.r * (1.5 - k * 0.5));
        g.addColorStop(0, `rgba(255,250,230,${0.9 * k})`);
        g.addColorStop(0.35, hexA(b.color, 0.55 * k));
        g.addColorStop(1, hexA(b.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * (1.5 - k * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawStrikes() {
    for (const s of S.strikes) {
      const k = clamp(s.life / s.maxLife, 0, 1);
      const t = 1 - k;
      const e = 1 - Math.pow(1 - t, 2.4);
      const x = s.x0 + (s.x1 - s.x0) * e;
      const y = s.y0 + (s.y1 - s.y0) * e - Math.sin(t * Math.PI) * 30;
      const cs = Math.max(20, L.cw * (0.9 - 0.25 * e));
      ctx.save();
      ctx.globalAlpha = Math.min(1, k * 2.6);
      ctx.strokeStyle = hexA(s.color, 0.4 * k);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s.x0, s.y0);
      for (let i = 1; i <= 6; i++) {
        const tt = (i / 6) * e;
        ctx.lineTo(
          s.x0 + (s.x1 - s.x0) * tt,
          s.y0 + (s.y1 - s.y0) * tt - Math.sin(tt * Math.PI) * 30
        );
      }
      ctx.stroke();
      ctx.translate(x, y);
      ctx.rotate((s.family === 'burst' ? 0.5 : -0.28) * Math.sin(t * Math.PI));
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = hexA(s.color, 0.34);
      rr(-cs / 2, -cs / 2, cs, cs, Math.max(4, cs * 0.14));
      ctx.fill();
      ctx.strokeStyle = hexA(s.color, 0.85);
      ctx.lineWidth = 1.6;
      rr(-cs / 2, -cs / 2, cs, cs, Math.max(4, cs * 0.14));
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.scale(0.72, 0.72);
      drawToolIcon(s.level, cs * 0.42);
      ctx.restore();
    }
  }

  function drawScreenFlash() {
    if (S.screenFlash > 0.01) {
      ctx.fillStyle = `rgba(255,244,210,${S.screenFlash * 0.55})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (S.storm > 0.01) {
      const cx = OX + VW / 2;
      const cy = (L.fieldTop + H) / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(S.now * 0.006);
      for (let i = 0; i < 3; i++) {
        const a = S.storm * (0.07 + i * 0.03);
        ctx.strokeStyle = hexA(S.stormColor || TOOLS[6].color, a);
        ctx.lineWidth = 34 - i * 9;
        ctx.beginPath();
        ctx.arc(0, 0, VW * (0.35 + i * 0.22), 0, Math.PI * 1.6);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawRings() {
    for (const r of S.rings) {
      const a = clamp(r.life / r.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a * 0.75;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = a * 0.3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawParticles() {
    for (const p of S.parts) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawToasts() {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of S.toasts) {
      const k = t.t / t.dur;
      const a = k < 0.12 ? k / 0.12 : k > 0.75 ? (1 - k) / 0.25 : 1;
      ctx.globalAlpha = clamp(a, 0, 1) * 0.95;
      const y = L.dockTop - 62 - k * 10;
      ctx.font = `600 13px ${UI_FONT}`;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillText(t.text, OX + VW / 2 + 1, y + 1);
      ctx.fillStyle = '#ffe9c7';
      ctx.fillText(t.text, OX + VW / 2, y);
    }
    ctx.restore();
  }

  function drawDock() {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = -10;
    const g = ctx.createLinearGradient(0, L.dockTop, 0, H);
    g.addColorStop(0, '#24251d');
    g.addColorStop(0.42, '#191b15');
    g.addColorStop(1, '#10110d');
    ctx.fillStyle = g;
    rr(OX - 2, L.dockTop, VW + 4, H - L.dockTop + 4, 22);
    ctx.fill();
    ctx.restore();

    const edge = ctx.createLinearGradient(0, L.dockTop, 0, L.dockTop + 18);
    edge.addColorStop(0, 'rgba(224,177,92,0.10)');
    edge.addColorStop(1, 'rgba(224,177,92,0)');
    ctx.fillStyle = edge;
    ctx.fillRect(OX, L.dockTop, VW, 18);

    ctx.strokeStyle = 'rgba(224,177,92,0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(OX + 20, L.dockTop + 0.5);
    ctx.lineTo(OX + VW - 20, L.dockTop + 0.5);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,238,210,0.05)';
    ctx.beginPath();
    ctx.moveTo(OX + 28, L.dockTop + 4.5);
    ctx.lineTo(OX + VW - 28, L.dockTop + 4.5);
    ctx.stroke();

    const y = L.spaceY + 5;
    if (SAVE.carry.length) {
      ctx.save();
      for (let i = 0; i < SAVE.carry.length; i += 1) {
        const item = SAVE.carry[i];
        const r = carrySlotRect(i);
        ctx.fillStyle = 'rgba(7,16,16,0.72)';
        rr(r.x, r.y, r.w, r.h, 5);
        ctx.fill();
        ctx.strokeStyle = 'rgba(143,211,199,0.42)';
        ctx.lineWidth = 1;
        rr(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 4.5);
        ctx.stroke();
        drawCarryIcon(item, r.x + r.w / 2, r.y + r.h / 2, Math.min(r.w, r.h) - 4);
      }
      ctx.restore();
    }

    const buy = staminaBuyRect();
    const barW = 42;
    const stRight = buy.x - 7;
    const stX = stRight - barW;
    ctx.textAlign = 'right';
    ctx.font = `500 10px ${UI_FONT}`;
    ctx.fillStyle = S.staminaFlash > 0 ? '#ff8b7d' : 'rgba(230,240,235,0.5)';
    ctx.fillText('体' + Math.floor(S.stamina) + '/' + S.staminaMax, stX - 6, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(4,10,10,0.55)';
    rr(stX, y - 3.5, barW, 7, 3.5);
    ctx.fill();
    const sf = clamp(S.stamina / S.staminaMax, 0, 1);
    const sc = S.stamina < PRODUCE_COST ? '#ff6b5e' : sf < 0.34 ? '#ffd166' : '#8fd3c7';
    if (sf > 0) {
      ctx.fillStyle = sc;
      ctx.shadowColor = sc;
      ctx.shadowBlur = S.staminaFlash > 0 ? 10 : 4;
      rr(stX, y - 3.5, Math.max(7, barW * sf), 7, 3.5);
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    ctx.fillStyle = 'rgba(143,211,240,0.12)';
    rr(buy.x, buy.y, buy.w, buy.h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(143,211,240,0.45)';
    ctx.lineWidth = 1;
    rr(buy.x + 0.5, buy.y + 0.5, buy.w - 1, buy.h - 1, 7.5);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#a9dcf2';
    ctx.font = `700 14px ${UI_FONT}`;
    ctx.fillText('+', buy.x + buy.w / 2, buy.y + buy.h / 2 + 0.5);
    ctx.restore();
  }

  function drawCarryIcon(item, cx, cy, size) {
    const half = size / 2;
    ctx.save();
    ctx.translate(cx, cy);
    if (item.type === 'tool') {
      drawToolIcon(item.level, half * 0.9);
    } else {
      const c = '#8fd3c7';
      const u = half * 0.68;
      const w = u * 1.7;
      const h = u * 0.62;
      ctx.strokeStyle = c;
      ctx.fillStyle = hexA(c, 0.18);
      ctx.lineWidth = 1.2;
      ctx.lineJoin = 'round';
      rr(-w / 2, -h * 0.35, w, h, Math.max(1.5, u * 0.16));
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([2, 2]);
      rr(-w / 2, -h * 1.42, w, h, Math.max(1.5, u * 0.16));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(0, -h * 1.35);
      ctx.lineTo(0, -h * 1.18);
      ctx.moveTo(-u * 0.28, -h * 1.32);
      ctx.lineTo(0, -h * 1.38);
      ctx.lineTo(u * 0.28, -h * 1.32);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBubbleShop() {
    if (!bubbleShopVisible()) return;
    const p = bubbleShopPos();
    const left = clamp(S.bubbleShowT / 7, 0, 1);
    const pulse = 0.5 + 0.5 * Math.sin(S.bubblePulse * 7);
    ctx.save();
    ctx.globalAlpha = Math.min(1, left * 8);

    const halo = ctx.createRadialGradient(p.x, p.y, p.r * 0.45, p.x, p.y, p.r * 2.1);
    halo.addColorStop(0, 'rgba(143,211,199,' + (0.16 + pulse * 0.1).toFixed(2) + ')');
    halo.addColorStop(1, 'rgba(143,211,199,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.shadowColor = 'rgba(143,211,199,' + (0.35 + pulse * 0.3).toFixed(2) + ')';
    ctx.shadowBlur = 9 + pulse * 8;
    const bg = ctx.createLinearGradient(0, p.y - p.r, 0, p.y + p.r);
    bg.addColorStop(0, '#213630');
    bg.addColorStop(1, '#0c1714');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(143,211,199,0.82)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,209,102,0.9)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 4.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
    ctx.stroke();

    drawCarryIcon(bubbleRewardItem(S.bubbleLevel), p.x, p.y - 1.5, 19);

    const cost = bubbleDiamondCost();
    const enough = SAVE.diamonds >= cost;
    const pills = bubbleActionRects();
    const drawAction = (r, color, ok) => {
      ctx.globalAlpha = ok ? 1 : 0.4;
      ctx.fillStyle = hexA(color, 0.14);
      rr(r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.strokeStyle = hexA(color, 0.55);
      ctx.lineWidth = 1;
      rr(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 7.5);
      ctx.stroke();
    };

    drawAction(pills.ad, '#8fd3c7', true);
    const acx = pills.ad.x + pills.ad.w / 2;
    const acy = pills.ad.y + pills.ad.h / 2;
    ctx.strokeStyle = '#8fd3c7';
    ctx.lineWidth = 1;
    rr(acx - 6.5, acy - 4, 13, 8, 2);
    ctx.stroke();
    ctx.fillStyle = '#8fd3c7';
    ctx.beginPath();
    ctx.moveTo(acx - 1.5, acy - 2.6);
    ctx.lineTo(acx + 3, acy);
    ctx.lineTo(acx - 1.5, acy + 2.6);
    ctx.closePath();
    ctx.fill();

    drawAction(pills.buy, '#8fd3f0', enough);
    drawDiamondIcon(pills.buy.x + 11, acy, 3.2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 8.5px ${UI_FONT}`;
    ctx.fillStyle = enough ? '#a9dcf2' : '#ff8b7d';
    ctx.fillText(String(cost), pills.buy.x + 19.5, acy + 0.5);
    ctx.restore();
  }

  function drawGrid() {
    const full = freeCount() === 0;
    for (let r = 0; r < S.rows; r++) {
      for (let c = 0; c < COLS; c++) {
        const q = cellRect(c, r);
        const gg = ctx.createLinearGradient(0, q.y, 0, q.y + q.h);
        gg.addColorStop(0, 'rgba(232,220,196,0.075)');
        gg.addColorStop(1, 'rgba(210,190,154,0.028)');
        ctx.fillStyle = gg;
        rr(q.x, q.y, q.w, q.h, 12);
        ctx.fill();
        ctx.strokeStyle = 'rgba(232,220,196,0.11)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,238,214,0.045)';
        ctx.beginPath();
        ctx.moveTo(q.x + 8, q.y + 1);
        ctx.lineTo(q.x + q.w - 8, q.y + 1);
        ctx.stroke();
      }
    }

    if (full) {
      const a = 0.18 + 0.12 * Math.sin(S.now * 0.008);
      ctx.save();
      ctx.strokeStyle = `rgba(255,107,94,${a + 0.2})`;
      ctx.lineWidth = 3;
      ctx.shadowColor = '#ff6b5e';
      ctx.shadowBlur = 14;
      rr(L.gx - 5, L.gy - 5, L.gridW + 10, L.gridH + 10, 16);
      ctx.stroke();
      ctx.restore();
    }

    const pv = dragPreview();
    if (pv) {
      const color = !pv.valid
        ? '#ff6b5e'
        : pv.merge
          ? '#ffb26b'
          : pv.kind === 'item'
            ? '#8fd3c7'
            : '#e9dfcc';
      ctx.save();
      for (const cell of pv.cells) {
        const rct = cellRect(cell.c, cell.r);
        ctx.fillStyle = !pv.valid ? 'rgba(255,107,94,0.16)' : hexA(color, 0.13);
        rr(rct.x, rct.y, rct.w, rct.h, 12);
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      const first = cellRect(pv.cells[0].c, pv.cells[0].r);
      const last = cellRect(pv.cells[pv.cells.length - 1].c, pv.cells[pv.cells.length - 1].r);
      const bw = last.x - first.x + last.w;
      const bh = last.y - first.y + last.h;
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = hexA(color, 0.75);
      ctx.lineWidth = 1.5;
      rr(first.x - 2, first.y - 2, bw + 4, bh + 4, 14);
      ctx.stroke();
      ctx.setLineDash([]);
      const label = !pv.valid
        ? pv.hint || '放不下'
        : pv.hint
          ? pv.hint
          : pv.merge
            ? pv.size
              ? '合成 ' + pv.size + ' 格'
              : '合成'
            : pv.kind === 'item'
              ? '换位'
              : pv.cells.length + ' 格';
      const lx = first.x + bw / 2;
      const ly = first.y - 11;
      ctx.font = `700 10px ${UI_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(label).width + 14;
      ctx.fillStyle = 'rgba(12,16,16,0.85)';
      rr(lx - tw / 2, ly - 8, tw, 16, 8);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.fillText(label, lx, ly + 0.5);
      ctx.restore();
    }
  }

  function drawToolIcon(level, r) {
    const def = TOOLS[level];
    const c = def.color;
    const tier = def.tier;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = c;
    ctx.fillStyle = c;
    ctx.shadowColor = c;
    if (tier >= 3) ctx.shadowBlur = r * 0.55;

    if (def.family === 'control') {
      if (tier === 1) {
        ctx.lineWidth = Math.max(1.4, r * 0.14);
        ctx.shadowBlur = r * 0.5;
        ctx.beginPath();
        const turns = Math.PI * 4.2;
        for (let a = 0; a <= turns; a += 0.1) {
          const t = a / turns;
          const rad = r * (0.16 + 0.78 * t);
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffb26b';
        ctx.shadowColor = '#ffb26b';
        ctx.shadowBlur = r * 0.7;
        ctx.beginPath();
        ctx.arc(Math.cos(turns) * r * 0.94, Math.sin(turns) * r * 0.94, Math.max(1.6, r * 0.1), 0, Math.PI * 2);
        ctx.fill();
      } else if (tier === 2) {
        ctx.lineWidth = Math.max(1.3, r * 0.11);
        ctx.fillStyle = hexA(c, 0.22);
        rr(-r * 0.36, -r * 0.12, r * 0.72, r * 0.92, r * 0.2);
        ctx.fill();
        ctx.stroke();
        rr(-r * 0.19, -r * 0.42, r * 0.38, r * 0.3, r * 0.06);
        ctx.stroke();
        rr(-r * 0.27, -r * 0.62, r * 0.54, r * 0.2, r * 0.08);
        ctx.fillStyle = c;
        ctx.fill();
        ctx.fillStyle = hexA(c, 0.75);
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(r * (0.46 + i * 0.14), -r * (0.5 - i * 0.16), Math.max(1.2, r * 0.06), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = hexA('#0c1a1c', 0.5);
        ctx.fillRect(-r * 0.24, r * 0.16, r * 0.48, r * 0.1);
        ctx.fillRect(-r * 0.24, r * 0.36, r * 0.48, r * 0.1);
      } else {
        ctx.save();
        ctx.rotate(-0.58);
        ctx.lineWidth = Math.max(1.6, r * 0.13);
        ctx.beginPath();
        ctx.moveTo(0, r * 0.86);
        ctx.lineTo(0, r * 0.12);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.3, r * 0.42, r * 0.56, 0, 0, Math.PI * 2);
        ctx.fillStyle = hexA(c, 0.16);
        ctx.fill();
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.strokeStyle = hexA(c, 0.7);
        for (let i = -2; i <= 2; i++) {
          const yy = -r * 0.3 + i * r * 0.16;
          const ww = r * 0.4 * Math.sqrt(Math.max(0, 1 - (i * 0.29) ** 2));
          ctx.beginPath();
          ctx.moveTo(-ww, yy);
          ctx.lineTo(ww, yy);
          ctx.stroke();
        }
        for (let i = -2; i <= 2; i++) {
          const xx = i * r * 0.14;
          const hh = r * 0.52 * Math.sqrt(Math.max(0, 1 - (i * 0.26) ** 2));
          ctx.beginPath();
          ctx.moveTo(xx, -r * 0.3 - hh);
          ctx.lineTo(xx, -r * 0.3 + hh);
          ctx.stroke();
        }
        ctx.restore();
        ctx.strokeStyle = hexA(c, 0.55);
        ctx.lineWidth = Math.max(1.2, r * 0.08);
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(r * 0.24, -r * 0.62, r * 0.2 + i * r * 0.14, -1.9, -0.5);
          ctx.stroke();
        }
      }
    } else if (def.family === 'burst') {
      if (tier === 1) {
        ctx.lineWidth = Math.max(1.3, r * 0.09);
        ctx.beginPath();
        ctx.moveTo(-r * 0.52, -r * 0.5);
        ctx.lineTo(r * 0.52, -r * 0.5);
        ctx.lineTo(r * 0.27, r * 0.06);
        ctx.lineTo(-r * 0.27, r * 0.06);
        ctx.closePath();
        ctx.fillStyle = hexA(c, 0.28);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.5);
        ctx.lineTo(0, -r * 0.86);
        ctx.stroke();
        ctx.fillStyle = c;
        ctx.shadowBlur = r * 0.7;
        ctx.beginPath();
        ctx.arc(0, r * 0.18, r * 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = hexA(c, 0.6);
        ctx.lineWidth = 1.2;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(i * r * 0.22, r * 0.32);
          ctx.lineTo(i * r * 0.34, r * 0.66);
          ctx.stroke();
        }
      } else if (tier === 2) {
        ctx.lineWidth = Math.max(1.3, r * 0.085);
        ctx.beginPath();
        ctx.moveTo(-r * 0.58, -r * 0.58);
        ctx.lineTo(r * 0.58, -r * 0.58);
        ctx.lineTo(r * 0.3, 0);
        ctx.lineTo(-r * 0.3, 0);
        ctx.closePath();
        ctx.fillStyle = hexA(c, 0.26);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, r * 0.72);
        ctx.lineWidth = Math.max(1.6, r * 0.12);
        ctx.stroke();
        ctx.strokeStyle = '#ffe9a3';
        ctx.lineWidth = Math.max(1.2, r * 0.08);
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = r * 0.8;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * r * 0.14, -r * 0.28);
          ctx.lineTo(s * r * 0.5, -r * 0.14);
          ctx.lineTo(s * r * 0.24, -r * 0.02);
          ctx.lineTo(s * r * 0.58, r * 0.2);
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
      } else {
        ctx.lineWidth = Math.max(1.4, r * 0.1);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 3;
          const px = Math.cos(a) * r * 0.52;
          const py = Math.sin(a) * r * 0.52;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = hexA(c, 0.2);
        ctx.fill();
        ctx.stroke();
        ctx.shadowColor = c;
        ctx.shadowBlur = r * 0.85;
        ctx.lineWidth = Math.max(1.6, r * 0.11);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(r * 0.98, 0);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      if (tier === 1 || tier === 2) {
        const wide = tier === 2 ? 1.18 : 1;
        ctx.lineWidth = Math.max(1.3, r * 0.09);
        ctx.fillStyle = hexA(c, 0.16);
        rr(-r * 0.5 * wide, -r * 0.62, r * wide, r * 1.24, r * 0.16);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = hexA(c, 0.55);
        rr(-r * 0.3 * wide, -r * 0.4, r * 0.6 * wide, r * 0.78, r * 0.1);
        ctx.fill();
        ctx.fillStyle = '#ffe9b0';
        ctx.shadowColor = '#ffcf7a';
        ctx.shadowBlur = r * 0.9;
        rr(-r * 0.16 * wide, -r * 0.26, r * 0.32 * wide, r * 0.5, r * 0.07);
        ctx.fill();
        ctx.shadowBlur = 0;
        if (tier === 2) {
          ctx.strokeStyle = hexA(c, 0.7);
          ctx.lineWidth = 1.2;
          rr(-r * 0.72, -r * 0.5, r * 0.2, r * 1.0, r * 0.06);
          ctx.stroke();
          rr(r * 0.52, -r * 0.5, r * 0.2, r * 1.0, r * 0.06);
          ctx.stroke();
        }
        ctx.strokeStyle = hexA(c, 0.5);
        ctx.beginPath();
        ctx.moveTo(-r * 0.3, r * 0.78);
        ctx.lineTo(-r * 0.42, r * 0.92);
        ctx.moveTo(r * 0.3, r * 0.78);
        ctx.lineTo(r * 0.42, r * 0.92);
        ctx.stroke();
      } else {
        ctx.lineWidth = Math.max(1.5, r * 0.1);
        ctx.beginPath();
        ctx.moveTo(-r * 0.34, r * 0.82);
        ctx.lineTo(-r * 0.2, -r * 0.18);
        ctx.lineTo(r * 0.2, -r * 0.18);
        ctx.lineTo(r * 0.34, r * 0.82);
        ctx.closePath();
        ctx.fillStyle = hexA(c, 0.18);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = c;
        ctx.shadowColor = c;
        ctx.shadowBlur = r * 0.9;
        ctx.beginPath();
        ctx.arc(0, -r * 0.36, r * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = hexA(c, 0.75);
        ctx.lineWidth = Math.max(1.2, r * 0.08);
        for (let i = 0; i < 4; i++) {
          const a = -Math.PI * 0.9 + i * (Math.PI * 0.6);
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.42, -r * 0.36 + Math.sin(a) * r * 0.42);
          ctx.lineTo(Math.cos(a) * r * 0.72, -r * 0.36 + Math.sin(a) * r * 0.72);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function drawToolCard(level, cx, cy, w, h, opts = {}) {
    const def = TOOLS[level];
    const scale = opts.scale || 1;
    const rot = opts.rot || 0;
    const alpha = opts.alpha == null ? 1 : opts.alpha;
    const tileW = w * 0.9;
    const tileH = h * 0.9;
    if (tileW < 5 || tileH < 5) return;
    const hw = tileW / 2;
    const hh = tileH / 2;
    const u = Math.min(tileW, tileH);
    const tall = tileH > tileW * 1.25;
    const size = itemSize(level);

    ctx.save();
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);
    ctx.scale(scale, scale * (opts.squash || 1));
    ctx.globalAlpha = alpha;

    ctx.save();
    ctx.shadowColor = opts.lifted ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = opts.lifted ? 22 : 9;
    ctx.shadowOffsetY = opts.lifted ? 12 : 4;
    const g = ctx.createLinearGradient(0, -hh, 0, hh);
    g.addColorStop(0, '#2c2a22');
    g.addColorStop(0.5, '#1c1b16');
    g.addColorStop(1, '#12120e');
    ctx.fillStyle = g;
    rr(-hw, -hh, tileW, tileH, 13);
    ctx.fill();
    ctx.restore();

    ctx.save();
    rr(-hw, -hh, tileW, tileH, 13);
    ctx.clip();
    const gloss = ctx.createLinearGradient(0, -hh, 0, -hh + tileH * 0.4);
    gloss.addColorStop(0, 'rgba(255,255,255,0.055)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss;
    ctx.fillRect(-hw, -hh, tileW, tileH * 0.4);
    const tint = ctx.createLinearGradient(0, -hh, 0, hh);
    tint.addColorStop(0, hexA(def.color, 0.1));
    tint.addColorStop(0.6, hexA(def.color, 0.02));
    tint.addColorStop(1, hexA(def.color, 0.14));
    ctx.fillStyle = tint;
    ctx.fillRect(-hw, -hh, tileW, tileH);
    ctx.restore();

    ctx.strokeStyle = def.color;
    ctx.lineWidth = 1.7;
    if (opts.lifted) {
      ctx.shadowColor = def.color;
      ctx.shadowBlur = 10;
    }
    rr(-hw + 1.2, -hh + 1.2, tileW - 2.4, tileH - 2.4, 12);
    ctx.stroke();
    ctx.shadowBlur = 0;

    if (def.tier >= 4) {
      ctx.strokeStyle = 'rgba(255,209,102,0.6)';
      ctx.lineWidth = 1.2;
      rr(-hw - 2, -hh - 2, tileW + 4, tileH + 4, 15);
      ctx.stroke();
    }

    const iconR = u * (tall ? 0.32 : 0.27);
    const iconY = -tileH * (tall ? 0.13 : 0.12);
    const ig = ctx.createRadialGradient(0, iconY - iconR * 0.35, iconR * 0.1, 0, iconY, iconR);
    ig.addColorStop(0, 'rgba(28,29,23,0.96)');
    ig.addColorStop(1, 'rgba(11,12,9,0.96)');
    ctx.beginPath();
    ctx.arc(0, iconY, iconR, 0, Math.PI * 2);
    ctx.fillStyle = ig;
    ctx.fill();
    ctx.strokeStyle = hexA(def.color, 0.55);
    ctx.lineWidth = 1.2;
    ctx.stroke();

    drawToolIcon(level, iconR * 0.9);

    if (opts.showName) {
      ctx.font = `600 ${Math.max(9, Math.round(u * (tall ? 0.135 : 0.15)))}px ${UI_FONT}`;
      ctx.fillStyle = 'rgba(240,232,214,0.92)';
      ctx.fillText(def.name, 0, tall ? tileH * 0.27 : tileH * 0.36);
    }

    if (tall) {
      const pipY = tileH * (opts.showName ? 0.4 : 0.34);
      const pw = Math.min(tileW * 0.62, 44);
      const gap = 3;
      const total = pw + (size - 1) * gap;
      for (let i = 0; i < size; i++) {
        ctx.fillStyle = hexA(def.color, i === 0 ? 0.8 : 0.45);
        rr(-total / 2 + i * (pw / size + gap), pipY, pw / size, 3, 1.5);
        ctx.fill();
      }
    }

    const br = Math.max(8, u * 0.115);
    ctx.beginPath();
    ctx.arc(hw - br * 0.75, -hh + br * 0.75, br, 0, Math.PI * 2);
    ctx.fillStyle = def.tier >= MAX_TIER ? '#d9a53a' : 'rgba(9,18,22,0.92)';
    ctx.fill();
    ctx.strokeStyle = hexA(def.color, 0.7);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = def.tier >= MAX_TIER ? '#2a1c0c' : '#e8f6f2';
    ctx.font = `700 ${Math.round(br * 1.1)}px ${UI_FONT}`;
    ctx.fillText(String(def.tier), hw - br * 0.75, -hh + br * 0.82);

    if (opts.carry) {
      const cr = Math.max(7, u * 0.11);
      ctx.beginPath();
      ctx.arc(-hw + cr * 0.9, -hh + cr * 0.9, cr, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(217,165,58,0.95)';
      ctx.fill();
      ctx.fillStyle = '#2a1c0c';
      ctx.font = `700 ${Math.round(cr * 1.15)}px ${UI_FONT}`;
      ctx.fillText('遗', -hw + cr * 0.9, -hh + cr * 0.95);
    }

    ctx.restore();
  }

  function drawCoinCard(it, cx, cy, w, h, opts = {}) {
    const info = COINS[it.level] || COINS[1];
    const scale = opts.scale || 1;
    const tileW = w * 0.9;
    const tileH = h * 0.9;
    if (tileW < 5 || tileH < 5) return;
    const hw = tileW / 2;
    const hh = tileH / 2;
    const u = Math.min(tileW, tileH);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = opts.lifted ? 22 : 9;
    ctx.shadowOffsetY = opts.lifted ? 12 : 4;
    const g = ctx.createLinearGradient(0, -hh, 0, hh);
    g.addColorStop(0, '#3a3120');
    g.addColorStop(0.5, '#241f14');
    g.addColorStop(1, '#15120c');
    ctx.fillStyle = g;
    rr(-hw, -hh, tileW, tileH, 13);
    ctx.fill();
    ctx.restore();

    const tint = ctx.createLinearGradient(0, -hh, 0, hh);
    tint.addColorStop(0, hexA(info.color, 0.16));
    tint.addColorStop(1, hexA(info.color, 0.04));
    ctx.fillStyle = tint;
    rr(-hw, -hh, tileW, tileH, 13);
    ctx.fill();

    ctx.strokeStyle = hexA(info.color, 0.85);
    ctx.lineWidth = 1.6;
    if (opts.lifted) {
      ctx.shadowColor = info.color;
      ctx.shadowBlur = 10;
    }
    rr(-hw + 1.2, -hh + 1.2, tileW - 2.4, tileH - 2.4, 12);
    ctx.stroke();
    ctx.shadowBlur = 0;

    const iconR = u * 0.3;
    const iconY = -tileH * 0.11;
    drawCoinIcon(0, iconY, iconR);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#4a3208';
    ctx.font = `700 ${Math.round(iconR * 0.9)}px ${UI_FONT}`;
    ctx.fillText(String(it.value || info.value), 0, iconY + 0.5);

    ctx.fillStyle = 'rgba(240,232,214,0.92)';
    ctx.font = `600 ${Math.max(9, Math.round(u * 0.15))}px ${UI_FONT}`;
    ctx.fillText(info.name, 0, tileH * 0.36);

    const br = Math.max(8, u * 0.115);
    ctx.beginPath();
    ctx.arc(hw - br * 0.75, -hh + br * 0.75, br, 0, Math.PI * 2);
    ctx.fillStyle = it.level >= 3 ? '#d9a53a' : 'rgba(9,18,22,0.92)';
    ctx.fill();
    ctx.strokeStyle = hexA(info.color, 0.7);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = it.level >= 3 ? '#2a1c0c' : '#e8f6f2';
    ctx.font = `700 ${Math.round(br * 1.1)}px ${UI_FONT}`;
    ctx.fillText(String(it.level), hw - br * 0.75, -hh + br * 0.82);

    ctx.restore();
  }

  function drawBloodIcon(x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    const g = ctx.createLinearGradient(0, -r, 0, r * 0.9);
    g.addColorStop(0, '#ff9bb0');
    g.addColorStop(1, '#c0243c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.85, -r * 0.18, r * 0.72, r * 0.62, 0, r * 0.9);
    ctx.bezierCurveTo(-r * 0.72, r * 0.62, -r * 0.85, -r * 0.18, 0, -r);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.24, r * 0.06, r * 0.15, r * 0.27, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBloodCard(it, cx, cy, w, h, opts = {}) {
    const info = BLOODS[it.level] || BLOODS[1];
    const scale = opts.scale || 1;
    const tileW = w * 0.9;
    const tileH = h * 0.9;
    if (tileW < 5 || tileH < 5) return;
    const hw = tileW / 2;
    const hh = tileH / 2;
    const u = Math.min(tileW, tileH);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = opts.lifted ? 22 : 9;
    ctx.shadowOffsetY = opts.lifted ? 12 : 4;
    const g = ctx.createLinearGradient(0, -hh, 0, hh);
    g.addColorStop(0, '#3a2026');
    g.addColorStop(0.5, '#291419');
    g.addColorStop(1, '#170b0e');
    ctx.fillStyle = g;
    rr(-hw, -hh, tileW, tileH, 13);
    ctx.fill();
    ctx.restore();

    const tint = ctx.createLinearGradient(0, -hh, 0, hh);
    tint.addColorStop(0, hexA(info.color, 0.18));
    tint.addColorStop(1, hexA(info.color, 0.04));
    ctx.fillStyle = tint;
    rr(-hw, -hh, tileW, tileH, 13);
    ctx.fill();

    ctx.strokeStyle = hexA(info.color, 0.85);
    ctx.lineWidth = 1.6;
    if (opts.lifted) {
      ctx.shadowColor = info.color;
      ctx.shadowBlur = 10;
    }
    rr(-hw + 1.2, -hh + 1.2, tileW - 2.4, tileH - 2.4, 12);
    ctx.stroke();
    ctx.shadowBlur = 0;

    const iconR = u * 0.3;
    const iconY = -tileH * 0.11;
    drawBloodIcon(0, iconY, iconR);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff2f4';
    ctx.font = `700 ${Math.round(iconR * 0.78)}px ${UI_FONT}`;
    ctx.fillText('+' + (it.heal || info.heal), 0, iconY + iconR * 0.15);

    ctx.fillStyle = 'rgba(240,222,226,0.92)';
    ctx.font = `600 ${Math.max(9, Math.round(u * 0.15))}px ${UI_FONT}`;
    ctx.fillText(info.name, 0, tileH * 0.36);

    const br = Math.max(8, u * 0.115);
    ctx.beginPath();
    ctx.arc(hw - br * 0.75, -hh + br * 0.75, br, 0, Math.PI * 2);
    ctx.fillStyle = it.level >= 3 ? info.color : 'rgba(9,18,22,0.92)';
    ctx.fill();
    ctx.strokeStyle = hexA(info.color, 0.7);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = it.level >= 3 ? '#2a0d12' : '#ffe8ec';
    ctx.font = `700 ${Math.round(br * 1.1)}px ${UI_FONT}`;
    ctx.fillText(String(it.level), hw - br * 0.75, -hh + br * 0.82);

    ctx.restore();
  }

  function drawItem(it, cx, cy, w, h, lifted) {
    let scale = 0.35 + 0.65 * easeOutBack(clamp(it.appear, 0, 1));
    if (it.pop > 0) scale *= 1 + Math.sin(clamp(it.pop, 0, 1) * Math.PI) * 0.16;
    if (lifted) scale *= 1.08;
    if (it.coin) {
      drawCoinCard(it, cx, cy, w, h, { scale, lifted });
      return;
    }
    if (it.blood) {
      drawBloodCard(it, cx, cy, w, h, { scale, lifted });
      return;
    }
    drawToolCard(it.level, cx, cy, w, h, { scale, lifted, carry: it.carry, showName: true });
  }

  function drawProducer() {
    const q = cellRect(S.producer.col, S.producer.row);
    const cx = q.x + q.w / 2;
    const cy = q.y + q.h / 2;
    const hs = q.w * 0.44;
    const boardFull = freeCount() <= 0;
    const ready = S.stamina >= PRODUCE_COST && !boardFull && S.produceCd <= 0;
    const fam = S.producer.family;
    const famColor = fam === 'control' ? TOOLS[1].color : TOOLS[4].color;
    ctx.save();
    ctx.translate(cx, cy);

    if (S.producer.pulse > 0) {
      ctx.globalAlpha = S.producer.pulse * 0.5;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, hs * (1.25 + (1 - S.producer.pulse) * 0.5), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
    const g = ctx.createLinearGradient(0, -hs, 0, hs);
    g.addColorStop(0, '#2b3a33');
    g.addColorStop(0.55, '#1a2723');
    g.addColorStop(1, '#101916');
    ctx.fillStyle = g;
    rr(-hs, -hs, hs * 2, hs * 2, 12);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = ready ? 'rgba(255,209,102,0.85)' : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    rr(-hs + 1, -hs + 1, hs * 2 - 2, hs * 2 - 2, 11);
    ctx.stroke();

    const ringR = hs * 0.9;
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.stroke();
    let pct = 0;
    if (S.autoUnlocked) pct = 1 - clamp(S.autoT / autoProduceInterval(), 0, 1);
    else pct = clamp(S.stamina / S.staminaMax, 0, 1);
    ctx.strokeStyle = S.autoUnlocked ? 'rgba(126,222,226,0.75)' : famColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
    ctx.stroke();

    ctx.save();
    ctx.rotate(ready ? S.now * 0.0016 : 0);
    ctx.strokeStyle = ready ? '#ffd166' : '#5f7680';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -hs * 0.16, hs * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * hs * 0.15, -hs * 0.16 + Math.sin(a) * hs * 0.15);
      ctx.lineTo(Math.cos(a) * hs * 0.42, -hs * 0.16 + Math.sin(a) * hs * 0.42);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = ready ? famColor : '#7d939c';
    ctx.beginPath();
    ctx.arc(0, -hs * 0.16, hs * 0.13, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${Math.max(9, Math.round(hs * 0.24))}px ${UI_FONT}`;
    ctx.fillStyle = 'rgba(226,244,242,0.92)';
    ctx.fillText('武器台', 0, hs * 0.5);
    ctx.font = `500 ${Math.max(8, Math.round(hs * 0.19))}px ${UI_FONT}`;
    ctx.fillStyle = ready ? 'rgba(255,209,102,0.85)' : 'rgba(200,210,205,0.55)';
    ctx.fillText(S.autoUnlocked ? '自动产料' : ready ? '点按产料' : boardFull ? '棋盘已满' : '体力不足', 0, hs * 0.72);

    ctx.font = `700 ${Math.max(8, Math.round(hs * 0.17))}px ${UI_FONT}`;
    ctx.fillStyle = 'rgba(255,207,122,0.85)';
    const wbChance = Math.round(workTier2Chance() * 100);
    ctx.fillText('Lv.' + S.workLevel + (wbChance ? '·' + wbChance + '%' : ''), 0, hs * 0.9);

    const dotR = Math.max(1.8, hs * 0.06);
    const fams = activeFamilies();
    const dx0 = -(fams.length - 1) * (dotR * 2 + 3) / 2;
    for (let i = 0; i < fams.length; i++) {
      const f = fams[i];
      const col = f === 'control' ? TOOLS[1].color : TOOLS[4].color;
      ctx.beginPath();
      ctx.arc(dx0 + i * (dotR * 2 + 3), -hs * 0.72, dotR, 0, Math.PI * 2);
      ctx.fillStyle = f === fam ? col : hexA(col, 0.22);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBlockers() {
    for (const b of S.blockers) {
      const q = cellRect(b.col, b.row);
      const cx = q.x + q.w / 2;
      const cy = q.y + q.h / 2;
      const hs = q.w * 0.44;
      const web = b.type === 'web';
      if (web && b.tool) {
        drawToolCard(b.tool, cx, cy, q.w * 0.94, q.h * 0.94, { alpha: 0.9, scale: 0.96 });
      }
      ctx.save();
      ctx.translate(cx, cy);
      const g = ctx.createLinearGradient(0, -hs, 0, hs);
      if (web) {
        g.addColorStop(0, 'rgba(214,220,228,0.07)');
        g.addColorStop(1, 'rgba(150,165,175,0.03)');
      } else {
        g.addColorStop(0, 'rgba(150,208,235,0.24)');
        g.addColorStop(1, 'rgba(92,150,190,0.12)');
      }
      ctx.fillStyle = g;
      rr(-hs, -hs, hs * 2, hs * 2, 12);
      ctx.fill();
      ctx.strokeStyle = b.flash > 0 ? 'rgba(255,240,210,0.85)' : web ? 'rgba(220,228,236,0.4)' : 'rgba(168,222,246,0.5)';
      ctx.lineWidth = 1.5;
      rr(-hs + 1, -hs + 1, hs * 2 - 2, hs * 2 - 2, 11);
      ctx.stroke();

      if (web) {
        ctx.strokeStyle = 'rgba(238,244,250,0.32)';
        ctx.lineWidth = 1.1;
        for (let i = 1; i <= 3; i++) {
          ctx.beginPath();
          ctx.arc(0, 0, hs * 0.16 * i, 0, Math.PI * 2);
          ctx.stroke();
        }
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * hs * 0.08, Math.sin(a) * hs * 0.08);
          ctx.lineTo(Math.cos(a) * hs * 0.9, Math.sin(a) * hs * 0.9);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(238,244,250,0.24)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-hs * 0.72, -hs);
        ctx.lineTo(hs * 0.28, hs * 0.68);
        ctx.stroke();
        ctx.fillStyle = 'rgba(244,250,254,0.6)';
        for (const [px, py] of [[-0.44, -0.3], [0.36, 0.22], [0.18, -0.52], [0.52, -0.12]]) {
          ctx.beginPath();
          ctx.arc(hs * px, hs * py, Math.max(1.2, hs * 0.055), 0, Math.PI * 2);
          ctx.fill();
        }
        if (b.tool) {
          const wdef = TOOLS[b.tool];
          const label = '网封 · ' + wdef.name;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `700 ${Math.max(8, Math.round(hs * 0.23))}px ${UI_FONT}`;
          const tw = ctx.measureText(label).width;
          const ly = hs * 0.72;
          ctx.fillStyle = 'rgba(8,16,16,0.84)';
          rr(-tw / 2 - 5, ly - hs * 0.17, tw + 10, hs * 0.34, 4);
          ctx.fill();
          ctx.strokeStyle = hexA(wdef.color, 0.6);
          ctx.lineWidth = 0.8;
          rr(-tw / 2 - 5, ly - hs * 0.17, tw + 10, hs * 0.34, 4);
          ctx.stroke();
          ctx.fillStyle = '#eafbf2';
          ctx.fillText(label, 0, ly + 0.5);
        }
      } else {
        const xr = hs * 0.58;
        ctx.strokeStyle = 'rgba(212,244,255,0.9)';
        ctx.lineWidth = Math.max(2.2, hs * 0.13);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-xr, -xr);
        ctx.lineTo(xr, xr);
        ctx.moveTo(xr, -xr);
        ctx.lineTo(-xr, xr);
        ctx.stroke();
        ctx.lineCap = 'butt';
        ctx.strokeStyle = 'rgba(168,222,246,0.32)';
        ctx.lineWidth = 1;
        rr(-hs + 2, -hs + 2, hs * 2 - 4, hs * 2 - 4, 10);
        ctx.stroke();
      }

      if (b.flash > 0) {
        ctx.globalAlpha = b.flash * 0.4;
        ctx.fillStyle = '#fff4d8';
        rr(-hs, -hs, hs * 2, hs * 2, 12);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
  }

  function drawLockIcon(cx, cy, s, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.6, s * 0.16);
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.18, s * 0.4, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = color;
    rr(cx - s * 0.58, cy - s * 0.12, s * 1.16, s * 0.82, s * 0.14);
    ctx.fill();
    ctx.fillStyle = 'rgba(20,18,24,0.7)';
    ctx.beginPath();
    ctx.arc(cx, cy + s * 0.2, s * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSealed() {
    for (const n of S.sealed) {
      const q = cellRect(n.col, n.row);
      const cx = q.x + q.w / 2;
      const cy = q.y + q.h / 2;
      const hs = q.w * 0.44;
      const def = TOOLS[n.level];
      ctx.save();
      ctx.translate(cx, cy);

      const g = ctx.createLinearGradient(0, -hs, 0, hs);
      g.addColorStop(0, n.flash > 0 ? '#4d4b5c' : '#34323d');
      g.addColorStop(1, '#191820');
      ctx.fillStyle = g;
      rr(-hs, -hs, hs * 2, hs * 2, 12);
      ctx.fill();
      ctx.strokeStyle = n.flash > 0 ? 'rgba(255,240,210,0.8)' : 'rgba(220,225,240,0.25)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      rr(-hs + 1, -hs + 1, hs * 2 - 2, hs * 2 - 2, 11);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = 'rgba(220,225,240,0.14)';
      ctx.lineWidth = 1;
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(sx * hs * 0.85, sy * hs * 0.85);
          ctx.lineTo(sx * hs * 0.2, sy * hs * 0.1);
          ctx.lineTo(sx * hs * 0.6, -sy * hs * 0.3);
          ctx.stroke();
        }
      }

      const ps = hs * 0.72;
      ctx.save();
      ctx.translate(-hs + ps * 0.52, -hs + ps * 0.52);
      ctx.fillStyle = 'rgba(10,12,16,0.85)';
      rr(-ps / 2, -ps / 2, ps, ps, 5);
      ctx.fill();
      ctx.strokeStyle = hexA(def.color, 0.5);
      ctx.lineWidth = 1;
      rr(-ps / 2, -ps / 2, ps, ps, 5);
      ctx.stroke();
      drawToolIcon(n.level, ps * 0.42);
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawLockIcon(0, -hs * 0.12, hs * 0.55, 'rgba(235,238,248,0.58)');

      const br = Math.max(8, hs * 0.24);
      ctx.beginPath();
      ctx.arc(hs - br * 0.75, -hs + br * 0.75, br, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(20,18,24,0.9)';
      ctx.fill();
      ctx.fillStyle = def.color;
      ctx.font = `700 ${Math.round(br * 1.05)}px ${UI_FONT}`;
      ctx.fillText(String(def.tier), hs - br * 0.75, -hs + br * 0.8);

      const bw = hs * 1.35;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(-bw / 2, hs * 0.62, bw, 3);
      ctx.fillStyle = 'rgba(255,209,102,0.75)';
      ctx.fillRect(-bw / 2, hs * 0.62, bw * (1 - n.dust / n.maxDust), 3);
      ctx.fillStyle = 'rgba(235,238,248,0.66)';
      ctx.font = `500 ${Math.max(7, Math.round(hs * 0.2))}px ${UI_FONT}`;
      ctx.fillText('再击杀 ' + n.dust, 0, hs * 0.8);
      ctx.restore();
    }
  }

  function drawDrops() {
    for (const d of S.drops) {
      const k = clamp(d.t / d.dur, 0, 1);
      const e = 1 - (1 - k) * (1 - k);
      const x = lerp(d.x, d.tx, e);
      const y = lerp(d.y, d.ty, e) - Math.sin(k * Math.PI) * 28;
      const color = d.color || TOOLS[d.level].color;
      ctx.save();
      ctx.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1;
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(x, y, (d.tier || 1) >= 2 ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      if ((d.tier || 1) >= 2) {
        ctx.fillStyle = '#241a12';
        ctx.font = `700 8px ${UI_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(d.tier), x, y + 0.5);
      }
      ctx.restore();
    }
  }

  function drawFloats() {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of S.floats) {
      const a = clamp(f.life / f.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.font = `700 ${f.size}px ${UI_FONT}`;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  function drawNests() {
    for (const n of S.nests) {
      const q = cellRect(n.col, n.row);
      const cx = q.x + q.w / 2;
      const cy = q.y + q.h / 2 - q.h * 0.09;
      const r = q.w * 0.29;
      const pulse = 0.94 + 0.06 * Math.sin(S.now * 0.006 + n.id);
      const accent = '#ff9f68';

      ctx.save();
      ctx.translate(cx, cy);

      const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.1);
      glow.addColorStop(0, 'rgba(255,159,104,0.14)');
      glow.addColorStop(1, 'rgba(255,159,104,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.55, r * 0.9, r * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();

      const g = ctx.createRadialGradient(-r * 0.25, -r * 0.3, 2, 0, 0, r * pulse);
      g.addColorStop(0, n.flash > 0 ? '#fff0d0' : '#6b4a33');
      g.addColorStop(0.6, n.flash > 0 ? '#ffd8a8' : '#3d2a1d');
      g.addColorStop(1, '#241710');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(255,159,104,${0.4 + 0.25 * Math.sin(S.now * 0.008)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * pulse, 0, Math.PI * 2);
      ctx.stroke();

      const breeding = n.breedLeft > 0;
      const breedK = breeding ? clamp(1 - n.breedT / n.maxBreedT, 0, 1) : 1;
      ctx.strokeStyle = breeding ? 'rgba(255,159,104,0.22)' : 'rgba(143,211,199,0.18)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = breeding ? accent : '#8fd3c7';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * breedK);
      ctx.stroke();
      ctx.lineCap = 'butt';

      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.4;
        ctx.fillStyle = '#ffe0b2';
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.16, r * 0.22, a, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = accent;
      ctx.font = `700 ${Math.max(9, Math.round(r * 0.5))}px ${UI_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('巢', 0, -r * 0.02);

      const br = Math.max(7, r * 0.34);
      ctx.beginPath();
      ctx.arc(r * 0.95, -r * 0.95, br, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(25,16,12,0.92)';
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#ffe5c8';
      ctx.font = `700 ${Math.round(br * 1.05)}px ${UI_FONT}`;
      ctx.fillText('拍', r * 0.95, -r * 0.92);

      const bw = q.w * 0.64;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(-bw / 2, -q.h / 2 + 5, bw, 3);
      ctx.fillStyle = accent;
      ctx.fillRect(-bw / 2, -q.h / 2 + 5, bw * clamp(n.hp / n.maxHp, 0, 1), 3);

      const line1 = '手拍';
      const line2 = breeding ? Math.max(1, Math.ceil(n.breedT)) + 's繁衍' : '已成熟';
      ctx.font = `700 ${Math.max(8, Math.min(10, Math.round(q.w * 0.14)))}px ${UI_FONT}`;
      const tw = Math.max(ctx.measureText(line1).width, ctx.measureText(line2).width) + 10;
      const pillY = q.h / 2 - 22;
      ctx.fillStyle = 'rgba(22,14,9,0.82)';
      rr(-tw / 2, pillY, tw, 21, 8);
      ctx.fill();
      ctx.fillStyle = '#ffcf9a';
      ctx.fillText(line1, 0, pillY + 7);
      ctx.fillStyle = breeding ? '#ffb26b' : '#8fd3c7';
      ctx.fillText(line2, 0, pillY + 15.5);
      ctx.restore();
    }
  }

  function drawTurrets() {
    for (const t of S.turrets) {
      const def = TOOLS[t.level];
      const td = TURRET[t.level];
      const x = laneCenter(t.lane);
      const baseY = L.biteY + 8;
      const topTier = def.tier >= 4;
      const w = topTier ? Math.min(VW - 16, L.laneW * 3.05) : L.laneW * 0.82;
      const h = topTier ? 21 : 16;
      const dx = topTier ? clamp(x, OX + w / 2 + 3, OX + VW - w / 2 - 3) : x;
      const k = clamp(t.strike || 0, 0, 1);
      const age = t.maxT - t.t;
      const intro = age < 0.22 ? 1 + (1 - age / 0.22) * 0.18 : 1;
      const scale = intro + k * 0.05;
      const p = clamp(t.t / t.maxT, 0, 1);

      if (topTier) {
        const line = ctx.createLinearGradient(OX, 0, OX + VW, 0);
        line.addColorStop(0, hexA(def.color, 0));
        line.addColorStop(0.5, hexA(def.color, 0.22 + 0.16 * k));
        line.addColorStop(1, hexA(def.color, 0));
        ctx.fillStyle = line;
        ctx.fillRect(OX + 2, baseY - 5, VW - 4, 3);
      }

      const auraR = topTier ? w * 0.62 : L.laneW * 0.46;
      const aura = ctx.createRadialGradient(dx, baseY - 2, 1, dx, baseY - 2, auraR);
      aura.addColorStop(0, hexA(def.color, (topTier ? 0.25 : 0.14) + 0.12 * k));
      aura.addColorStop(1, hexA(def.color, 0));
      ctx.fillStyle = aura;
      ctx.fillRect(dx - auraR, baseY - 30, auraR * 2, 34);

      if (topTier) {
        ctx.save();
        ctx.translate(dx, baseY - h / 2);
        ctx.rotate(S.now * 0.0013 * (def.family === 'burst' ? 1 : -1));
        ctx.strokeStyle = hexA(def.color, 0.28 + 0.2 * k);
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.ellipse(0, 0, w * 0.56, h * 1.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        for (let i = 0; i < 4; i += 1) {
          const a = i * Math.PI / 2;
          ctx.fillStyle = hexA('#ffd166', 0.5 + 0.35 * k);
          ctx.beginPath();
          ctx.arc(Math.cos(a) * w * 0.56, Math.sin(a) * h * 1.5, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.translate(dx, baseY - h / 2);
      ctx.scale(scale, scale);

      if (topTier) {
        const bg = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
        bg.addColorStop(0, 'rgba(7,13,13,0.96)');
        bg.addColorStop(0.5, hexA(def.color, 0.2 + 0.1 * k));
        bg.addColorStop(1, 'rgba(7,13,13,0.96)');
        ctx.fillStyle = bg;
      } else {
        ctx.fillStyle = 'rgba(8,14,14,0.9)';
      }
      rr(-w / 2, -h / 2, w, h, 7);
      ctx.fill();
      ctx.strokeStyle = topTier ? '#ffd166' : hexA(def.color, 0.5 + 0.3 * k);
      ctx.lineWidth = topTier ? 1.7 : 1.2;
      rr(-w / 2, -h / 2, w, h, 7);
      ctx.stroke();

      if (topTier) {
        ctx.strokeStyle = hexA(def.color, 0.45 + 0.25 * k);
        ctx.lineWidth = 1;
        rr(-w / 2 + 1.8, -h / 2 + 1.8, w - 3.6, h - 3.6, 6);
        ctx.stroke();
        ctx.strokeStyle = hexA('#ffd166', 0.35 + 0.3 * k);
        ctx.lineWidth = 0.9;
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(side * (w / 2 - 10), 0);
          ctx.rotate(Math.PI / 4);
          ctx.strokeRect(-2.2, -2.2, 4.4, 4.4);
          ctx.restore();
        }
      }

      if (td && t.t <= 1.15) {
        const pulse = 0.5 + 0.5 * Math.sin(S.now * 0.028);
        ctx.strokeStyle = hexA(def.color, 0.32 + 0.46 * pulse);
        ctx.lineWidth = 1.4;
        rr(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4, 8);
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(-w / 2 + (topTier ? 10 : 9), 0);
      drawToolIcon(t.level, topTier ? 6.4 : 5.5);
      ctx.restore();

      ctx.textBaseline = 'middle';
      if (topTier) {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffe6a8';
        ctx.font = `700 8px ${UI_FONT}`;
        ctx.fillText(def.name, -w / 2 + 20, 0.5);
        ctx.textAlign = 'right';
        ctx.fillStyle = hexA(def.color, 0.95);
        ctx.font = `700 8px ${UI_FONT}`;
        ctx.fillText(Math.max(0, t.t).toFixed(0) + 's', w / 2 - 16, 0.5);
      } else {
        ctx.textAlign = 'left';
        ctx.fillStyle = hexA(def.color, 0.94);
        ctx.font = `700 7px ${UI_FONT}`;
        ctx.fillText(Math.max(0, t.t).toFixed(0) + 's', -w / 2 + 16.5, 0.5);
      }

      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      rr(-w / 2 + 4, h / 2 - 4, w - 8, 2, 1);
      ctx.fill();
      ctx.fillStyle = def.color;
      rr(-w / 2 + 4, h / 2 - 4, (w - 8) * p, 2, 1);
      ctx.fill();
      ctx.restore();

      if (topTier) {
        const anchor = clamp(x, dx - w / 2 + 4, dx + w / 2 - 4);
        ctx.strokeStyle = hexA(def.color, 0.5);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(anchor, baseY - 10);
        ctx.lineTo(anchor, baseY - 30);
        ctx.stroke();
        ctx.fillStyle = hexA('#ffd166', 0.65 + 0.35 * k);
        ctx.beginPath();
        ctx.arc(anchor, baseY - 32, 2.3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = hexA(def.color, 0.28);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, baseY - 10);
        ctx.lineTo(x, baseY - 26);
        ctx.stroke();
      }
    }
  }

  function drawItems() {
    for (const it of S.items) {
      if (S.drag && S.drag.it === it) continue;
      const q = cellRect(it.col, it.row);
      const h = footprintHeight(it.size || 1);
      if ((it.size || 1) > 1) {
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        rr(q.x + 1, q.y + 1, q.w - 2, h - 2, 14);
        ctx.fill();
        ctx.strokeStyle = hexA(TOOLS[it.level].color, 0.2);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }
      drawItem(it, q.x + q.w / 2, q.y + h / 2, q.w, h, false);
    }
    if (S.drag) {
      const it = S.drag.it;
      const size = it.size || 1;
      const h = footprintHeight(size);
      const preview = dragPreview();
      let gx = S.drag.x;
      let gy = S.drag.y - Math.min(30, h * 0.2);
      if (preview && preview.cells && preview.cells.length) {
        const q = cellRect(preview.cells[0].c, preview.cells[0].r);
        gx = q.x + q.w / 2;
        gy = q.y + h / 2;
      }
      drawItem(it, gx, gy, L.cw, h, true);
    }
  }

  function drawDefenseBar() {
    const x = OX + 64;
    const w = VW - 78;
    const y = L.barY;
    const h = 7;
    const frac = clamp(S.life / (S.lifeMax || START_LIFE), 0, 1);
    const pulse = clamp(S.lifePulse, 0, 1);
    const col = frac > 0.5 ? '#7fe3a1' : frac > 0.25 ? '#ffd166' : '#ff6b5e';
    ctx.save();
    ctx.font = `700 11px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pulse > 0.01 ? '#fff1e8' : frac > 0.25 ? '#ffb3a7' : '#ff6b5e';
    ctx.fillText('生命 ' + Math.ceil(S.life), OX + 14, y + h / 2 + 0.5);

    ctx.fillStyle = 'rgba(4,10,10,0.55)';
    rr(x, y, w, h, h / 2);
    ctx.fill();

    if (frac > 0) {
      ctx.fillStyle = pulse > 0.01 ? '#fff0e8' : col;
      ctx.shadowColor = pulse > 0.01 ? '#ff6b5e' : col;
      ctx.shadowBlur = 8 + pulse * 12;
      rr(x, y, Math.max(h, w * frac), h, h / 2);
      ctx.fill();
    }

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(8,16,16,0.5)';
    const ticks = Math.min(20, Math.max(1, S.lifeMax || START_LIFE));
    for (let i = 1; i < ticks; i++) {
      const tx = x + (w * i) / ticks;
      ctx.fillRect(tx - 0.5, y, 1, h);
    }
    ctx.restore();
  }

  function formatTime(t) {
    const s = Math.max(0, Math.ceil(t));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function drawHud() {
    const cx = OX + VW / 2;

    const gp = clamp(S.goldPulse, 0, 1);
    const goldLabel = String(Math.floor(S.gold));
    const diaLabel = String(SAVE.diamonds);
    ctx.font = `700 12px ${UI_FONT}`;
    const goldW = 20 + ctx.measureText(goldLabel).width;
    const diaW = ctx.measureText(diaLabel).width;
    const cr = {
      x: OX + 16,
      y: L.hudY + 9,
      w: 33 + goldW + diaW,
      h: 24,
    };
    ctx.fillStyle = gp > 0.05 ? 'rgba(255,209,102,0.16)' : 'rgba(255,209,102,0.07)';
    rr(cr.x, cr.y, cr.w, cr.h, 12);
    ctx.fill();
    ctx.strokeStyle = gp > 0.05 ? 'rgba(255,224,140,0.5)' : 'rgba(255,209,102,0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawCoinIcon(cr.x + 11, cr.y + cr.h / 2, 6.5 + gp * 1.5);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${12 + gp * 3}px ${UI_FONT}`;
    ctx.fillStyle = gp > 0.05 ? '#fff4c8' : '#ffe6a8';
    ctx.fillText(goldLabel, cr.x + 21, cr.y + cr.h / 2 + 0.5);

    const splitX = cr.x + 10 + goldW;
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(splitX, cr.y + 6);
    ctx.lineTo(splitX, cr.y + cr.h - 6);
    ctx.stroke();
    drawDiamondIcon(splitX + 9, cr.y + cr.h / 2, 5.5);
    ctx.font = `700 12px ${UI_FONT}`;
    ctx.fillStyle = '#c8eeff';
    ctx.fillText(diaLabel, splitX + 16, cr.y + cr.h / 2 + 0.5);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `500 10px ${UI_FONT}`;
    ctx.fillStyle = 'rgba(230,240,235,0.5)';
    if (S.boss && S.boss.hp > 0) {
      const assault = S.bossPhase === 'assault';
      const bossCol = assault ? '#ff6b5e' : '#ffb35c';
      ctx.fillText(assault ? '蚊后 · 亲征' : '蚊后 · 指挥', cx, L.hudY + 13);
      const bw = 92;
      const bx = cx - bw / 2;
      const by = L.hudY + 20;
      ctx.fillStyle = 'rgba(4,10,10,0.6)';
      rr(bx, by, bw, 7, 3.5);
      ctx.fill();
      const frac = clamp(S.boss.hp / S.boss.maxHp, 0, 1);
      ctx.fillStyle = bossCol;
      ctx.shadowColor = bossCol;
      ctx.shadowBlur = 6;
      rr(bx, by, Math.max(3, bw * frac), 7, 3.5);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.font = `700 8px ${UI_FONT}`;
      ctx.fillStyle = assault ? '#ffd0cc' : '#ffe0b8';
      ctx.fillText(Math.ceil(S.boss.hp) + ' / ' + S.boss.maxHp, cx, L.hudY + 37);
    } else {
      ctx.fillText(S.spawned >= S.quota ? '进攻量 · 已清' : '进攻量', cx, L.hudY + 13);
      const done = S.spawned >= S.quota;
      ctx.font = `700 18px ${UI_FONT}`;
      ctx.fillStyle = done ? '#8fd3c7' : '#f4efe2';
      ctx.fillText(S.spawned + ' / ' + S.quota, cx, L.hudY + 35);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const b = pauseBtnRect();
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    rr(b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(244,239,226,0.85)';
    ctx.fillRect(b.x + 12.5, b.y + 11, 3.5, 12);
    ctx.fillRect(b.x + 19, b.y + 11, 3.5, 12);

    if (S.combo >= 2 && S.mode === 'playing') {
      const rx = OX + VW - 14;
      const ry = L.fieldTop + 13;
      const t = clamp(S.comboT / COMBO_WINDOW, 0, 1);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,209,102,0.95)';
      ctx.font = `800 ${Math.min(20, 13 + S.combo * 0.7)}px ${UI_FONT}`;
      ctx.fillText('连击 ×' + S.combo, rx, ry);
      ctx.fillStyle = 'rgba(255,209,102,0.22)';
      ctx.fillRect(rx - 52, ry + 6, 52, 2.5);
      ctx.fillStyle = 'rgba(255,209,102,0.85)';
      ctx.fillRect(rx - 52, ry + 6, 52 * t, 2.5);
    }
  }

  function drawAdOffer() {
    if (S.mode !== 'playing') return;
    const pulse = 0.5 + 0.5 * Math.sin(S.now * 0.01);

    if (S.airdrop) {
      const def = TOOLS[S.airdrop.level];
      const r = airdropCardRect();
      ctx.save();
      ctx.shadowColor = 'rgba(255,209,102,0.28)';
      ctx.shadowBlur = 10 + pulse * 6;
      ctx.fillStyle = 'rgba(18,28,24,0.9)';
      rr(r.x, r.y, r.w, r.h, 9);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = 'rgba(255,209,102,0.55)';
      ctx.lineWidth = 1.1;
      rr(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 8.5);
      ctx.stroke();

      drawToolCard(S.airdrop.level, r.x + 15, r.y + r.h / 2, 22, 22, { scale: 0.9 });

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffe6a8';
      ctx.font = `700 10px ${UI_FONT}`;
      ctx.fillText('空投 · ' + def.name, r.x + 29, r.y + 11);
      ctx.fillStyle = 'rgba(255,225,160,0.6)';
      ctx.font = `500 8px ${UI_FONT}`;
      ctx.fillText('拖到蚊道 / 点按投放', r.x + 29, r.y + 23);

      if (S.airdropDrag && S.airdropDrag.moved) {
        const d = S.airdropDrag;
        const lane = laneAtX(d.x);
        ctx.save();
        ctx.fillStyle = hexA(def.color, 0.1 + pulse * 0.06);
        ctx.fillRect(laneLeft(lane), L.fieldTop, L.laneW, L.barY - L.fieldTop);
        ctx.strokeStyle = hexA(def.color, 0.55);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(laneLeft(lane) + 1, L.fieldTop + 1, L.laneW - 2, L.barY - L.fieldTop - 2);
        ctx.restore();
        const size = itemSize(S.airdrop.level);
        drawToolCard(
          S.airdrop.level,
          d.x,
          d.y - Math.min(28, footprintHeight(size) * 0.2),
          L.cw,
          footprintHeight(size),
          { lifted: true }
        );
      }
      return;
    }

    if (!rescueOfferState()) return;
    const level = adOfferLevel();
    const def = TOOLS[level];
    const r = adFieldRect();

    ctx.save();
    ctx.shadowColor = 'rgba(255,209,102,' + (0.2 + pulse * 0.24).toFixed(2) + ')';
    ctx.shadowBlur = 10 + pulse * 6;
    ctx.fillStyle = 'rgba(20,28,24,0.9)';
    rr(r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,209,102,' + (0.5 + pulse * 0.35).toFixed(2) + ')';
    ctx.lineWidth = 1.1;
    rr(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 11.5);
    ctx.stroke();

    drawToolCard(level, r.x + 13, r.y + r.h / 2, 19, 19, { scale: 0.9 });

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe6a8';
    ctx.font = `600 9px ${UI_FONT}`;
    ctx.fillText('急救 · ' + def.name, r.x + 25, r.y + r.h / 2 + 0.5);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd166';
    ctx.font = `700 11px ${UI_FONT}`;
    ctx.fillText('▶', r.x + r.w - 7, r.y + r.h / 2 + 0.5);
  }

  function drawButton(b) {
    ctx.save();
    if (b.disabled) ctx.globalAlpha = 0.4;
    if (b.primary) {
      const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
      g.addColorStop(0, '#fbf3e3');
      g.addColorStop(1, '#eadfc9');
      ctx.fillStyle = g;
      rr(b.x, b.y, b.w, b.h, b.h / 2);
      ctx.fill();
      ctx.fillStyle = '#241a12';
      ctx.font = `700 ${b.h >= 44 ? 16 : 13}px ${UI_FONT}`;
    } else {
      ctx.fillStyle = b.ad
        ? 'rgba(143,211,199,0.14)'
        : b.small
          ? 'rgba(255,255,255,0.05)'
          : 'rgba(255,255,255,0.07)';
      rr(b.x, b.y, b.w, b.h, b.small ? 17 : b.h / 2);
      ctx.fill();
      if (b.ad) ctx.setLineDash([5, 4]);
      ctx.strokeStyle = b.ad
        ? 'rgba(143,211,199,0.65)'
        : b.small && b.on
          ? 'rgba(143,211,199,0.45)'
          : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = b.ad ? '#a9e5d8' : b.small && b.on ? '#a9e5d8' : 'rgba(244,239,226,0.85)';
      ctx.font = `600 ${b.small ? 12 : 15}px ${UI_FONT}`;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.5);
    ctx.restore();
  }

  function drawStar(cx, cy, r, filled, color) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.45;
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    if (filled) {
      ctx.fillStyle = color || '#ffd166';
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function drawSalaryChip(x, y, align) {
    const label = String(SAVE.salary);
    ctx.save();
    ctx.font = `700 12px ${UI_FONT}`;
    const w = 30 + ctx.measureText(label).width;
    const bx = align === 'right' ? x - w : x;
    ctx.fillStyle = 'rgba(255,209,102,0.08)';
    rr(bx, y, w, 26, 13);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawCoinIcon(bx + 14, y + 13, 6);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe6a8';
    ctx.fillText(label, bx + 25, y + 13.5);
    ctx.restore();
  }

  function drawDiamondChip(x, y, align) {
    const label = String(SAVE.diamonds);
    ctx.save();
    ctx.font = `700 12px ${UI_FONT}`;
    const w = 40 + ctx.measureText(label).width;
    const bx = align === 'right' ? x - w : x;
    ctx.fillStyle = 'rgba(143,211,240,0.08)';
    rr(bx, y, w, 26, 13);
    ctx.fill();
    ctx.strokeStyle = 'rgba(143,211,240,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawDiamondIcon(bx + 14, y + 13, 6);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#c8eeff';
    ctx.fillText(label, bx + 24, y + 13.5);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(200,238,255,0.5)';
    ctx.font = `700 10px ${UI_FONT}`;
    ctx.fillText('›', bx + w - 8, y + 13);
    ctx.restore();
  }

  function drawHome() {
    drawBackground();
    ctx.fillStyle = 'rgba(5,10,9,0.58)';
    ctx.fillRect(OX, 0, VW, H);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#f6efe0';
    ctx.font = `800 ${Math.round(Math.min(40, VW * 0.105))}px ${UI_FONT}`;
    ctx.fillText('灭蚊事务所', VW / 2, H * 0.14);
    ctx.fillStyle = 'rgba(232,220,196,0.5)';
    ctx.font = `500 12px ${UI_FONT}`;
    ctx.fillText('守夜工作台 · 合成工具，守住每一夜', VW / 2, H * 0.14 + 24);
    ctx.restore();

    drawSalaryChip(VW - 20, 20, 'right');
    drawDiamondChip(OX + 16, 20, 'left');

    for (let i = 0; i < LEVELS.length; i++) {
      const lv = LEVELS[i];
      const r = homeCardRect(i);
      const locked = lv.id > SAVE.unlocked;
      const stars = SAVE.stars[lv.id] || 0;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      g.addColorStop(0, locked ? 'rgba(30,36,34,0.92)' : 'rgba(40,44,36,0.96)');
      g.addColorStop(1, locked ? 'rgba(18,22,21,0.94)' : 'rgba(24,28,23,0.96)');
      ctx.fillStyle = g;
      rr(r.x, r.y, r.w, r.h, 16);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = locked ? 'rgba(255,255,255,0.07)' : i === 0 ? 'rgba(255,209,102,0.42)' : 'rgba(232,220,196,0.16)';
      ctx.lineWidth = 1.4;
      rr(r.x + 0.7, r.y + 0.7, r.w - 1.4, r.h - 1.4, 15.4);
      ctx.stroke();

      const ix = r.x + 34;
      const iy = r.y + r.h / 2;
      ctx.beginPath();
      ctx.arc(ix, iy, 20, 0, Math.PI * 2);
      ctx.fillStyle = locked ? 'rgba(255,255,255,0.04)' : hexA(i === 0 ? '#ffd166' : '#8fd3c7', 0.12);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = locked ? 'rgba(230,240,235,0.35)' : i === 0 ? '#ffd166' : '#a9e5d8';
      ctx.font = `700 17px ${UI_FONT}`;
      ctx.fillText(String(lv.id), ix, iy + 1);

      ctx.textAlign = 'left';
      ctx.fillStyle = locked ? 'rgba(230,240,235,0.35)' : '#f4efe2';
      ctx.font = `700 16px ${UI_FONT}`;
      const nameY = r.y + r.h * 0.44 + 5;
      ctx.fillText(lv.name, r.x + 66, nameY);
      if (lv.boss && !locked) {
        const nw = ctx.measureText(lv.name).width;
        ctx.font = `700 9px ${UI_FONT}`;
        ctx.fillStyle = 'rgba(255,139,125,0.85)';
        ctx.fillText('BOSS', r.x + 66 + nw + 8, nameY - 1);
      }
      ctx.fillStyle = locked ? 'rgba(230,240,235,0.2)' : 'rgba(232,220,196,0.48)';
      ctx.font = `500 9.5px ${UI_FONT}`;
      ctx.fillText(lv.desc, r.x + 66, nameY + 18);

      if (locked) {
        const lx = r.x + r.w - 30;
        ctx.strokeStyle = 'rgba(230,240,235,0.35)';
        ctx.lineWidth = 1.6;
        rr(lx - 7, iy - 3, 14, 11, 3);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(lx, iy - 3, 5, Math.PI, 0);
        ctx.stroke();
      } else {
        for (let k = 0; k < 3; k++) {
          drawStar(r.x + r.w - 58 + k * 17, iy, 6.5, k < stars, '#ffd166');
        }
      }
    }

    const wb = uiButtons().find((b) => b.id === 'workshop');
    if (wb) drawButton(wb);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(232,220,196,0.32)';
    ctx.font = `500 10px ${UI_FONT}`;
    ctx.fillText('击杀获得工资 · 在工坊强化下一夜', VW / 2, H - 18);
    ctx.restore();
  }

  function drawWorkshop() {
    drawBackground();
    ctx.fillStyle = 'rgba(5,10,9,0.72)';
    ctx.fillRect(OX, 0, VW, H);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#f6efe0';
    ctx.font = `800 ${Math.round(Math.min(30, VW * 0.082))}px ${UI_FONT}`;
    ctx.fillText('工坊', VW / 2, H * 0.105);
    ctx.fillStyle = 'rgba(232,220,196,0.45)';
    ctx.font = `500 11px ${UI_FONT}`;
    ctx.fillText('用工资强化长期能力', VW / 2, H * 0.105 + 20);
    ctx.restore();

    drawSalaryChip(VW - 20, 20, 'right');
    drawDiamondChip(OX + 16, 20, 'left');

    const buttons = uiButtons();
    for (let i = 0; i < UPGRADES.length; i++) {
      const u = UPGRADES[i];
      const r = workshopRowRect(i);
      const lv = SAVE.upgrades[u.id] || 0;
      const maxed = lv >= u.max;
      ctx.save();
      ctx.fillStyle = 'rgba(30,36,33,0.92)';
      rr(r.x, r.y, r.w, r.h, 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(232,220,196,0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#f4efe2';
      ctx.font = `700 15px ${UI_FONT}`;
      ctx.fillText(u.name, r.x + 18, r.y + r.h * 0.38);
      ctx.fillStyle = 'rgba(230,240,235,0.5)';
      ctx.font = `500 11px ${UI_FONT}`;
      ctx.fillText(u.desc, r.x + 18, r.y + r.h * 0.38 + 17);

      for (let k = 0; k < u.max; k++) {
        ctx.beginPath();
        ctx.arc(r.x + 20 + k * 12, r.y + r.h - 15, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = k < lv ? '#ffd166' : 'rgba(255,255,255,0.12)';
        ctx.fill();
      }

      if (u.id === 'auto' && SAVE.upgrades.auto > 0) {
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(143,211,199,0.8)';
        ctx.font = `600 10px ${UI_FONT}`;
        ctx.fillText('已解锁', r.x + r.w - 18, r.y + r.h * 0.38 + 17);
      }
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(232,220,196,0.42)';
    ctx.font = `500 10px ${UI_FONT}`;
    ctx.fillText('产线 · 关卡支持多条产线时生效', VW / 2, H - 160);

    for (const b of buttons) {
      if (b.id !== 'diamond-shop') drawButton(b);
    }
  }

  function drawDiamondShop() {
    drawBackground();
    ctx.fillStyle = 'rgba(4,9,12,0.82)';
    ctx.fillRect(OX, 0, VW, H);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#f2f8ff';
    ctx.font = `800 ${Math.round(Math.min(26, VW * 0.09))}px ${UI_FONT}`;
    ctx.fillText('钻石商店', VW / 2, H * 0.09);
    ctx.fillStyle = 'rgba(200,238,255,0.55)';
    ctx.font = `500 11px ${UI_FONT}`;
    ctx.fillText('持有 ' + SAVE.diamonds + ' 钻石 · 兑换外观与高阶能力', VW / 2, H * 0.09 + 20);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(200,238,255,0.42)';
    ctx.font = `700 10px ${UI_FONT}`;
    ctx.fillText('钻石补给', OX + 18, 82);
    ctx.fillText('兑换', OX + 18, 270);
    ctx.restore();

    for (let i = 0; i < DIAMOND_PACKS.length; i++) {
      const pack = DIAMOND_PACKS[i];
      const r = diamondPackRowRect(i);
      const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      g.addColorStop(0, 'rgba(28,48,60,0.92)');
      g.addColorStop(1, 'rgba(16,28,36,0.94)');
      ctx.fillStyle = g;
      rr(r.x, r.y, r.w, r.h, 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(143,211,240,0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(r.x + 18, r.y + 24, 12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(143,211,240,0.1)';
      ctx.fill();
      drawDiamondIcon(r.x + 18, r.y + 24, 7);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#eaf6ff';
      ctx.font = `700 14px ${UI_FONT}`;
      ctx.fillText(pack.name, r.x + 36, r.y + 21);
      ctx.fillStyle = 'rgba(200,238,255,0.5)';
      ctx.font = `500 10px ${UI_FONT}`;
      ctx.fillText(pack.price + ' · ' + pack.diamonds + ' 钻石', r.x + 36, r.y + 37);
    }

    for (let i = 0; i < DIAMOND_EXCHANGES.length; i++) {
      const item = DIAMOND_EXCHANGES[i];
      const r = diamondExchangeRowRect(i);
      const owned = item.kind === 'skin' ? SAVE.skin === 'neon' : SAVE.abilities.starterT2;
      const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      g.addColorStop(0, owned ? 'rgba(36,58,56,0.94)' : 'rgba(32,40,58,0.92)');
      g.addColorStop(1, 'rgba(18,24,34,0.94)');
      ctx.fillStyle = g;
      rr(r.x, r.y, r.w, r.h, 14);
      ctx.fill();
      ctx.strokeStyle = owned ? 'rgba(143,211,199,0.42)' : 'rgba(166,168,240,0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(r.x + 18, r.y + 26, 12, 0, Math.PI * 2);
      ctx.fillStyle = item.kind === 'skin' ? 'rgba(143,211,240,0.14)' : 'rgba(255,209,102,0.12)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = item.kind === 'skin' ? '#8fd3f0' : '#ffd166';
      ctx.font = `700 13px ${UI_FONT}`;
      ctx.fillText(item.kind === 'skin' ? '✦' : '★', r.x + 18, r.y + 27);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = owned ? '#a9e5d8' : '#eef0ff';
      ctx.font = `700 12.5px ${UI_FONT}`;
      ctx.fillText(item.name, r.x + 36, r.y + 22);
      ctx.fillStyle = 'rgba(220,226,255,0.45)';
      ctx.font = `500 9px ${UI_FONT}`;
      ctx.fillText(item.desc, r.x + 36, r.y + 38);
    }

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(200,238,255,0.3)';
    ctx.font = `500 9px ${UI_FONT}`;
    ctx.fillText('演示内购 · 模拟购买不产生真实扣费', VW / 2, H - 74);
    ctx.restore();

    for (const b of uiButtons()) drawButton(b);
  }

  function drawPanelBase(p) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#152628';
    rr(p.x, p.y, p.w, p.h, 24);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,238,214,0.1)';
    ctx.lineWidth = 1;
    rr(p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1, 24);
    ctx.stroke();
  }

  function drawPausePanel() {
    const p = pausePanel();
    drawPanelBase(p);
    const cx = p.x + p.w / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f6f0e2';
    ctx.font = `700 21px ${UI_FONT}`;
    ctx.fillText('暂停', cx, p.y + 34);
    ctx.fillStyle = 'rgba(230,240,235,0.45)';
    ctx.font = `500 10px ${UI_FONT}`;
    ctx.fillText(S.levelDef.name + ' · ' + S.levelDef.sub, cx, p.y + 52);
    for (const b of uiButtons()) drawButton(b);
  }

  function rankFor(score) {
    if (score >= 1200) return { rank: 'S', color: '#ffd166' };
    if (score >= 800) return { rank: 'A', color: '#8fd3c7' };
    if (score >= 400) return { rank: 'B', color: '#7fc8f8' };
    return { rank: 'C', color: '#cfc7b6' };
  }

  function drawResultPanel() {
    const p = resultPanel();
    drawPanelBase(p);
    const cx = p.x + p.w / 2;
    const win = S.mode === 'win';

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f6f0e2';
    ctx.font = `700 22px ${UI_FONT}`;
    ctx.fillText(win ? '守住了这一夜' : '防线失守', cx, p.y + 38);

    for (let k = 0; k < 3; k++) {
      drawStar(cx - 28 + k * 28, p.y + 78, 11, k < S.starCount, '#ffd166');
    }

    const stats = [
      ['击杀', String(S.kills)],
      ['清巢', String(S.nestsCleared)],
      ['得分', String(S.score)],
    ];
    const colW = (p.w - 52) / 3;
    for (let i = 0; i < stats.length; i++) {
      const sx = p.x + 26 + colW * (i + 0.5);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(230,240,235,0.45)';
      ctx.font = `500 10px ${UI_FONT}`;
      ctx.fillText(stats[i][0], sx, p.y + 112);
      ctx.fillStyle = '#f4efe2';
      ctx.font = `700 17px ${UI_FONT}`;
      ctx.fillText(stats[i][1], sx, p.y + 130);
    }

    const by = p.y + 154;
    ctx.fillStyle = 'rgba(255,209,102,0.1)';
    rr(p.x + 24, by, p.w - 48, 30, 15);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawCoinIcon(p.x + 40, by + 15, 6);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd166';
    ctx.font = `600 12px ${UI_FONT}`;
    ctx.fillText('工资 +' + S.gold, p.x + 52, by + 15.5);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,230,168,0.6)';
    ctx.fillText('累计 ' + SAVE.salary, p.x + p.w - 36, by + 15.5);

    ctx.textAlign = 'center';
    ctx.fillStyle = win ? '#8fd3c7' : 'rgba(230,240,235,0.45)';
    ctx.font = `500 11px ${UI_FONT}`;
    if (win && S.carryGain.length) {
      ctx.fillText('带入下一关 · ' + S.carryGain.join(' / '), cx, by + 41);
      ctx.fillStyle = 'rgba(230,240,235,0.4)';
      ctx.font = `500 9px ${UI_FONT}`;
      ctx.fillText('通关奖励 +' + S.clearBonus + ' · 免费补给 +' + S.supplyGain, cx, by + 54);
    } else {
      const hint = win
        ? '通关奖励 +' + S.clearBonus + ' · 免费补给 +' + S.supplyGain
        : '再试一次，留意体力分配';
      ctx.fillText(hint, cx, by + 42);
    }

    for (const b of uiButtons()) drawButton(b);
  }

  function drawLastStandPanel() {
    const p = lastStandPanel();
    const cx = p.x + p.w / 2;
    const pulse = 0.5 + 0.5 * Math.sin((S.now || 0) * 0.009);
    drawPanelBase(p);

    const glow = ctx.createRadialGradient(cx, p.y + 46, 4, cx, p.y + 46, 118);
    glow.addColorStop(0, 'rgba(255,107,94,0.2)');
    glow.addColorStop(1, 'rgba(255,107,94,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(p.x, p.y, p.w, 132);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f6f0e2';
    ctx.font = `700 25px ${UI_FONT}`;
    ctx.fillText('最后一口气', cx, p.y + 48);

    ctx.fillStyle = 'rgba(230,240,235,0.55)';
    ctx.font = `500 11px ${UI_FONT}`;
    ctx.fillText('广告清场 · 恢复 40% 生命', cx, p.y + 78);

    const stats = [
      ['击杀', String(S.kills)],
      ['蚊群', S.spawned + '/' + S.quota],
      ['得分', String(S.score)],
    ];
    const colW = (p.w - 52) / 3;
    for (let i = 0; i < stats.length; i++) {
      const sx = p.x + 26 + colW * (i + 0.5);
      ctx.fillStyle = 'rgba(230,240,235,0.4)';
      ctx.font = `500 9px ${UI_FONT}`;
      ctx.fillText(stats[i][0], sx, p.y + 112);
      ctx.fillStyle = '#f4efe2';
      ctx.font = `700 16px ${UI_FONT}`;
      ctx.fillText(stats[i][1], sx, p.y + 130);
    }

    const ar = { x: p.x + 26, y: p.y + p.h - 132, w: p.w - 52, h: 54 };
    ctx.save();
    ctx.shadowColor = 'rgba(255,209,102,' + (0.32 + pulse * 0.34).toFixed(2) + ')';
    ctx.shadowBlur = 14 + pulse * 12;
    ctx.strokeStyle = 'rgba(255,209,102,' + (0.5 + pulse * 0.32).toFixed(2) + ')';
    ctx.lineWidth = 1.5;
    rr(ar.x, ar.y, ar.w, ar.h, ar.h / 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = 'rgba(255,209,102,0.9)';
    ctx.font = `600 9px ${UI_FONT}`;
    ctx.fillText('激励广告 · 每夜 1 次', cx, ar.y - 11);

    for (const b of uiButtons()) drawButton(b);
  }

  function drawAdPanel() {
    const p = { x: OX + 20, y: H * 0.3, w: VW - 40, h: 180 };
    drawPanelBase(p);
    const cx = p.x + p.w / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(143,211,199,0.85)';
    ctx.font = `600 10px ${UI_FONT}`;
    ctx.fillText('激励广告 · 3 秒', cx, p.y + 24);

    const adTitle =
      S.adKind === 'revive'
        ? '复活补给播放中'
        : S.adKind === 'stamina'
          ? '体力补给播放中'
          : S.adKind === 'salary'
            ? '工资加成播放中'
            : S.adKind === 'bubble'
              ? '泡泡商店播放中'
              : '急救空投播放中';
    const adReward =
      S.adKind === 'revive'
        ? '结束后恢复 40% 生命并清场'
        : S.adKind === 'stamina'
          ? '结束后体力 +3 · 进入 30 秒冷却'
          : S.adKind === 'salary'
            ? '结束后本局工资 ×2'
            : S.adKind === 'bubble'
              ? '结束后获得带入道具 · 棋盘左上使用'
              : '结束后获得 ' + TOOLS[adOfferLevel()].name + ' · 免占格';

    ctx.fillStyle = '#f4efe2';
    ctx.font = `700 18px ${UI_FONT}`;
    ctx.fillText(adTitle, cx, p.y + 50);

    ctx.fillStyle = 'rgba(230,240,235,0.5)';
    ctx.font = `500 11px ${UI_FONT}`;
    ctx.fillText(adReward, cx, p.y + 78);

    const barW = p.w - 64;
    const bx = p.x + 32;
    const by = p.y + 104;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    rr(bx, by, barW, 8, 4);
    ctx.fill();
    const k = clamp(1 - S.adT / (S.adMax || 3), 0, 1);
    const g = ctx.createLinearGradient(bx, 0, bx + barW, 0);
    g.addColorStop(0, '#8fd3c7');
    g.addColorStop(1, '#ffd166');
    ctx.fillStyle = g;
    rr(bx, by, Math.max(6, barW * k), 8, 4);
    ctx.fill();

    ctx.fillStyle = '#ffd166';
    ctx.font = `700 26px ${UI_FONT}`;
    ctx.fillText(String(Math.ceil(S.adT)), cx, p.y + 142);
  }

  function drawModal() {
    ctx.fillStyle = 'rgba(3,8,9,0.72)';
    ctx.fillRect(0, 0, W, H);
    if (S.mode === 'paused') drawPausePanel();
    else if (S.mode === 'ad') drawAdPanel();
    else if (S.mode === 'laststand') drawLastStandPanel();
    else drawResultPanel();
  }

  function drawFlash() {
    if (S.flash <= 0.01) return;
    const g = ctx.createRadialGradient(
      OX + VW / 2,
      L.dockTop - 20,
      30,
      OX + VW / 2,
      L.dockTop - 20,
      VW * 0.95
    );
    g.addColorStop(0, 'rgba(255,60,40,0)');
    g.addColorStop(1, `rgba(255,50,35,${0.4 * S.flash})`);
    ctx.fillStyle = g;
    ctx.fillRect(OX, L.fieldTop, VW, L.dockTop - L.fieldTop);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#050b0c';
    ctx.fillRect(0, 0, W, H);

    if (S.mode === 'home') {
      drawHome();
      drawToasts();
      return;
    }
    if (S.mode === 'workshop') {
      drawWorkshop();
      drawToasts();
      return;
    }
    if (S.mode === 'diamond') {
      drawDiamondShop();
      drawToasts();
      return;
    }

    const shakeX = S.shake > 0 ? Math.sin(S.now * 0.09) * 5 * S.shake : 0;
    const shakeY = S.shake > 0 ? Math.cos(S.now * 0.11) * 4 * S.shake : 0;

    drawBackground();

    ctx.save();
    ctx.translate(shakeX * 0.35, shakeY * 0.35);
    ctx.save();
    ctx.beginPath();
    ctx.rect(OX, L.fieldTop - 2, VW, L.dockTop - L.fieldTop + 2);
    ctx.clip();
    drawLaneGuides();
    drawLaneFx();
    drawZones();
    drawMosquitos();
    drawArcs();
    drawBeams();
    drawBlasts();
    ctx.restore();
    drawStrikes();
    drawRings();
    drawParticles();
    ctx.restore();

    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawDock();
    drawGrid();
    drawBlockers();
    drawSealed();
    drawNests();
    drawProducer();
    drawItems();
    drawDrops();
    drawDefenseBar();
    drawTurrets();
    ctx.restore();

    drawFloats();
    drawScreenFlash();
    drawHud();
    drawAdOffer();
    drawBubbleShop();
    drawFlash();
    drawToasts();

    if (S.mode !== 'playing') drawModal();
  }

  let last = 0;
  function loop(ts) {
    if (!last) last = ts;
    let dt = (ts - last) / 1000;
    last = ts;
    dt = Math.min(dt, 0.05);
    S.now = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  canvas.addEventListener('pointerdown', onDown, { passive: false });
  canvas.addEventListener('pointermove', onMove, { passive: false });
  canvas.addEventListener('pointerup', onUp, { passive: false });
  canvas.addEventListener('pointercancel', onCancel);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && S.mode === 'playing') pauseGame();
  });

  resize();
  showHome();
  requestAnimationFrame(loop);

  window.__mosquitoGame = {
    state: S,
    save: SAVE,
    reset: resetGame,
    startLevel,
    showHome,
    buyUpgrade,
    attackItem,
    tryProduce,
    layout: L,
    produce: tryProduce,
    addItem,
    attackAt(c, r) {
      const it = itemAt(c, r);
      if (it) attackItem(it);
      return !!it;
    },
    spawn: spawnMosquito,
    freeCount,
    cellRect,
    itemAt,
    merge: performMerge,
    finishRun,
    land: landMosquito,
    hitNest,
    nestAt,
    breedNest,
    damageNest,
    dropCoin,
    harvestCoin,
    dropBlood,
    harvestBlood,
    healLife,
    activeFamilies,
    addCoins,
    laneThreat,
    makeMosquito,
  };
})();
