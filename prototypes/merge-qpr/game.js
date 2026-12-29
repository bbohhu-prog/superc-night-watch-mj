(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const safeEl = document.getElementById('safe');

  const CFG = () => window.CONFIG;
  const TEL = () => window.Telemetry;
  const UI_FONT = '-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif';
  const SAVE_KEY = 'mw_mvp_save_v1';

  const WIN_PRAISE = [
    { title: '首夜告捷！蚊子克星！', sub: '下一夜解锁全部 5 条轨道 + 新工具「蚊香」' },
    { title: '配合天衣无缝！', sub: '下一夜小心：有蚊子想在桌上筑巢，直接拍碎它！' },
    { title: '拆巢大师，稳得一批！', sub: '下一夜畅快割草，尽情合出 3 阶大塔！' },
    { title: '三阶大塔割草太爽了！', sub: '第 5 夜大考预警：厚皮大蚊 + 蚊群狂潮来袭！' },
    { title: '蚊子连夜搬家！今晚安眠！', sub: '前 5 夜波浪切片全通关！打开右下角 ⚙️ 调参可切预设继续测！' },
  ];

  const MOS_LABELS = {
    normal: '普通家蚊',
    fast: '疾速花蚊',
    tank: '厚皮大蚊',
    zigzag: '蛇形换道蚊',
    split: '分裂母蚊',
    toxic: '毒爆干扰蚊',
    mini: '分裂小蚊',
  };

  // Assets
  const ROOM_IMG = new Image();
  ROOM_IMG.src = 'assets/room.webp';
  const MOS_IMG = {};
  for (const k of ['house', 'flower', 'armor', 'bomb', 'split']) {
    const img = new Image();
    img.src = 'assets/mosquito/' + k + '.png';
    MOS_IMG[k] = img;
  }

  // Persistence (only unlocked level & stars for Phase 1)
  function loadSave() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        return {
          unlocked: Math.max(1, Number(raw.unlocked) || 1),
          stars: raw.stars || {},
          sound: raw.sound !== false,
        };
      }
    } catch (_) {}
    return { unlocked: 1, stars: {}, sound: true };
  }
  const SAVE = loadSave();
  function saveSave() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (_) {}
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);

  // ---------- AudioFX (Web Audio API + near-line buzz) ----------
  const AudioFX = (() => {
    let ac = null;
    let master = null;
    let buzzOsc = null;
    let buzzGain = null;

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
        master.gain.value = 0.55;
        master.connect(ac.destination);
      } catch (_) {
        ac = null;
      }
    }

    function tone(freq, dur, type, vol, slide = 0, delay = 0) {
      if (!ac || !SAVE.sound) return;
      const t0 = ac.currentTime + delay;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(master);
      o.start(t0);
      o.stop(t0 + dur + 0.03);
    }

    function updateBuzz(intensity) {
      if (!ac || !SAVE.sound || intensity <= 0.02) {
        if (buzzGain && ac) buzzGain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.08);
        return;
      }
      if (!buzzOsc) {
        try {
          buzzOsc = ac.createOscillator();
          buzzGain = ac.createGain();
          buzzOsc.type = 'sawtooth';
          buzzOsc.frequency.value = 415;
          buzzGain.gain.value = 0.0001;
          buzzOsc.connect(buzzGain);
          buzzGain.connect(master);
          buzzOsc.start();
        } catch (_) {
          return;
        }
      }
      const targetVol = Math.min(0.045, intensity * 0.045);
      buzzOsc.frequency.setTargetAtTime(390 + Math.sin(performance.now() * 0.025) * 28, ac.currentTime, 0.05);
      buzzGain.gain.setTargetAtTime(targetVol, ac.currentTime, 0.08);
    }

    return {
      init,
      updateBuzz,
      produce() { tone(580, 0.06, 'sine', 0.03, 120); },
      zap(tier = 1) {
        tone(1100 + tier * 160, 0.07, 'square', 0.032, -720);
        tone(280, 0.06, 'sawtooth', 0.022, 180, 0.01);
      },
      smoke() { tone(320, 0.14, 'triangle', 0.02, -90); },
      slap() {
        tone(180, 0.09, 'sawtooth', 0.065, -110);
        tone(110, 0.11, 'sine', 0.06, -50, 0.01);
      },
      merge(tier = 2) {
        const base = 440 + tier * 75;
        tone(base, 0.1, 'sine', 0.05);
        tone(base * 1.25, 0.14, 'sine', 0.045, 0, 0.06);
        if (tier >= 3) tone(base * 1.5, 0.2, 'triangle', 0.045, 0, 0.12);
      },
      overload() {
        tone(160, 0.55, 'sawtooth', 0.055, 620);
        tone(880, 0.45, 'square', 0.035, -520, 0.08);
      },
      shield() {
        tone(520, 0.12, 'sine', 0.045, 220);
        tone(780, 0.15, 'sine', 0.035, 160, 0.06);
      },
      bite() {
        tone(130, 0.18, 'sawtooth', 0.055, -60);
        tone(80, 0.22, 'sine', 0.05, -25, 0.02);
      },
      win() {
        tone(523, 0.14, 'sine', 0.055);
        tone(659, 0.14, 'sine', 0.055, 0, 0.11);
        tone(784, 0.16, 'sine', 0.055, 0, 0.22);
        tone(1046, 0.34, 'sine', 0.06, 0, 0.33);
      },
      fail() {
        tone(330, 0.18, 'triangle', 0.05, -70);
        tone(230, 0.24, 'triangle', 0.05, -70, 0.14);
        tone(150, 0.36, 'sine', 0.05, -45, 0.28);
      },
      ui() { tone(520, 0.05, 'sine', 0.028, 90); },
    };
  })();

  // ---------- Layout ----------
  let W = 0, H = 0, DPR = 1, VW = 0, OX = 0;
  const L = {
    hudH: 52,
    fieldTop: 52,
    biteY: 320,
    dockTop: 336,
    gridX: 16,
    gridY: 348,
    cellW: 64,
    cellH: 64,
    gap: 8,
    laneW: 64,
  };

  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    const sw = window.innerWidth;
    const sh = window.innerHeight;
    const maxW = Math.min(430, sw);
    const maxH = Math.min(860, sh);
    W = Math.round(maxW);
    H = Math.round(maxH);
    VW = W;
    OX = 0;

    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.left = Math.round((sw - W) / 2) + 'px';
    canvas.style.top = Math.round((sh - H) / 2) + 'px';

    const cols = CFG().board.cols || 5;
    const rows = CFG().board.rows || 4;
    const padX = 14;
    L.gap = 7;
    L.hudH = 54;
    L.fieldTop = L.hudH;

    const maxCellW = Math.floor((W - padX * 2 - L.gap * (cols - 1)) / cols);
    const dockAvailH = Math.floor(H * 0.45);
    const maxCellH = Math.floor((dockAvailH - 28 - L.gap * (rows - 1)) / rows);
    const cell = Math.max(44, Math.min(maxCellW, maxCellH, 74));

    L.cellW = cell;
    L.cellH = cell;
    const gridW = cols * cell + (cols - 1) * L.gap;
    const gridH = rows * cell + (rows - 1) * L.gap;
    L.gridX = Math.round((W - gridW) / 2);
    const bottomPad = 48; // leave room for bottom-right tune FAB & safe area
    L.gridY = H - bottomPad - gridH;
    L.dockTop = L.gridY - 12;
    L.biteY = L.dockTop - 8;
    L.laneW = cell + L.gap;
  }

  function cellRect(c, r, size = 1) {
    return {
      x: L.gridX + c * (L.cellW + L.gap),
      y: L.gridY + r * (L.cellH + L.gap),
      w: L.cellW,
      h: L.cellH * size + L.gap * (size - 1),
    };
  }

  function laneCenter(c) {
    return L.gridX + c * (L.cellW + L.gap) + L.cellW / 2;
  }

  function laneLeft(c) {
    return L.gridX + c * (L.cellW + L.gap) - L.gap / 2;
  }

  function cellAt(px, py) {
    const cols = CFG().board.cols || 5;
    const rows = CFG().board.rows || 4;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const q = cellRect(c, r, 1);
        if (px >= q.x - 3 && px <= q.x + q.w + 3 && py >= q.y - 3 && py <= q.y + q.h + 3) {
          return { c, r };
        }
      }
    }
    return null;
  }

  // ---------- Game State ----------
  let nextId = 1;
  const S = {
    mode: 'home', // 'home' | 'playing' | 'win' | 'lose'
    levelId: 1,
    levelDef: null,
    activeCols: new Set([0, 1, 2, 3, 4]),
    missingSet: new Set(),
    producer: { col: 2, row: 3, timer: 0, pulse: 0 },
    stamina: 12,
    staminaMax: 12,
    life: 10,
    lifeMax: 10,
    shield: 0,
    quota: 12,
    spawned: 0,
    kills: 0,
    spawnTimer: 1.0,
    surgeActive: false,
    surgeTimer: 0,
    surgeTriggered: false,
    elapsed: 0,
    hitstop: 0,
    shake: 0,
    flash: 0,
    windDir: 0,
    windTimer: 0,

    // Entities
    items: [], // { id, family, tier, col, row, size, cd, maxCd, usesLeft, overloadT, stunT, pop, bounce }
    mosquitos: [], // { id, type, sprite, lane, x, y, hp, maxHp, speed, biteDmg, r, slowT, slowMul, vulnT, vulnMul, poisonT, poisonDps, breeder, hopT, splitT, hitFlash }
    nests: [], // { id, col, row, hp, maxHp, breedT, breedLeft, spawnT, flash, squash }
    seals: [], // { id, col, row, kind: 'dust'|'web'|'ice', baseKills, mergesHit }

    // VFX
    arcs: [], // { points, color, life, maxLife }
    smokes: [], // { x0, y0, x1, y1, life, maxLife }
    rings: [], // { x, y, r, speed, color, life, maxLife }
    particles: [], // { x, y, vx, vy, r, color, life, maxLife }
    floats: [], // { x, y, text, color, size, life, maxLife }
    confetti: [], // { x, y, vx, vy, color, rot, vrot, w, h }
    dyingTools: [], // { item, life, maxLife } shrink-and-vanish feedback when tool uses run out

    // Interaction
    drag: null, // { item, x, y, sx, sy, hoverCol, hoverRow, moved, pid }
    highlightLane: -1,
    highlightTimer: 0,

    // Kindergarten Guide & Telemetry tracking
    guide: null,
    guidesDone: new Set(),
    firstMergeDone: false,
    tapFireCount: 0,
    exhaustCount: 0,
    tutorialNestSpawned: false,
    mergeCount: 0,
    swapCount: 0,
    nestSlaps: 0,
    nestCleared: 0,
    maxTierReached: 1,
    sampleTimer: 10,
    vacancySamples: [],
    residualStartSec: null,
    lastBiteLane: 0,
    lastBiteMos: '',
    bannerText: '',
    bannerTimer: 0,
  };

  // ---------- Helpers ----------
  function isColActive(c) { return S.activeCols.has(c); }
  function isCellUsable(c, r) {
    const cols = CFG().board.cols || 5;
    const rows = CFG().board.rows || 4;
    if (c < 0 || c >= cols || r < 0 || r >= rows) return false;
    if (!isColActive(c)) return false;
    if (S.missingSet.has(c + ',' + r)) return false;
    return true;
  }
  function isProducerCell(c, r) { return S.producer.col === c && S.producer.row === r; }
  function itemCovers(it, c, r) { return it.col === c && r >= it.row && r < it.row + (it.size || 1); }
  function itemAt(c, r) { return S.items.find((it) => itemCovers(it, c, r)) || null; }
  function nestAt(c, r) { return S.nests.find((n) => n.col === c && n.row === r) || null; }
  function sealAt(c, r) { return S.seals.find((s) => s.col === c && s.row === r) || null; }
  function cellOccupied(c, r, ignoreItem = null) {
    if (!isCellUsable(c, r) || isProducerCell(c, r)) return true;
    if (nestAt(c, r) || sealAt(c, r)) return true;
    return S.items.some((it) => it !== ignoreItem && itemCovers(it, c, r));
  }
  function footprintFits(c, r, size, ignoreItem = null) {
    for (let k = 0; k < size; k++) {
      if (cellOccupied(c, r + k, ignoreItem)) return false;
    }
    return true;
  }
  function allActiveCells() {
    const list = [];
    const cols = CFG().board.cols || 5;
    const rows = CFG().board.rows || 4;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        if (isCellUsable(c, r) && !isProducerCell(c, r)) list.push({ c, r });
      }
    }
    return list;
  }
  function freeActiveCells() {
    return allActiveCells().filter(({ c, r }) => !cellOccupied(c, r));
  }
  function nearestFreeCell(col, row) {
    const free = freeActiveCells();
    if (!free.length) return null;
    free.sort((a, b) => (Math.hypot(a.c - col, a.r - row) - Math.hypot(b.c - col, b.r - row)));
    return free[0];
  }
  function hasAnyMergePair() {
    const maxTier = CFG().merge.maxTier || 4;
    for (let i = 0; i < S.items.length; i++) {
      for (let j = i + 1; j < S.items.length; j++) {
        const a = S.items[i], b = S.items[j];
        if (a.family === b.family && a.tier === b.tier && a.tier < maxTier) return [a, b];
      }
    }
    return null;
  }

  function toolSizeForTier(tier) {
    const from = CFG().merge.twoCellFromTier || 99;
    return tier >= from ? 2 : 1;
  }

  function toolCooldown(family, tier) {
    const idx = clamp(tier - 1, 0, 3);
    if (family === 'burst') return (CFG().tool.burst.cd[idx] || 1.4);
    if (family === 'control') return (CFG().tool.control.cd[idx] || 1.8);
    return 999;
  }

  function calcToolMaxUses(family, tier) {
    if (window.CONFIG_API && typeof window.CONFIG_API.calcMaxUses === 'function') {
      return window.CONFIG_API.calcMaxUses(family, tier);
    }
    const d = (CFG().tool && CFG().tool.durability) || {};
    const base = Number(d.baseUses) || (CFG().tool.finiteUses || 4);
    const growth = Number(d.tierGrowth) || 1.6;
    const flat = Number(d.tierFlatAdd) || 1;
    const raw = base * Math.pow(growth, Math.max(0, tier - 1)) + flat * Math.max(0, tier - 1);
    const famMul = family === 'control' ? (Number(d.controlUsesMul) || 1) : 1;
    return Math.max(1, Math.round(raw * famMul));
  }

  function createTool(family, tier, col, row) {
    const size = toolSizeForTier(tier);
    const isManual = (CFG().tool.fireMode || 'manual_tap') === 'manual_tap';
    const maxCd = isManual ? (CFG().tool.manualTapCd || 0.25) : toolCooldown(family, tier);
    const isMax = tier >= (CFG().merge.maxTier || 4);
    const maxUses = calcToolMaxUses(family, tier);
    const it = {
      id: nextId++,
      family,
      tier,
      col,
      row,
      size,
      cd: isManual ? 0 : maxCd * 0.45,
      maxCd,
      maxUses,
      usesLeft: CFG().tool.lifeMode === 'finite' ? maxUses : 999,
      overloadT: (isMax && CFG().tool.lifeMode === 'pvz_dual') ? (CFG().merge.t4OverloadSec || 12) : 0,
      overloadMax: (isMax && CFG().tool.lifeMode === 'pvz_dual') ? (CFG().merge.t4OverloadSec || 12) : 0,
      stunT: 0,
      pop: 1,
      bounce: 0,
    };
    S.items.push(it);
    S.maxTierReached = Math.max(S.maxTierReached, tier);
    return it;
  }

  // ---------- VFX Helpers ----------
  function addFloat(x, y, text, color, size = 14) {
    S.floats.push({ x, y, text, color, size, life: 0.9, maxLife: 0.9 });
  }
  function addRing(x, y, r, speed, color, life = 0.35) {
    S.rings.push({ x, y, r, speed, color, life, maxLife: life });
  }
  function burst(x, y, count, color, spd = 90) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const v = rand(spd * 0.35, spd);
      S.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rand(2, 4.5), color, life: rand(0.25, 0.5), maxLife: 0.5 });
    }
  }
  function spawnConfetti() {
    S.confetti = [];
    const palette = ['#ffd166', '#8fd3c7', '#ff8b7d', '#9be564', '#72efdd'];
    for (let i = 0; i < 60; i++) {
      S.confetti.push({
        x: rand(20, W - 20),
        y: rand(-60, H * 0.3),
        vx: rand(-55, 55),
        vy: rand(60, 170),
        color: palette[i % palette.length],
        rot: rand(0, Math.PI * 2),
        vrot: rand(-6, 6),
        w: rand(5, 9),
        h: rand(3, 6),
      });
    }
  }
  function showBanner(text, dur = 2.0) {
    S.bannerText = text;
    S.bannerTimer = dur;
  }

  // ---------- Level Init ----------
  function startLevel(levelId) {
    const levels = CFG().levels || [];
    const def = levels.find((x) => x.id === levelId) || levels[0];
    S.mode = 'playing';
    S.levelId = def.id;
    S.levelDef = def;

    const cols = CFG().board.cols || 5;
    const rows = CFG().board.rows || 4;
    S.activeCols = new Set(def.activeCols && def.activeCols.length ? def.activeCols : Array.from({ length: cols }, (_, i) => i));
    S.missingSet = new Set((def.missingCells || []).map(([c, r]) => c + ',' + r));

    const midCol = Math.floor(cols / 2);
    S.producer = { col: midCol, row: rows - 1, timer: 0, pulse: 0 };
    S.staminaMax = CFG().supply.staminaMax || 12;
    S.stamina = S.staminaMax;

    S.life = def.life || 10;
    S.lifeMax = S.life;
    S.shield = 0;
    S.quota = def.quota || 18;
    S.spawned = 0;
    S.kills = 0;
    S.spawnTimer = 0.4;
    S.surgeActive = false;
    S.surgeTimer = 0;
    S.surgeTriggered = false;
    S.elapsed = 0;
    S.hitstop = 0;
    S.shake = 0;
    S.flash = 0;
    S.windDir = 0;
    S.windTimer = CFG().env.windIntervalSec || 12;

    S.items = [];
    S.mosquitos = [];
    S.nests = [];
    S.seals = [];
    S.arcs = [];
    S.smokes = [];
    S.rings = [];
    S.particles = [];
    S.floats = [];
    S.confetti = [];
    S.dyingTools = [];
    S.drag = null;
    S.highlightLane = -1;
    S.highlightTimer = 0;

    S.guide = null;
    S.firstMergeDone = false;
    S.tapFireCount = 0;
    S.exhaustCount = 0;
    S.tutorialNestSpawned = false;
    S.mergeCount = 0;
    S.swapCount = 0;
    S.nestSlaps = 0;
    S.nestCleared = 0;
    S.maxTierReached = 1;
    S.sampleTimer = 10;
    S.vacancySamples = [];
    S.residualStartSec = null;
    S.lastBiteLane = 0;
    S.lastBiteMos = '';
    S.bannerText = '';
    S.bannerTimer = 0;

    for (const st of (def.startTools || [])) {
      if (isCellUsable(st.col, st.row) && !isProducerCell(st.col, st.row)) {
        createTool(st.family, st.tier, st.col, st.row);
      }
    }

    // Spawn level seals or sandbox seals (要素 8 · 尘封/网封/冰封)
    const presetSeals = def.seals || [];
    for (const sl of presetSeals) {
      if (!cellOccupied(sl.col, sl.row)) {
        S.seals.push({ id: nextId++, col: sl.col, row: sl.row, kind: sl.kind || 'dust', baseKills: 0, mergesHit: 0 });
      }
    }
    const sandboxCount = CFG().seal.sandboxCount || 0;
    const sealKinds = ['dust', 'web', 'ice'];
    for (let i = 0; i < sandboxCount; i++) {
      const free = freeActiveCells();
      if (free.length <= 3) break; // keep safe breathing room
      const pick = free[Math.floor(Math.random() * free.length)];
      S.seals.push({ id: nextId++, col: pick.c, row: pick.r, kind: sealKinds[i % 3], baseKills: 0, mergesHit: 0 });
    }

    resize();
    if (TEL()) TEL().startRun(def.id, { active_cols: Array.from(S.activeCols) });
  }

  function showHome(fromAbort = false) {
    if (fromAbort && S.mode === 'playing' && TEL()) {
      TEL().track('level_abort', {
        reason: 'home',
        progress_pct: S.quota ? S.kills / S.quota : 0,
        nests_alive: S.nests.length,
        mos_alive: S.mosquitos.length,
      });
    }
    S.mode = 'home';
    S.drag = null;
    AudioFX.updateBuzz(0);
  }

  // ---------- Supply & Anti-Deadlock Guard ----------
  function availableFamilies() {
    const base = (S.levelDef && S.levelDef.families && S.levelDef.families.length) ? S.levelDef.families.slice() : ['burst'];
    if (CFG().tool.protect.enabled && !base.includes('protect')) base.push('protect');
    return base;
  }

  function pickSupplyFamily() {
    const fams = availableFamilies();
    if (fams.length === 1) return fams[0];
    const r = Math.random();
    if (fams.includes('protect') && r < (CFG().tool.protect.weight || 0.2)) return 'protect';
    if (fams.includes('burst') && fams.includes('control')) {
      return Math.random() < (CFG().supply.burstWeight || 0.55) ? 'burst' : 'control';
    }
    return fams[Math.floor(Math.random() * fams.length)];
  }

  function spawnSupplyTool(manual = false) {
    const spot = nearestFreeCell(S.producer.col, S.producer.row);
    if (!spot) return false;

    const freeList = freeActiveCells();
    let family = pickSupplyFamily();
    let tier = Math.random() < (CFG().supply.tier2DirectChance || 0) ? 2 : 1;

    // Global Anti-Deadlock Guard #1: low empty slots & no merge pair -> force matching tool!
    if (
      CFG().guard.deadlockEnabled &&
      freeList.length <= (CFG().guard.deadlockFreeThreshold || 2) &&
      !hasAnyMergePair()
    ) {
      const candidate = S.items.find((it) => it.tier === 1 && it.tier < (CFG().merge.maxTier || 4));
      if (candidate) {
        family = candidate.family;
        tier = 1;
        if (TEL()) {
          TEL().track('guard_trigger', {
            free_cells: freeList.length,
            forced_family: family,
            items_count: S.items.length,
          });
        }
      }
    }

    if (manual) {
      const cost = family === 'burst' ? (CFG().supply.costBurst || 2) : family === 'protect' ? (CFG().supply.costProtect || 1) : (CFG().supply.costControl || 1);
      if (S.stamina < cost) {
        addFloat(laneCenter(S.producer.col), L.gridY + S.producer.row * (L.cellH + L.gap), '体力不足', '#ff9b8f', 12);
        return false;
      }
      S.stamina -= cost;
    }

    const it = createTool(family, tier, spot.c, spot.r);
    const q = cellRect(it.col, it.row, it.size);
    burst(q.x + q.w / 2, q.y + q.h / 2, 7, family === 'burst' ? '#ffd166' : family === 'protect' ? '#6ad7ff' : '#7ae5c8', 65);
    S.producer.pulse = 1;
    AudioFX.produce();
    return true;
  }

  function updateSupply(dt) {
    const mode = CFG().supply.mode || 'auto_only';
    if (mode !== 'auto_only') {
      S.stamina = Math.min(S.staminaMax, S.stamina + dt * (CFG().supply.staminaRegen || 0.5));
    }
    if (mode === 'manual_only') return;
    if (freeActiveCells().length === 0) return;

    let interval = CFG().supply.autoInterval || 2.2;
    if (CFG().supply.waveFluctuationEnabled) {
      const phase = Math.floor(S.elapsed / 15) % 2;
      interval /= (phase === 0 ? (CFG().supply.richSpeedMul || 1.4) : (CFG().supply.leanSpeedMul || 0.6));
    }
    // Emergency anti-starvation resupply if all combat tools broke while enemies remain
    if (
      CFG().guard.emptyBoardBoost !== false &&
      !S.items.some((it) => it.family !== 'protect') &&
      (S.mosquitos.length > 0 || S.spawned < S.quota)
    ) {
      interval = Math.min(interval, CFG().guard.emptyBoardInterval || 0.6);
    }
    S.producer.timer += dt;
    if (S.producer.timer >= interval) {
      S.producer.timer = 0;
      spawnSupplyTool(false);
    }
  }

  // ---------- Mosquito Spawning & Movement ----------
  function pickMosType() {
    const def = S.levelDef;
    const r = Math.random();
    if (CFG().mos.toxic.enabled && r < 0.12) return 'toxic';
    if (CFG().mos.split.enabled && r < 0.24) return 'split';
    if (CFG().mos.zigzag.enabled && r < 0.36) return 'zigzag';
    if (r < (def.tankChance || 0)) return 'tank';
    if (r < (def.tankChance || 0) + (def.fastChance || 0)) return 'fast';
    return 'normal';
  }

  function spawnMosquito(typeOverride = null, laneOverride = null, yOverride = null) {
    const active = Array.from(S.activeCols);
    const lane = laneOverride != null ? laneOverride : active[Math.floor(Math.random() * active.length)];
    const type = typeOverride || pickMosType();
    const spec = CFG().mos[type] || CFG().mos.normal;
    const spriteMap = { normal: 'house', fast: 'flower', tank: 'armor', zigzag: 'flower', split: 'split', toxic: 'bomb', mini: 'split' };
    const rMap = { normal: 15, fast: 13, tank: 21, zigzag: 14, split: 16, toxic: 16, mini: 10 };
    const breeder = typeOverride === 'mini' ? false : (Math.random() < (S.levelDef.nestChance || 0));

    const lvSpeedMul = (S.levelDef && S.levelDef.speedMul) ? S.levelDef.speedMul : 1;
    const m = {
      id: nextId++,
      type,
      sprite: spriteMap[type] || 'house',
      lane,
      x: laneCenter(lane) + rand(-10, 10),
      y: yOverride != null ? yOverride : L.fieldTop + 18,
      hp: spec.hp || 10,
      maxHp: spec.hp || 10,
      speed: (spec.speed || 48) * (CFG().mos.speedScale || 0.62) * lvSpeedMul,
      biteDmg: spec.biteDmg || 1,
      r: rMap[type] || 15,
      slowT: 0,
      slowMul: 1,
      vulnT: 0,
      vulnMul: 1,
      poisonT: 0,
      poisonDps: 0,
      breeder,
      hopT: spec.hopIntervalSec || 2.8,
      splitT: type === 'split' ? (spec.splitCountdownSec || 6.5) : 0,
      hitFlash: 0,
      wobble: rand(0, Math.PI * 2),
    };
    S.mosquitos.push(m);
    if (!typeOverride) S.spawned += 1;
    return m;
  }

  function updateSpawning(dt) {
    const def = S.levelDef;
    if (S.spawned >= S.quota) return;

    const prog = S.spawned / Math.max(1, S.quota);
    if (S.levelId === 3 && !S.tutorialNestSpawned && prog >= 0.42 && S.nests.length === 0 && S.nestCleared === 0) {
      S.tutorialNestSpawned = true;
      const active = Array.from(S.activeCols);
      spawnNestAtLane(active[Math.floor(Math.random() * active.length)]);
      showBanner('一只带卵蚊偷溜筑巢了！快用手拍碎！', 2.2);
    }
    if (!S.surgeTriggered && def.surgeAt > 0 && prog >= def.surgeAt) {
      S.surgeTriggered = true;
      S.surgeActive = true;
      S.surgeTimer = CFG().wave.surgeDurationSec || 10;
      showBanner('警告！蚊群狂潮来袭！', 2.4);
      S.shake = Math.max(S.shake, 0.5);
    }
    if (S.surgeActive) {
      S.surgeTimer -= dt;
      if (S.surgeTimer <= 0) S.surgeActive = false;
    }

    S.spawnTimer -= dt;
    if (S.spawnTimer <= 0) {
      spawnMosquito();
      let baseInterval = lerp(def.spawnInterval[0], def.spawnInterval[1], prog);
      baseInterval /= Math.max(0.2, CFG().mos.spawnRateMul || 1.0);
      if (S.surgeActive) baseInterval /= (CFG().wave.surgeSpawnSpeedMul || 1.8);
      S.spawnTimer = baseInterval * rand(0.85, 1.15);
    }
  }

  function sealKillThreshold(kind) {
    if (kind === 'ice') return CFG().seal.iceThreshold || 20;
    if (kind === 'web') return CFG().seal.webThreshold || 12;
    return CFG().seal.dustThreshold || 5;
  }

  function sealMergeThreshold(kind) {
    return kind === 'ice' ? 3 : kind === 'web' ? 2 : 1;
  }

  function breakSeal(sl) {
    S.seals = S.seals.filter((x) => x !== sl);
    const q = cellRect(sl.col, sl.row, 1);
    const cx = q.x + q.w / 2, cy = q.y + q.h / 2;
    burst(cx, cy, 16, sl.kind === 'ice' ? '#90e0ef' : sl.kind === 'web' ? '#f8f9fa' : '#ffd166', 110);
    addRing(cx, cy, 8, 170, '#9be564', 0.35);
    addFloat(cx, cy - 16, '解封赠礼!', '#9be564', 14);
    const rewardTier = clamp(CFG().seal.rewardToolTier || 1, 1, CFG().merge.maxTier || 4);
    if (!cellOccupied(sl.col, sl.row)) {
      createTool(pickSupplyFamily(), rewardTier, sl.col, sl.row);
    }
    AudioFX.merge(2);
  }

  function checkKillSeals() {
    if ((CFG().seal.unlockRule || 'kill_count') !== 'kill_count') return;
    for (const sl of [...S.seals]) {
      if (S.kills - sl.baseKills >= sealKillThreshold(sl.kind)) {
        breakSeal(sl);
      }
    }
  }

  function checkAdjacentMergeSeals(col, row) {
    if ((CFG().seal.unlockRule || 'kill_count') !== 'adjacent_merge') return;
    for (const sl of [...S.seals]) {
      if (Math.abs(sl.col - col) + Math.abs(sl.row - row) === 1) {
        sl.mergesHit += 1;
        if (sl.mergesHit >= sealMergeThreshold(sl.kind)) {
          breakSeal(sl);
        }
      }
    }
  }

  function damageMosquito(m, rawDmg) {
    if (!m || m.hp <= 0) return false;
    const mul = (m.vulnT > 0 && CFG().synergy.smokeZapEnabled) ? m.vulnMul : 1;
    const dmg = Math.max(1, Math.round(rawDmg * mul));
    m.hp -= dmg;
    m.hitFlash = 1;
    addFloat(m.x, m.y - m.r - 4, '-' + dmg, mul > 1 ? '#ffe066' : '#ffffff', mul > 1 ? 13 : 11);
    if (m.hp <= 0) {
      S.kills += 1;
      checkKillSeals();
      S.hitstop = Math.max(S.hitstop, (CFG().feel.hitstopMs || 40) / 1000);
      burst(m.x, m.y, 12, '#ffe08a', 110);
      addRing(m.x, m.y, 6, 150, '#ffd166', 0.25);
      // Toxic mosquito stun below
      if (m.type === 'toxic') {
        const victim = S.items.find((it) => it.col === m.lane);
        if (victim) {
          victim.stunT = Math.max(victim.stunT, CFG().mos.toxic.stunToolSec || 2.0);
          addFloat(laneCenter(m.lane), L.dockTop, '毒液停机!', '#c77dff', 12);
        }
      }
      return true;
    }
    return false;
  }

  function biteDefense(lane, dmg, mosType) {
    if (S.shield > 0) {
      S.shield -= 1;
      addRing(laneCenter(lane), L.biteY, 12, 200, '#6ad7ff', 0.35);
      addFloat(laneCenter(lane), L.biteY - 14, '花露水挡住!', '#6ad7ff', 13);
      AudioFX.shield();
      return;
    }
    S.life = Math.max(0, S.life - dmg);
    S.lastBiteLane = lane;
    S.lastBiteMos = mosType;
    S.flash = 0.85;
    S.shake = Math.max(S.shake, 0.65);
    addFloat(laneCenter(lane), L.biteY - 12, '-' + dmg + ' ❤️', '#ff6b6b', 15);
    AudioFX.bite();
    if (TEL()) TEL().track('line_bite', { lane, mos_type: mosType, dmg, life_after: S.life });

    if (S.life <= 0) {
      S.mode = 'lose';
      S.drag = null;
      AudioFX.updateBuzz(0);
      AudioFX.fail();
      if (TEL()) {
        TEL().track('level_fail', {
          duration_sec: Number(S.elapsed.toFixed(2)),
          progress_pct: Number((S.kills / Math.max(1, S.quota)).toFixed(3)),
          last_bite_lane: lane,
          last_bite_mos_type: mosType,
          nests_alive: S.nests.length,
          vacancy_rate: Number((freeActiveCells().length / Math.max(1, allActiveCells().length)).toFixed(3)),
          effective_actions: S.mergeCount + S.swapCount + S.nestSlaps,
        });
      }
    }
  }

  function spawnNestAtLane(lane) {
    const spot = nearestFreeCell(lane, 0);
    if (!spot) {
      biteDefense(lane, CFG().nest.biteOnFullDmg || 1, 'nest_full');
      return;
    }
    const n = {
      id: nextId++,
      col: spot.c,
      row: spot.r,
      hp: CFG().nest.hp || 15,
      maxHp: CFG().nest.hp || 15,
      breedT: CFG().nest.breedTime || 12,
      breedLeft: CFG().nest.breedLimit || 0,
      spawnT: CFG().nest.spawnerIntervalSec || 6,
      flash: 1,
      squash: 0,
      bornSec: S.elapsed,
      slaps: 0,
    };
    S.nests.push(n);
    const q = cellRect(n.col, n.row, 1);
    addRing(q.x + q.w / 2, q.y + q.h / 2, 10, 140, '#ff6b6b', 0.4);
    AudioFX.bite();
    if (TEL()) TEL().track('nest_event', { sub_type: 'spawn', col: n.col, row: n.row });
  }

  function slapNest(n, dmg = null, isToolSmash = false) {
    if (!n || !S.nests.includes(n)) return;
    const hit = dmg != null ? dmg : (CFG().nest.handDmg || 5);
    n.hp -= hit;
    n.flash = 1;
    n.squash = 1;
    n.slaps += 1;
    S.nestSlaps += 1;
    const q = cellRect(n.col, n.row, 1);
    const cx = q.x + q.w / 2, cy = q.y + q.h / 2;
    burst(cx, cy, 10, '#ff9f68', 95);
    addFloat(cx, cy - 16, '-' + hit, '#ffe0b2', 14);
    S.shake = Math.max(S.shake, 0.35);
    AudioFX.slap();
    if (TEL()) TEL().track('nest_event', { sub_type: 'slap', col: n.col, slap_count: n.slaps, is_tool_smash: isToolSmash });

    if (n.hp <= 0) {
      S.nests = S.nests.filter((x) => x !== n);
      S.nestCleared += 1;
      burst(cx, cy, 18, '#ffd166', 130);
      addRing(cx, cy, 8, 190, '#ffd166', 0.35);
      addFloat(cx, cy - 22, '拍碎!', '#9be564', 15);
      if (S.guide && S.guide.id === 'first_nest') dismissGuide('first_nest');
      if (TEL()) TEL().track('nest_event', { sub_type: 'clear', col: n.col, slap_count: n.slaps, alive_sec: Number((S.elapsed - n.bornSec).toFixed(2)) });
    }
  }

  function updateMosquitos(dt) {
    let maxNear = 0;
    const buzzRatio = CFG().feel.buzzNearRatio || 0.7;

    for (const m of [...S.mosquitos]) {
      if (m.hp <= 0) continue;
      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt * 6);
      if (m.slowT > 0) {
        m.slowT = Math.max(0, m.slowT - dt);
        if (m.slowT === 0) m.slowMul = 1;
      }
      if (m.vulnT > 0) {
        m.vulnT = Math.max(0, m.vulnT - dt);
        if (m.vulnT === 0) m.vulnMul = 1;
      }
      if (m.poisonT > 0) {
        m.poisonT = Math.max(0, m.poisonT - dt);
        m.hp -= m.poisonDps * dt;
        if (m.hp <= 0) {
          S.kills += 1;
          checkKillSeals();
          burst(m.x, m.y, 8, '#7ae5c8', 80);
          continue;
        }
      }

      // Zigzag hop
      if (m.type === 'zigzag') {
        m.hopT -= dt;
        if (m.hopT <= 0) {
          m.hopT = CFG().mos.zigzag.hopIntervalSec || 2.8;
          const active = Array.from(S.activeCols);
          const adj = active.filter((c) => Math.abs(c - m.lane) === 1);
          if (adj.length) m.lane = adj[Math.floor(Math.random() * adj.length)];
        }
      }

      // Split mother
      if (m.type === 'split' && m.splitT > 0) {
        m.splitT -= dt;
        if (m.splitT <= 0) {
          m.hp = 0;
          const cnt = CFG().mos.split.childCount || 2;
          for (let i = 0; i < cnt; i++) {
            const child = spawnMosquito('mini', m.lane, m.y);
            child.hp = 5;
            child.maxHp = 5;
            child.speed = 82 * (CFG().mos.speedScale || 0.62) * ((S.levelDef && S.levelDef.speedMul) || 1);
            child.x = m.x + (i === 0 ? -14 : 14);
          }
          addFloat(m.x, m.y, '分裂!', '#ff9b8f', 12);
          continue;
        }
      }

      const targetX = laneCenter(m.lane) + Math.sin(S.elapsed * 3.5 + m.wobble) * 10;
      m.x = lerp(m.x, targetX, Math.min(1, dt * 6));
      m.y += m.speed * m.slowMul * dt;

      const distRatio = (m.y - L.fieldTop) / Math.max(1, L.biteY - L.fieldTop);
      if (distRatio >= buzzRatio) {
        maxNear = Math.max(maxNear, (distRatio - buzzRatio) / (1 - buzzRatio));
      }

      if (m.y >= L.biteY) {
        m.hp = 0;
        if (m.breeder) {
          spawnNestAtLane(m.lane);
        } else {
          biteDefense(m.lane, m.biteDmg, m.type);
        }
      }
    }

    S.mosquitos = S.mosquitos.filter((m) => m.hp > 0);
    AudioFX.updateBuzz(S.mode === 'playing' ? maxNear : 0);
  }

  function updateNests(dt) {
    for (const n of [...S.nests]) {
      if (n.flash > 0) n.flash = Math.max(0, n.flash - dt * 5);
      if (n.squash > 0) n.squash = Math.max(0, n.squash - dt * 6);
      if (n.breedLeft > 0) {
        n.breedT -= dt;
        if (n.breedT <= 0) {
          n.breedLeft -= 1;
          n.breedT = CFG().nest.breedTime || 12;
          const spot = nearestFreeCell(n.col, n.row);
          if (spot) {
            S.nests.push({
              id: nextId++,
              col: spot.c,
              row: spot.r,
              hp: Math.round((CFG().nest.hp || 15) * 0.7),
              maxHp: Math.round((CFG().nest.hp || 15) * 0.7),
              breedT: CFG().nest.breedTime || 12,
              breedLeft: 0,
              flash: 1,
              squash: 0,
              bornSec: S.elapsed,
              slaps: 0,
            });
            addFloat(laneCenter(spot.c), L.gridY + spot.r * (L.cellH + L.gap), '繁衍!', '#ff8b7d', 12);
          } else {
            biteDefense(n.col, CFG().nest.biteOnFullDmg || 1, 'nest_breed_full');
          }
        }
      }
    }
  }

  // ---------- Auto Combat & PvZ Dual-Life ----------
  function toolAttackSpan(it) {
    const weather = CFG().env.weather || 'clear';
    if (it.family === 'control') {
      const base = it.tier >= 4 ? 5 : it.tier >= 2 ? 1 : 0;
      return weather === 'sultry' ? base + 1 : base;
    }
    if (it.family === 'burst') {
      return it.tier >= 4 ? 5 : it.tier >= 2 ? 1 : 0;
    }
    return 0;
  }

  function targetsInSpan(col, span) {
    const list = S.mosquitos.filter((m) => m.hp > 0 && Math.abs(m.lane - col) <= span);
    const rule = CFG().tool.targetRule || 'nearest_line';
    list.sort((a, b) => {
      if (rule === 'lowest_hp') return a.hp - b.hp || b.y - a.y;
      if (rule === 'highest_hp') return b.hp - a.hp || b.y - a.y;
      return b.y - a.y; // nearest_line
    });
    return list;
  }

  function hasNeighborHaste(it) {
    if (!CFG().synergy.neighborHasteEnabled) return false;
    const minT = CFG().synergy.neighborHasteMinTier || 3;
    return S.items.some((o) => o !== it && o.tier >= minT && (Math.abs(o.col - it.col) + Math.abs(o.row - it.row) === 1));
  }

  function fireToolAuto(it) {
    const q = cellRect(it.col, it.row, it.size);
    const ox = q.x + q.w / 2;
    const oy = q.y + q.h / 2;
    const span = toolAttackSpan(it);
    const candidates = targetsInSpan(it.col, span);
    if (!candidates.length) return false;

    const idx = clamp(it.tier - 1, 0, 3);
    it.bounce = 1;

    if (it.family === 'burst') {
      const dmg = CFG().tool.burst.dmg[idx] || 10;
      const weather = CFG().env.weather || 'clear';
      const bonusChain = weather === 'humid_storm' ? (CFG().env.humidZapBonusChain || 1) : 0;

      if (it.tier === 1) {
        const t = candidates[0];
        S.arcs.push({ points: [{ x: ox, y: oy }, { x: t.x, y: t.y }], color: '#ffe066', life: 0.22, maxLife: 0.22 });
        damageMosquito(t, dmg);
      } else if (it.tier === 2) {
        const maxC = (CFG().tool.burst.t2Chain || 3) + bonusChain;
        const hits = candidates.slice(0, maxC);
        const pts = [{ x: ox, y: oy }, ...hits.map((m) => ({ x: m.x, y: m.y }))];
        S.arcs.push({ points: pts, color: '#ffd166', life: 0.26, maxLife: 0.26 });
        hits.forEach((m) => damageMosquito(m, dmg));
      } else {
        // T3 & T4 pierce main lane + splash neighbors
        const main = candidates.filter((m) => m.lane === it.col);
        const side = candidates.filter((m) => m.lane !== it.col);
        const splashRatio = CFG().tool.burst.t3SplashRatio || 0.45;
        const targets = main.length ? main : candidates.slice(0, 3);
        targets.forEach((m) => {
          S.arcs.push({ points: [{ x: ox, y: oy }, { x: m.x, y: m.y }], color: it.tier >= 4 ? '#a0c4ff' : '#ffb703', life: 0.25, maxLife: 0.25 });
          damageMosquito(m, dmg);
        });
        side.slice(0, 4 + bonusChain).forEach((m) => {
          S.arcs.push({ points: [{ x: ox, y: oy }, { x: m.x, y: m.y }], color: '#ffd166', life: 0.2, maxLife: 0.2 });
          damageMosquito(m, Math.round(dmg * splashRatio));
        });
      }
      AudioFX.zap(it.tier);
    } else if (it.family === 'control') {
      const slowMul = CFG().tool.control.slowMul[idx] || 0.4;
      const weatherMul = CFG().env.weather === 'humid_storm' ? (CFG().env.humidSmokeMul || 0.7) : 1;
      const slowSec = (CFG().tool.control.slowSec[idx] || 3.5) * weatherMul;
      const vulnMul = CFG().tool.control.vulnMul || 1.35;
      candidates.forEach((m) => {
        m.slowT = Math.max(m.slowT, slowSec);
        m.slowMul = Math.min(m.slowMul, slowMul);
        m.vulnT = Math.max(m.vulnT, slowSec);
        m.vulnMul = Math.max(m.vulnMul, vulnMul);
        if (it.tier >= 3 && CFG().tool.control.lureEnabled && m.lane !== it.col) {
          m.x = lerp(m.x, laneCenter(it.col), 0.22);
        }
        if (it.tier >= 3) {
          m.poisonT = Math.max(m.poisonT, slowSec);
          m.poisonDps = Math.max(m.poisonDps, it.tier * 0.9);
        }
      });
      const lead = candidates[0];
      S.smokes.push({ x0: ox, y0: oy, x1: lead.x, y1: lead.y, life: 0.55, maxLife: 0.55 });
      AudioFX.smoke();
    }

    // Finite durability mode (default: low tier fewer shots, merged higher tier more shots, vanish on 0!)
    if (CFG().tool.lifeMode === 'finite') {
      it.usesLeft -= 1;
      if (it.usesLeft <= 0) {
        S.exhaustCount += 1;
        const isMaxTier = it.tier >= (CFG().merge.maxTier || 4);
        const dCfg = (CFG().tool && CFG().tool.durability) || {};
        S.dyingTools.push({
          item: { family: it.family, tier: it.tier, col: it.col, row: it.row, size: it.size, usesLeft: 0, maxUses: it.maxUses, pop: 0, bounce: 0, stunT: 0, overloadMax: 0 },
          life: 0.24,
          maxLife: 0.24,
        });
        if (S.drag && S.drag.item === it) S.drag = null;
        if (isMaxTier && dCfg.t4ExitFinisher !== false) {
          triggerOverloadFinisher(it);
        } else {
          S.items = S.items.filter((x) => x !== it);
          burst(ox, oy, 14, it.family === 'burst' ? '#ffd166' : '#7ae5c8', 85);
          addRing(ox, oy, 8, 120, '#ff9b8f', 0.25);
          addFloat(ox, oy - 14, '耗尽消失', '#ffb4a2', 12);
        }
      }
    }
    return true;
  }

  function triggerOverloadFinisher(it) {
    const q = cellRect(it.col, it.row, it.size);
    const ox = q.x + q.w / 2, oy = q.y + q.h / 2;
    const dmg = CFG().merge.t4FinisherDmg || 60;
    let kills = 0;
    for (const m of [...S.mosquitos]) {
      if (m.hp <= 0) continue;
      if (it.family === 'burst') {
        S.arcs.push({ points: [{ x: ox, y: oy }, { x: m.x, y: m.y }], color: '#90e0ef', life: 0.45, maxLife: 0.45 });
        if (damageMosquito(m, dmg)) kills += 1;
      } else {
        m.slowT = Math.max(m.slowT, 8);
        m.slowMul = 0.15;
        m.vulnT = 8;
        m.vulnMul = 1.6;
        if (damageMosquito(m, Math.round(dmg * 0.45))) kills += 1;
      }
    }
    addRing(ox, oy, 16, 480, it.family === 'burst' ? '#90e0ef' : '#7ae5c8', 0.55);
    addFloat(W / 2, L.biteY - 40, it.family === 'burst' ? '雷暴过载清屏!' : '驱蚊风暴清场!', '#ffe066', 18);
    S.shake = Math.max(S.shake, 0.9);
    AudioFX.overload();
    S.items = S.items.filter((x) => x !== it);
    if (TEL()) TEL().track('tool_overload', { family: it.family, finisher_kills: kills, freed_cells: it.size || 1 });
  }

  function updateTools(dt) {
    for (const it of [...S.items]) {
      if (it.pop > 0) it.pop = Math.max(0, it.pop - dt * 4);
      if (it.bounce > 0) it.bounce = Math.max(0, it.bounce - dt * 5);
      if (it.stunT > 0) {
        it.stunT = Math.max(0, it.stunT - dt);
        continue;
      }
      if (S.drag && S.drag.item === it) continue;
      if (it.family === 'protect') continue; // Protect is tap-to-use

      // T4 Overload countdown in PvZ dual mode
      if (it.overloadMax > 0 && CFG().tool.lifeMode === 'pvz_dual') {
        it.overloadT -= dt;
        if (it.overloadT <= 0) {
          triggerOverloadFinisher(it);
          continue;
        }
      }

      const hasteMul = hasNeighborHaste(it) ? (1 - (CFG().synergy.neighborHasteCdCut || 0.2)) : 1;
      it.cd = Math.max(0, it.cd - dt / Math.max(0.4, hasteMul));
      if ((CFG().tool.fireMode || 'manual_tap') === 'auto' && it.cd <= 0) {
        if (fireToolAuto(it)) {
          it.maxCd = toolCooldown(it.family, it.tier);
          it.cd = it.maxCd;
        } else {
          it.cd = 0.12;
        }
      }
    }
  }

  // ---------- Merge & Pulse ----------
  function triggerMergePulse(dst) {
    if (!CFG().merge.pulseEnabled) return 0;
    const rangeMode = CFG().merge.pulseRangeMode || 'three_lanes';
    const span = rangeMode === 'full_screen' ? 9 : rangeMode === 'three_lanes' ? 1 : 0;
    const targets = targetsInSpan(dst.col, span);
    const idx = clamp(dst.tier - 1, 0, 3);
    const dmg = CFG().merge.pulseDmg[idx] || 8;
    const slowSec = CFG().merge.pulseSlowSec[idx] || 2.0;
    const q = cellRect(dst.col, dst.row, dst.size);
    const cx = q.x + q.w / 2, cy = q.y + q.h / 2;

    addRing(cx, L.biteY - 20, 14, 380, dst.family === 'burst' ? '#ffd166' : '#7ae5c8', 0.42);
    let kills = 0;
    for (const m of targets) {
      if (dst.family === 'burst') {
        S.arcs.push({ points: [{ x: cx, y: cy }, { x: m.x, y: m.y }], color: '#ffe066', life: 0.28, maxLife: 0.28 });
        if (damageMosquito(m, dmg)) kills += 1;
      } else if (dst.family === 'control') {
        m.slowT = Math.max(m.slowT, slowSec);
        m.slowMul = Math.min(m.slowMul, 0.3);
        m.vulnT = Math.max(m.vulnT, slowSec);
        m.vulnMul = Math.max(m.vulnMul, CFG().tool.control.vulnMul || 1.35);
        S.smokes.push({ x0: cx, y0: cy, x1: m.x, y1: m.y, life: 0.45, maxLife: 0.45 });
      }
    }
    return kills;
  }

  function tryMerge(src, dst) {
    if (!src || !dst || src === dst) return false;
    const maxTier = CFG().merge.maxTier || 4;
    if (src.family !== dst.family || src.tier !== dst.tier || dst.tier >= maxTier) return false;

    const newTier = dst.tier + 1;
    const newSize = toolSizeForTier(newTier);
    let newRow = dst.row;
    if (newSize > (dst.size || 1)) {
      const rows = CFG().board.rows || 4;
      if (newRow + newSize > rows) newRow = rows - newSize;
      // Check if extra cell is free (ignoring src & dst)
      for (let k = 0; k < newSize; k++) {
        const occ = S.items.find((x) => x !== src && x !== dst && itemCovers(x, dst.col, newRow + k));
        if (occ || !isCellUsable(dst.col, newRow + k) || isProducerCell(dst.col, newRow + k) || nestAt(dst.col, newRow + k) || sealAt(dst.col, newRow + k)) {
          addFloat(laneCenter(dst.col), L.gridY + dst.row * (L.cellH + L.gap), '需本列 2 格', '#ff9b8f', 12);
          return false;
        }
      }
    }

    const oldSrcRatio = (src.usesLeft || 1) / Math.max(1, src.maxUses || 1);
    const oldDstRatio = (dst.usesLeft || 1) / Math.max(1, dst.maxUses || 1);

    S.items = S.items.filter((x) => x !== src);
    dst.tier = newTier;
    dst.row = newRow;
    dst.size = newSize;
    dst.maxCd = toolCooldown(dst.family, newTier);
    dst.cd = 0.15;
    dst.pop = 1;

    const newMaxUses = calcToolMaxUses(dst.family, newTier);
    const dCfg = (CFG().tool && CFG().tool.durability) || {};
    if (CFG().tool.lifeMode === 'finite') {
      if (dCfg.mergeRefreshMode === 'inherit_bonus') {
        const avgRatio = (oldSrcRatio + oldDstRatio) / 2;
        const bonus = Number(dCfg.inheritBonusAdd) || 2;
        const computed = Math.max(2, Math.round(newMaxUses * avgRatio) + bonus);
        dst.maxUses = Math.max(newMaxUses, computed);
        dst.usesLeft = computed;
      } else {
        dst.maxUses = newMaxUses;
        dst.usesLeft = newMaxUses;
      }
    } else {
      dst.maxUses = newMaxUses;
      dst.usesLeft = 999;
    }

    const isMax = newTier >= maxTier;
    dst.overloadMax = (isMax && CFG().tool.lifeMode === 'pvz_dual') ? (CFG().merge.t4OverloadSec || 12) : 0;
    dst.overloadT = dst.overloadMax;

    S.mergeCount += 1;
    S.maxTierReached = Math.max(S.maxTierReached, newTier);
    const isFirst = !S.firstMergeDone;
    S.firstMergeDone = true;

    const q = cellRect(dst.col, dst.row, dst.size);
    const cx = q.x + q.w / 2, cy = q.y + q.h / 2;
    burst(cx, cy, 16, dst.family === 'burst' ? '#e8b960' : dst.family === 'protect' ? '#6ec1e4' : '#74c6ad', 110);
    addRing(cx, cy, 8, 200, '#f3c872', 0.35);
    const mergeLabel = CFG().tool.lifeMode === 'finite' ? `${newTier}阶 · ${dst.usesLeft}次!` : `合体 ${newTier} 阶!`;
    addFloat(cx, cy - 20, mergeLabel, '#ffe08a', 14);
    S.shake = Math.max(S.shake, 0.28);
    AudioFX.merge(newTier);

    const pulseKills = triggerMergePulse(dst);
    checkAdjacentMergeSeals(dst.col, dst.row);
    if (S.guide && (S.guide.id === 'first_merge' || S.guide.id === 'lanes_5')) dismissGuide(S.guide.id);
    if (dst.family === 'control' && S.guide && S.guide.id === 'new_coil') dismissGuide('new_coil');
    if (newTier >= 3 && !S.guidesDone.has('tier3_unlock')) {
      showGuide('tier3_unlock', '新阶解锁 · 3阶大杀器', '3阶赤焰双拍穿透整列+溅射邻列；3阶香炉聚蚊+毒伤！', { itemId: dst.id, maxDur: 3.6 });
    }
    if (TEL()) {
      TEL().track('tool_merge', {
        family: dst.family,
        new_tier: newTier,
        col: dst.col,
        pulse_kills: pulseKills,
        is_first_merge: isFirst,
      });
    }
    return true;
  }

  function activateProtect(it) {
    const idx = clamp(it.tier - 1, 0, 3);
    const mode = CFG().tool.protect.mode || 'shield_charges';
    const q = cellRect(it.col, it.row, it.size);
    const cx = q.x + q.w / 2, cy = q.y + q.h / 2;
    if (mode === 'shield_charges' || mode === 'both') {
      const add = CFG().tool.protect.shieldBlocks[idx] || 1;
      S.shield += add;
      addFloat(cx, cy - 16, '护盾 +' + add, '#6ad7ff', 14);
    }
    if (mode === 'heal_life' || mode === 'both') {
      const heal = CFG().tool.protect.healAmount[idx] || 1;
      S.life = Math.min(S.lifeMax, S.life + heal);
      addFloat(cx, cy - 30, '生命 +' + heal, '#9be564', 14);
    }
    S.items = S.items.filter((x) => x !== it);
    if (S.guide && S.guide.id === 'new_protect') dismissGuide('new_protect');
    burst(cx, cy, 14, '#6ad7ff', 95);
    AudioFX.shield();
  }

  // ---------- Full New-Item & New-Mechanic Onboarding System ----------
  function showGuide(id, tag, text, extra = {}) {
    if (CFG().debug && CFG().debug.tutorialsEnabled === false) return;
    if (S.guidesDone.has(id) || (S.guide && S.guide.id === id)) return;
    S.guide = { id, tag, text, startSec: S.elapsed, ...extra };
    if (TEL()) TEL().track('guide_step', { guide_id: id, action: 'show', cost_sec: 0 });
  }
  function dismissGuide(id) {
    if (!S.guide || (id && S.guide.id !== id)) return;
    const gid = S.guide.id;
    const cost = Number((S.elapsed - S.guide.startSec).toFixed(2));
    S.guidesDone.add(gid);
    S.guide = null;
    if (TEL()) TEL().track('guide_step', { guide_id: gid, action: 'done', cost_sec: cost });
  }
  function resetGuides() {
    S.guidesDone.clear();
    S.guide = null;
    S.firstMergeDone = false;
    S.tapFireCount = 0;
  }

  function updateGuides() {
    if (CFG().debug && CFG().debug.tutorialsEnabled === false) {
      S.guide = null;
      return;
    }
    if (S.guide) {
      if (S.guide.maxDur && (S.elapsed - S.guide.startSec) >= S.guide.maxDur) {
        dismissGuide(S.guide.id);
        return;
      }
      if (S.guide.nestId && !S.nests.some((n) => n.id === S.guide.nestId)) {
        dismissGuide(S.guide.id);
        return;
      }
      if (S.guide.mosId && !S.mosquitos.some((m) => m.id === S.guide.mosId && m.hp > 0)) {
        dismissGuide(S.guide.id);
        return;
      }
      return;
    }

    const isManual = (CFG().tool.fireMode || 'manual_tap') === 'manual_tap';

    if (!S.guidesDone.has('first_nest') && S.nests.length > 0) {
      showGuide('first_nest', '新玩法 · 手拍蚊巢 🖐️', '带卵蚊漏网会筑巢占格！直接用手连续点击蚊巢拍碎它', { nestId: S.nests[0].id });
      return;
    }

    const prot = S.items.find((it) => it.family === 'protect');
    if (!S.guidesDone.has('new_protect') && prot) {
      showGuide('new_protect', '新道具 · 花露水 🛡️', '点一下【花露水】立即使用，为卧室防线增加免咬护盾！', { itemId: prot.id });
      return;
    }

    if (!S.guidesDone.has('new_seal') && S.seals.length > 0 && S.elapsed > 0.8) {
      showGuide('new_seal', '新地形 · 封印格', '封印格暂不可放工具，累计消灭格上所示数量蚊子即解封获赠工具！', { sealId: S.seals[0].id, maxDur: 4.2 });
      return;
    }

    if (isManual && !S.guidesDone.has('tap_fire') && S.mosquitos.length > 0) {
      const swatter = S.items.find((it) => it.family === 'burst' && targetsInSpan(it.col, toolAttackSpan(it)).length > 0) || S.items.find((it) => it.family === 'burst');
      if (swatter && S.mosquitos[0].y > L.fieldTop + 34) {
        showGuide('tap_fire', '新操作 · 点击手动发射', '点一下【电蚊拍】发射闪电灭蚊！（底部格数是剩余次数）', { itemId: swatter.id });
        return;
      }
    }

    if ((!isManual || S.guidesDone.has('tap_fire')) && !S.guidesDone.has('first_merge') && S.elapsed >= 1.2) {
      const pair = hasAnyMergePair();
      if (pair) {
        showGuide('first_merge', '新玩法 · 二合变色升阶', '拖动两个相同工具重叠合体！变色升阶、次数翻倍、还能跨道链击', { fromId: pair[0].id, toId: pair[1].id });
        return;
      }
    }

    if (!S.guidesDone.has('supply_exhaust') && S.exhaustCount >= 1) {
      showGuide('supply_exhaust', '新机制 · 用尽消散与补给', '工具次数耗尽会消散！底部木箱慢速补货，剩1次时拿去合体最赚', { showProducer: true, maxDur: 4.2 });
      return;
    }

    const coil = S.items.find((it) => it.family === 'control');
    if (!S.guidesDone.has('new_coil') && coil && S.mosquitos.length > 0 && S.elapsed >= 0.8) {
      showGuide('new_coil', '开启 3 跑道 · 新道具【蚊香🌀】', isManual ? '可拖动工具换跑道！点一下【蚊香】放烟熏慢蚊子，电拍打它更痛' : '开启3跑道！把【蚊香】拖到快蚊跑道熏慢它，电拍打它更痛', { itemId: coil.id });
      return;
    }

    const fastMos = S.mosquitos.find((m) => m.type === 'fast' && m.y > L.fieldTop + 30);
    if (!S.guidesDone.has('new_fast') && S.guidesDone.has('new_coil') && fastMos) {
      showGuide('new_fast', '新蚊种 · 疾速花蚊', '花蚊飞得更快！先点蚊香青烟减速，再用电拍收割', { mosId: fastMos.id, maxDur: 3.6 });
      return;
    }

    if (!S.guidesDone.has('lanes_5') && S.activeCols.size >= 5 && S.elapsed >= 0.6) {
      showGuide('lanes_5', '新战场 · 5 条跑道全开', '5条跑道全开！合出2阶金电拍或2阶蚊香，一发即可覆盖相邻3条跑道', { maxDur: 3.8 });
      return;
    }

    const tankMos = S.mosquitos.find((m) => m.type === 'tank' && m.y > L.fieldTop + 28);
    if (!S.guidesDone.has('first_tank') && tankMos) {
      showGuide('first_tank', '新强敌 · 厚皮重甲蚊', '重甲大蚊血厚咬人疼！先点蚊香挂易伤，再连点2~3阶电拍集火！', { mosId: tankMos.id, maxDur: 4.2 });
      return;
    }
  }

  function checkWinAndResidual() {
    if (S.mode !== 'playing') return;
    if (S.spawned < S.quota) return;
    if (S.mosquitos.length > 0) return;

    if (S.nests.length > 0) {
      if (S.residualStartSec === null) S.residualStartSec = S.elapsed;
      return;
    }

    if (S.residualStartSec !== null && TEL()) {
      TEL().track('residual_nest_wait', {
        nests_left: 0,
        wait_sec: Number((S.elapsed - S.residualStartSec).toFixed(2)),
      });
      S.residualStartSec = null;
    }

    S.mode = 'win';
    S.drag = null;
    AudioFX.updateBuzz(0);
    AudioFX.win();
    spawnConfetti();

    const stars = S.life >= Math.ceil(S.lifeMax * 0.8) ? 3 : S.life >= Math.ceil(S.lifeMax * 0.5) ? 2 : 1;
    SAVE.stars[S.levelId] = Math.max(SAVE.stars[S.levelId] || 0, stars);
    SAVE.unlocked = Math.max(SAVE.unlocked, Math.min((CFG().levels || []).length, S.levelId + 1));
    saveSave();

    const avgVac = S.vacancySamples.length
      ? S.vacancySamples.reduce((a, b) => a + b, 0) / S.vacancySamples.length
      : freeActiveCells().length / Math.max(1, allActiveCells().length);

    if (TEL()) {
      TEL().track('level_win', {
        duration_sec: Number(S.elapsed.toFixed(2)),
        life_left: S.life,
        stars,
        effective_actions: S.mergeCount + S.swapCount + S.nestSlaps,
        merge_count: S.mergeCount,
        swap_count: S.swapCount,
        nest_cleared: S.nestCleared,
        max_tier_reached: S.maxTierReached,
        avg_vacancy_rate: Number(avgVac.toFixed(3)),
      });
    }
  }

  function updateWind(dt) {
    const mode = CFG().env.windMode || 'none';
    if (mode === 'none') return;
    S.windTimer -= dt;
    if (S.windTimer <= 0) {
      S.windTimer = CFG().env.windIntervalSec || 12;
      let dir = 0;
      if (mode === 'left') dir = -1;
      else if (mode === 'right') dir = 1;
      else dir = (S.windDir <= 0) ? 1 : -1;
      S.windDir = dir;
      const shift = (CFG().env.windShiftCols || 1) * dir;
      const active = Array.from(S.activeCols).sort((a, b) => a - b);
      if (active.length > 1 && S.mosquitos.length > 0) {
        for (const m of S.mosquitos) {
          const idx = active.indexOf(m.lane);
          if (idx >= 0) {
            const nextIdx = clamp(idx + shift, 0, active.length - 1);
            m.lane = active[nextIdx];
          }
        }
        showBanner(dir > 0 ? '🌬️ 穿堂右风 · 蚊群右移！' : '🌬️ 穿堂左风 · 蚊群左移！', 1.8);
      }
    }
  }

  // ---------- Main Update ----------
  function update(dt) {
    if (S.bannerTimer > 0) S.bannerTimer = Math.max(0, S.bannerTimer - dt);
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 3.5);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 3.0);
    if (S.highlightTimer > 0) S.highlightTimer = Math.max(0, S.highlightTimer - dt);
    if (S.producer.pulse > 0) S.producer.pulse = Math.max(0, S.producer.pulse - dt * 4);

    // VFX always tick
    S.arcs.forEach((a) => { a.life -= dt; }); S.arcs = S.arcs.filter((a) => a.life > 0);
    S.smokes.forEach((s) => { s.life -= dt; }); S.smokes = S.smokes.filter((s) => s.life > 0);
    S.rings.forEach((r) => { r.r += r.speed * dt; r.life -= dt; }); S.rings = S.rings.filter((r) => r.life > 0);
    S.particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }); S.particles = S.particles.filter((p) => p.life > 0);
    S.floats.forEach((f) => { f.y -= 28 * dt; f.life -= dt; }); S.floats = S.floats.filter((f) => f.life > 0);
    S.confetti.forEach((c) => { c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vrot * dt; });
    S.dyingTools.forEach((d) => { d.life -= dt; }); S.dyingTools = S.dyingTools.filter((d) => d.life > 0);

    if (S.mode !== 'playing') return;

    if (S.hitstop > 0) {
      S.hitstop = Math.max(0, S.hitstop - dt);
      return;
    }

    S.elapsed += dt;
    if (TEL()) TEL().setElapsed(S.elapsed);

    // 10s heartbeat board sample
    S.sampleTimer -= dt;
    if (S.sampleTimer <= 0) {
      S.sampleTimer = 10;
      const free = freeActiveCells().length;
      const tot = Math.max(1, allActiveCells().length);
      const vac = free / tot;
      S.vacancySamples.push(vac);
      if (TEL()) {
        TEL().track('board_sample', {
          free_cells: free,
          vacancy_rate: Number(vac.toFixed(3)),
          mos_count: S.mosquitos.length,
          nest_count: S.nests.length,
          tool_tiers: S.items.map((it) => `${it.family[0]}${it.tier}`),
        });
      }
    }

    const worldDt = S.guide ? dt * 0.28 : dt;
    updateSupply(worldDt);
    updateSpawning(worldDt);
    updateWind(worldDt);
    updateMosquitos(worldDt);
    updateNests(worldDt);
    updateTools(dt);
    updateGuides();
    checkWinAndResidual();
  }

  // ---------- Pointer Input & Top-Bar / Modal Buttons ----------
  function pointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * (W / rect.width), y: (e.clientY - rect.top) * (H / rect.height) };
  }

  function topNavButtons() {
    const r = 17;
    const y = 27;
    return [
      { id: 'sound', x: W - 26, y, r },
      { id: 'restart', x: W - 66, y, r },
      { id: 'home', x: W - 106, y, r },
    ];
  }

  function homeButtons() {
    const levels = CFG().levels || [];
    const bw = Math.min(W - 44, 340);
    const bh = 68;
    const gap = 11;
    const startY = 148;
    return levels.map((lv, i) => ({
      id: 'level',
      levelId: lv.id,
      x: (W - bw) / 2,
      y: startY + i * (bh + gap),
      w: bw,
      h: bh,
      locked: !(CFG().debug.unlockAllLevels || lv.id <= SAVE.unlocked),
    }));
  }

  function modalButtons() {
    const pw = Math.min(W - 48, 326);
    const ph = 290;
    const px = (W - pw) / 2;
    const py = (H - ph) / 2;
    const list = [];
    if (S.mode === 'win' && S.levelId < (CFG().levels || []).length) {
      list.push({ id: 'next', x: px + 24, y: py + ph - 114, w: pw - 48, h: 46, label: '进入下一关', primary: true });
      list.push({ id: 'again', x: px + 24, y: py + ph - 58, w: (pw - 58) / 2, h: 40, label: '↻ 重玩' });
      list.push({ id: 'home', x: px + 34 + (pw - 58) / 2, y: py + ph - 58, w: (pw - 58) / 2, h: 40, label: '🏠 回首页' });
    } else {
      list.push({ id: 'again', x: px + 24, y: py + ph - 106, w: pw - 48, h: 46, label: '↻ 再来一局', primary: true });
      list.push({ id: 'home', x: px + 24, y: py + ph - 50, w: pw - 48, h: 38, label: '🏠 返回选关' });
    }
    return list;
  }

  function onDown(e) {
    e.preventDefault();
    AudioFX.init();
    const p = pointerPos(e);

    if (S.mode === 'home') {
      for (const b of homeButtons()) {
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
          if (b.locked) return;
          AudioFX.ui();
          startLevel(b.levelId);
          return;
        }
      }
      return;
    }

    if (S.mode === 'win' || S.mode === 'lose') {
      for (const b of modalButtons()) {
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
          AudioFX.ui();
          if (b.id === 'next') startLevel(S.levelId + 1);
          else if (b.id === 'again') startLevel(S.levelId);
          else if (b.id === 'home') showHome(false);
          return;
        }
      }
      return;
    }

    // Permanent top-bar nav buttons
    for (const nb of topNavButtons()) {
      if (Math.hypot(p.x - nb.x, p.y - nb.y) <= nb.r + 4) {
        if (nb.id === 'sound') {
          SAVE.sound = !SAVE.sound;
          saveSave();
          if (!SAVE.sound) AudioFX.updateBuzz(0);
          else AudioFX.ui();
        } else if (nb.id === 'restart') {
          if (TEL()) {
            TEL().track('level_abort', {
              reason: 'restart',
              progress_pct: S.quota ? S.kills / S.quota : 0,
              nests_alive: S.nests.length,
              mos_alive: S.mosquitos.length,
            });
          }
          AudioFX.ui();
          startLevel(S.levelId);
        } else if (nb.id === 'home') {
          AudioFX.ui();
          showHome(true);
        }
        return;
      }
    }

    if (S.guide && S.guide._cardRect) {
      const gr = S.guide._cardRect;
      if (p.x >= gr.x && p.x <= gr.x + gr.w && p.y >= gr.y && p.y <= gr.y + gr.h) {
        AudioFX.ui();
        dismissGuide(S.guide.id);
        return;
      }
    }

    // Board interactions
    const cell = cellAt(p.x, p.y);
    if (!cell) return;

    // 1. Producer tap (manual produce when enabled)
    if (isProducerCell(cell.c, cell.r)) {
      if ((CFG().supply.mode || 'auto_only') !== 'auto_only') {
        spawnSupplyTool(true);
      } else {
        S.producer.pulse = 0.8;
        AudioFX.ui();
      }
      return;
    }

    // 2. Nest hand-slap (ALWAYS allowed!)
    const nest = nestAt(cell.c, cell.r);
    if (nest) {
      slapNest(nest);
      return;
    }

    // 3. Tool drag or tap
    const it = itemAt(cell.c, cell.r);
    if (it) {
      S.drag = { item: it, x: p.x, y: p.y, sx: p.x, sy: p.y, hoverCol: it.col, hoverRow: it.row, moved: false, pid: e.pointerId };
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    }
  }

  function onMove(e) {
    if (!S.drag || e.pointerId !== S.drag.pid) return;
    e.preventDefault();
    const p = pointerPos(e);
    S.drag.x = p.x;
    S.drag.y = p.y;
    if (Math.hypot(p.x - S.drag.sx, p.y - S.drag.sy) > 8) S.drag.moved = true;
    const cell = cellAt(p.x, p.y);
    if (cell && isColActive(cell.c)) {
      S.drag.hoverCol = cell.c;
      S.drag.hoverRow = cell.r;
    }
  }

  function onUp(e) {
    if (!S.drag || e.pointerId !== S.drag.pid) return;
    e.preventDefault();
    const d = S.drag;
    S.drag = null;
    const it = d.item;

    // Simple tap on tool
    if (!d.moved) {
      if (it.family === 'protect') {
        activateProtect(it);
      } else if ((CFG().tool.fireMode || 'manual_tap') === 'manual_tap') {
        const q = cellRect(it.col, it.row, it.size);
        const ox = q.x + q.w / 2, oy = q.y + q.h / 2;
        if (it.stunT > 0) {
          addFloat(ox, oy - 12, '麻痹中!', '#c77dff', 12);
          return;
        }
        if (it.cd > 0) return;

        S.highlightLane = it.col;
        S.highlightTimer = 0.35;

        if (fireToolAuto(it)) {
          S.tapFireCount += 1;
          it.maxCd = CFG().tool.manualTapCd || 0.25;
          it.cd = it.maxCd;
          if (S.guide) {
            if (S.guide.id === 'tap_fire' || S.guide.id === 'supply_exhaust' || S.guide.id === 'tier3_unlock') dismissGuide(S.guide.id);
            else if (S.guide.id === 'new_coil' && it.family === 'control') dismissGuide('new_coil');
            else if (S.guide.id === 'new_fast' || S.guide.id === 'first_tank') dismissGuide(S.guide.id);
          }
        } else {
          it.bounce = 1;
          AudioFX.ui();
          if (CFG().tool.missConsumesUse && CFG().tool.lifeMode === 'finite') {
            it.usesLeft -= 1;
            addFloat(ox, oy - 14, '打空 -1', '#ff9b8f', 12);
            if (it.usesLeft <= 0) {
              S.exhaustCount += 1;
              S.dyingTools.push({
                item: { family: it.family, tier: it.tier, col: it.col, row: it.row, size: it.size, usesLeft: 0, maxUses: it.maxUses, pop: 0, bounce: 0, stunT: 0, overloadMax: 0 },
                life: 0.24,
                maxLife: 0.24,
              });
              S.items = S.items.filter((x) => x !== it);
            }
          } else {
            addFloat(ox, oy - 14, '本道无蚊', '#9fd3c7', 11);
          }
        }
      } else {
        it.bounce = 1;
        S.highlightLane = it.col;
        S.highlightTimer = 0.7;
        AudioFX.ui();
      }
      return;
    }

    const p = pointerPos(e);
    const cell = cellAt(p.x, p.y);
    if (!cell || !isCellUsable(cell.c, cell.r) || isProducerCell(cell.c, cell.r)) return;

    // Drag onto nest -> smash if enabled
    const targetNest = nestAt(cell.c, cell.r);
    if (targetNest) {
      if (CFG().nest.dragSmashEnabled) {
        const dmg = CFG().nest.dragSmashDmgByTier[clamp(it.tier - 1, 0, 3)] || 18;
        S.items = S.items.filter((x) => x !== it);
        slapNest(targetNest, dmg, true);
      }
      return;
    }

    const other = itemAt(cell.c, cell.r);
    if (other && other !== it) {
      // Try merge first
      if (tryMerge(it, other)) return;
      // Otherwise swap if allowed
      if (CFG().synergy.dragSwapAllowed && (it.size || 1) === (other.size || 1)) {
        const fromCol = it.col;
        const oc = other.col, or = other.row;
        other.col = it.col; other.row = it.row;
        it.col = oc; it.row = or;
        it.pop = 0.5; other.pop = 0.5;
        applyMoveCd(it);
        S.swapCount += 1;
        if (it.family === 'control' && S.guide && S.guide.id === 'new_coil') dismissGuide('new_coil');
        if (S.guide && S.guide.id === 'lanes_5') dismissGuide('lanes_5');
        AudioFX.ui();
        if (TEL()) TEL().track('tool_move', { family: it.family, tier: it.tier, from_col: fromCol, to_col: it.col, is_swap: true });
      }
      return;
    }

    // Move to empty cell
    if (!other && footprintFits(cell.c, cell.r, it.size || 1, it)) {
      const fromCol = it.col;
      it.col = cell.c;
      it.row = cell.r;
      it.pop = 0.5;
      applyMoveCd(it);
      if (fromCol !== it.col) {
        S.swapCount += 1;
        if (it.family === 'control' && S.guide && S.guide.id === 'new_coil') dismissGuide('new_coil');
        if (S.guide && S.guide.id === 'lanes_5') dismissGuide('lanes_5');
        if (TEL()) TEL().track('tool_move', { family: it.family, tier: it.tier, from_col: fromCol, to_col: it.col, is_swap: false });
      }
      AudioFX.ui();
    }
  }

  function applyMoveCd(it) {
    const ratio = CFG().synergy.moveResetCdRatio || 0;
    if (ratio > 0) it.cd = Math.max(it.cd, it.maxCd * ratio);
  }

  // ---------- Clean Flat Vector Drawing ----------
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

  function drawBackground() {
    ctx.fillStyle = '#081214';
    ctx.fillRect(0, 0, W, H);
    if (ROOM_IMG.complete && ROOM_IMG.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = 0.42;
      const scale = Math.max(W / ROOM_IMG.naturalWidth, (L.biteY + 40) / ROOM_IMG.naturalHeight);
      const dw = ROOM_IMG.naturalWidth * scale;
      const dh = ROOM_IMG.naturalHeight * scale;
      ctx.drawImage(ROOM_IMG, (W - dw) / 2, 0, dw, dh);
      ctx.restore();
    }
    const g = ctx.createLinearGradient(0, L.fieldTop, 0, H);
    g.addColorStop(0, 'rgba(8, 18, 20, 0.32)');
    g.addColorStop(0.55, 'rgba(8, 18, 20, 0.78)');
    g.addColorStop(1, 'rgba(7, 14, 16, 0.96)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function drawLanes() {
    const cols = CFG().board.cols || 5;
    const hoverCol = S.drag ? S.drag.hoverCol : (S.highlightTimer > 0 ? S.highlightLane : -1);
    const hoverSpan = S.drag ? toolAttackSpan(S.drag.item) : 0;

    for (let c = 0; c < cols; c++) {
      const lx = L.gridX + c * (L.cellW + L.gap);
      const active = isColActive(c);
      const inHover = hoverCol >= 0 && Math.abs(c - hoverCol) <= hoverSpan && active;

      if (!active) {
        ctx.fillStyle = 'rgba(4, 9, 11, 0.58)';
        ctx.fillRect(lx - 2, L.fieldTop, L.cellW + 4, L.biteY - L.fieldTop);
      } else {
        ctx.fillStyle = inHover ? 'rgba(255, 224, 102, 0.12)' : 'rgba(143, 211, 199, 0.045)';
        ctx.fillRect(lx, L.fieldTop, L.cellW, L.biteY - L.fieldTop);
        if (CFG().debug.showLaneGuides !== false) {
          ctx.strokeStyle = inHover ? 'rgba(255, 224, 102, 0.35)' : 'rgba(143, 211, 199, 0.14)';
          ctx.setLineDash([5, 6]);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(lx + L.cellW / 2, L.fieldTop + 8);
          ctx.lineTo(lx + L.cellW / 2, L.biteY - 4);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }

    // Defense line bar
    ctx.strokeStyle = S.shield > 0 ? '#6ad7ff' : 'rgba(255, 220, 160, 0.35)';
    ctx.lineWidth = S.shield > 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(L.gridX, L.biteY);
    ctx.lineTo(W - L.gridX, L.biteY);
    ctx.stroke();
  }

  function drawProducerBox(x, y, w, h) {
    const scale = 1 + S.producer.pulse * 0.1;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.scale(scale, scale);

    // Warm bedside walnut toolbox (blends with summer-night bedroom furniture, distinct from weapon cards)
    ctx.strokeStyle = '#b99364';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w * 0.17, -h * 0.33);
    ctx.lineTo(-w * 0.17, -h * 0.42);
    ctx.lineTo(w * 0.17, -h * 0.42);
    ctx.lineTo(w * 0.17, -h * 0.33);
    ctx.stroke();

    rr(-w * 0.43, -h * 0.33, w * 0.86, h * 0.75, 10);
    ctx.fillStyle = '#4a3220';
    ctx.fill();
    ctx.strokeStyle = '#a88052';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Darker walnut lid band
    rr(-w * 0.45, -h * 0.33, w * 0.9, h * 0.21, 7);
    ctx.fillStyle = '#332114';
    ctx.fill();
    ctx.strokeStyle = '#b99364';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Auto-charge progress ring in center of crate
    let interval = CFG().supply.autoInterval || 2.2;
    if (
      CFG().guard.emptyBoardBoost !== false &&
      !S.items.some((it) => it.family !== 'protect') &&
      (S.mosquitos.length > 0 || S.spawned < S.quota)
    ) {
      interval = Math.min(interval, CFG().guard.emptyBoardInterval || 0.6);
    }
    const prog = clamp(S.producer.timer / interval, 0, 1);
    ctx.beginPath();
    ctx.arc(0, h * 0.08, w * 0.19, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(12, 8, 5, 0.5)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, h * 0.08, w * 0.19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
    ctx.strokeStyle = '#e5b968';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Soft warm brass '+' latch
    ctx.strokeStyle = '#f2dfc0';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-4.5, h * 0.08); ctx.lineTo(4.5, h * 0.08);
    ctx.moveTo(0, h * 0.08 - 4.5); ctx.lineTo(0, h * 0.08 + 4.5);
    ctx.stroke();

    ctx.restore();
  }

  // Helper: draw one mini swatter shape centered at (0,0) with given size & colors
  function drawSingleRacket(w, h, rimColor, plateColor, boltColor, showMesh, wideEars) {
    const rx = w * (wideEars ? 0.23 : 0.20);
    const ry = h * (wideEars ? 0.23 : 0.21);
    const cy = -h * 0.09;

    // Optional T2 metallic side conductor ears
    if (wideEars) {
      ctx.fillStyle = boltColor;
      rr(-rx - 4, cy - 7, 5, 14, 2);
      ctx.fill();
      rr(rx - 1, cy - 7, 5, 14, 2);
      ctx.fill();
    }

    // Handle + neck
    ctx.fillStyle = rimColor;
    rr(-w * 0.048, h * 0.09, w * 0.096, h * 0.22, 3.5);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-w * 0.09, h * 0.08);
    ctx.lineTo(w * 0.09, h * 0.08);
    ctx.lineTo(w * 0.048, h * 0.16);
    ctx.lineTo(-w * 0.048, h * 0.16);
    ctx.closePath();
    ctx.fill();

    // Grip band accent
    ctx.fillStyle = plateColor;
    ctx.fillRect(-w * 0.048, h * 0.19, w * 0.096, 3);

    // Outer racket rim
    ctx.fillStyle = rimColor;
    ctx.beginPath();
    ctx.ellipse(0, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner dark electric mesh plate
    ctx.fillStyle = plateColor;
    ctx.beginPath();
    ctx.ellipse(0, cy, rx * 0.77, ry * 0.77, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle crisp 2x2 grid mesh so it unmistakably reads as a mosquito swatter
    if (showMesh) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, cy, rx * 0.74, ry * 0.74, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 238, 196, 0.24)';
      ctx.lineWidth = 1;
      const step = rx * 0.45;
      for (let d = -step; d <= step; d += step) {
        ctx.beginPath();
        ctx.moveTo(d, cy - ry); ctx.lineTo(d, cy + ry);
        ctx.moveTo(-rx, cy + d); ctx.lineTo(rx, cy + d);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Center lightning emblem
    ctx.fillStyle = boltColor;
    ctx.beginPath();
    ctx.moveTo(w * 0.025, cy - ry * 0.56);
    ctx.lineTo(-w * 0.075, cy - ry * 0.05);
    ctx.lineTo(-w * 0.01, cy - ry * 0.05);
    ctx.lineTo(-w * 0.035, cy + ry * 0.55);
    ctx.lineTo(w * 0.08, cy - ry * 0.12);
    ctx.lineTo(w * 0.012, cy - ry * 0.12);
    ctx.closePath();
    ctx.fill();
  }

  function drawToolSilhouette(it, cx, cy, w, h) {
    const scale = 1 + it.pop * 0.22 + it.bounce * 0.12;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    const t = clamp(it.tier, 1, 4);

    // Theme-harmonious Summer-Night Bedroom Palette with DISTINCT cross-hue shift on every merge!
    // Burst (Swatter): T1 Wood-Bronze -> T2 Golden-Amber -> T3 Crimson-Flame -> T4 Midnight-Violet
    // Control (Coil):  T1 Sage-Green  -> T2 Firefly-Emerald -> T3 Nocturnal-Cyan-Gold -> T4 Mystic-Amethyst
    const PAL = {
      burst: [
        { bg0: '#36281c', bg1: '#241a12', border: '#a88256', glow: null, main: '#dcc5a4', sub: '#45301d', accent: '#f0c76e' }, // T1: 胡桃木棕 + 米木单拍
        { bg0: '#6e4d12', bg1: '#473008', border: '#ffd25a', glow: 'rgba(255,210,90,0.30)', main: '#ffd55e', sub: '#3d2805', accent: '#fff6cc' }, // T2: 琥珀鎏金 + 亮金黄拍
        { bg0: '#6b1d2f', bg1: '#42101c', border: '#ff8e6e', glow: 'rgba(255,120,90,0.34)', main: '#ff9770', sub: '#3b0c16', accent: '#ffe066' }, // T3: 赤焰绯红 + 珊瑚赤橙双拍
        { bg0: '#35236b', bg1: '#1e1340', border: '#c77dff', glow: 'rgba(199,125,255,0.38)', main: '#e0aaff', sub: '#190d36', accent: '#72efdd' }, // T4: 极夜紫电 + 冰青紫雷球塔
      ],
      control: [
        { bg0: '#1c2e26', bg1: '#13201a', border: '#5c9e84', glow: null, main: '#cfe6da', sub: '#12241d', accent: '#e76f51' }, // T1: 艾草暗灰绿
        { bg0: '#184f3c', bg1: '#0f3327', border: '#6ff2c5', glow: 'rgba(111,242,197,0.25)', main: '#8cf7d2', sub: '#0d2e22', accent: '#ff8c42' }, // T2: 萤火翠玉绿
        { bg0: '#1b4766', bg1: '#102c40', border: '#8be9fd', glow: 'rgba(139,233,253,0.30)', main: '#b8f2ff', sub: '#0e283b', accent: '#ffd573' }, // T3: 幽夜青金香炉
        { bg0: '#3f2461', bg1: '#26143d', border: '#e0aaff', glow: 'rgba(224,170,255,0.34)', main: '#f3d9ff', sub: '#211036', accent: '#72efdd' }, // T4: 幻紫寒烟灵鼎
      ],
      protect: [
        { bg0: '#1a303c', bg1: '#12212a', border: '#599ec2', glow: null, main: '#d8f0fc', sub: '#174259', accent: '#82d4f7' }, // T1
        { bg0: '#1f4759', bg1: '#132e3b', border: '#75d5ff', glow: 'rgba(117,213,255,0.22)', main: '#9ee4ff', sub: '#154459', accent: '#d8f7ff' }, // T2
        { bg0: '#27594d', bg1: '#173830', border: '#9ef5d8', glow: 'rgba(158,245,216,0.28)', main: '#c9ffed', sub: '#154036', accent: '#ffd470' }, // T3
        { bg0: '#344c80', bg1: '#1e2e52', border: '#b8d4ff', glow: 'rgba(184,212,255,0.35)', main: '#eef5ff', sub: '#1d325e', accent: '#72efdd' }, // T4
      ],
    };

    const style = (PAL[it.family] || PAL.burst)[t - 1];
    const cw = w * 0.9, ch = h * 0.9;

    // Card soft vertical gradient fill
    const grad = ctx.createLinearGradient(0, -ch / 2, 0, ch / 2);
    grad.addColorStop(0, style.bg0);
    grad.addColorStop(1, style.bg1);
    rr(-cw / 2, -ch / 2, cw, ch, 13);
    ctx.fillStyle = grad;
    ctx.fill();

    // Inner ambient halo for Tier 2+
    if (style.glow) {
      const rg = ctx.createRadialGradient(0, -2, 2, 0, -2, cw * 0.52);
      rg.addColorStop(0, style.glow);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      rr(-cw / 2, -ch / 2, cw, ch, 13);
      ctx.fill();
    }

    // Tier 3+ double inner trim frame so higher tiers feel clearly upgraded
    if (t >= 3) {
      rr(-cw / 2 + 3.5, -ch / 2 + 3.5, cw - 7, ch - 7, 10);
      ctx.strokeStyle = t === 4 ? 'rgba(180, 242, 255, 0.45)' : 'rgba(255, 228, 158, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    const isMergeMatch = S.drag && S.drag.item !== it && S.drag.item.family === it.family && S.drag.item.tier === it.tier && it.tier < (CFG().merge.maxTier || 4);
    const isManualReady = !S.drag && it.family !== 'protect' && (CFG().tool.fireMode || 'manual_tap') === 'manual_tap' && it.cd <= 0 && targetsInSpan(it.col, toolAttackSpan(it)).length > 0;
    rr(-cw / 2, -ch / 2, cw, ch, 13);
    if (isMergeMatch) {
      ctx.strokeStyle = '#a8e870';
      ctx.lineWidth = 3.5;
    } else if (isManualReady) {
      const pulse = 0.6 + Math.sin(performance.now() * 0.01) * 0.4;
      ctx.strokeStyle = it.family === 'burst' ? `rgba(255, 232, 130, ${pulse})` : `rgba(130, 255, 220, ${pulse})`;
      ctx.lineWidth = 2.6;
    } else {
      ctx.strokeStyle = style.border;
      ctx.lineWidth = 1.4 + t * 0.45;
    }
    ctx.stroke();

    // ---------- Distinct 1 -> 2 -> 3 -> 4 Shape Evolution by Family ----------
    ctx.save();
    ctx.translate(0, -2); // leave tidy room at bottom for segmented durability bar

    if (it.family === 'burst') {
      if (t === 1) {
        // Tier 1: Single tilted household swatter (-22 deg), modest & immediately recognizable
        ctx.save();
        ctx.rotate(-0.36);
        drawSingleRacket(w * 0.92, h * 0.92, style.main, style.sub, style.accent, true, false);
        ctx.restore();
      } else if (t === 2) {
        // Tier 2: Upright heavy power-swatter with dual side conductor ears + top electric arc
        drawSingleRacket(w * 1.0, h * 0.96, style.main, style.sub, style.accent, true, true);
        // Crackling top electric arc
        ctx.strokeStyle = style.accent;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-w * 0.16, -h * 0.31);
        ctx.lineTo(-w * 0.05, -h * 0.36);
        ctx.lineTo(w * 0.05, -h * 0.32);
        ctx.lineTo(w * 0.16, -h * 0.36);
        ctx.stroke();
      } else if (t === 3) {
        // Tier 3: Twin Crossed X-Swatters + central crimson-gold power core!
        ctx.save();
        ctx.rotate(-0.48);
        drawSingleRacket(w * 0.84, h * 0.86, '#e06d53', style.sub, style.accent, false, false);
        ctx.restore();
        ctx.save();
        ctx.rotate(0.48);
        drawSingleRacket(w * 0.84, h * 0.86, style.main, style.sub, style.accent, true, false);
        ctx.restore();
        // Central golden emblem badge at intersection
        ctx.fillStyle = style.accent;
        ctx.beginPath();
        ctx.arc(0, -h * 0.04, w * 0.11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3b2106';
        ctx.beginPath();
        ctx.arc(0, -h * 0.04, w * 0.06, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Tier 4: Midnight Storm Tesla Orb Tower (floating electric core + twin coils + 4 lightning rays)
        ctx.strokeStyle = style.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.03, w * 0.31, h * 0.13, 0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.03, w * 0.31, h * 0.13, -0.35, 0, Math.PI * 2);
        ctx.stroke();
        // Pedestal base
        ctx.fillStyle = style.main;
        rr(-w * 0.14, h * 0.12, w * 0.28, h * 0.12, 3);
        ctx.fill();
        // Glowing Tesla core
        ctx.fillStyle = style.accent;
        ctx.beginPath();
        ctx.arc(0, -h * 0.05, w * 0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, -h * 0.05, w * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (it.family === 'control') {
      if (t === 1) {
        // Tier 1: Small 1.5-turn single mosquito coil 🌀 + tiny metal stand + 1 red ember
        // Little triangular metal stand at bottom
        ctx.strokeStyle = 'rgba(213, 239, 230, 0.55)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-w * 0.1, h * 0.22);
        ctx.lineTo(0, h * 0.02);
        ctx.lineTo(w * 0.1, h * 0.22);
        ctx.stroke();

        // Compact 1.5-loop spiral
        ctx.strokeStyle = style.main;
        ctx.lineWidth = Math.max(3.2, w * 0.062);
        ctx.lineCap = 'round';
        ctx.beginPath();
        const maxA = Math.PI * 2 * 1.45;
        let ex = 0, ey = 0;
        for (let a = 0; a <= maxA; a += 0.2) {
          const rad = w * 0.035 + (a / maxA) * (w * 0.165);
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad + h * 0.01;
          if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          ex = px; ey = py;
        }
        ctx.stroke();

        // Single glowing coral ember + single gentle wisp
        ctx.fillStyle = style.accent;
        ctx.beginPath(); ctx.arc(ex, ey, w * 0.052, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(213, 239, 230, 0.7)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(ex, ey - 4);
        ctx.quadraticCurveTo(ex - 5, ey - 11, ex + 2, ey - 16);
        ctx.stroke();
      } else if (t === 2) {
        // Tier 2: Wider 2.4-turn dense coil 🌀 on a round ash-dish base + 2 embers & twin smoke curls
        // Ash dish base arc
        ctx.fillStyle = 'rgba(117, 199, 174, 0.22)';
        ctx.beginPath();
        ctx.ellipse(0, h * 0.04, w * 0.29, h * 0.25, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = style.main;
        ctx.lineWidth = Math.max(3.2, w * 0.058);
        ctx.lineCap = 'round';
        ctx.beginPath();
        const maxA = Math.PI * 2 * 2.35;
        let ex = 0, ey = 0;
        for (let a = 0; a <= maxA; a += 0.18) {
          const rad = w * 0.03 + (a / maxA) * (w * 0.225);
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad + h * 0.03;
          if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          ex = px; ey = py;
        }
        ctx.stroke();

        // Two embers (outer tip + inner secondary core) + twin smoke curls
        [[ex, ey], [-ex * 0.55, -ey * 0.45 + h * 0.03]].forEach(([mx, my], idx) => {
          ctx.fillStyle = style.accent;
          ctx.beginPath(); ctx.arc(mx, my, w * (idx === 0 ? 0.058 : 0.045), 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffe66d';
          ctx.beginPath(); ctx.arc(mx, my, w * 0.024, 0, Math.PI * 2); ctx.fill();
        });
        ctx.strokeStyle = 'rgba(233, 251, 244, 0.82)';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(-5, -h * 0.14); ctx.quadraticCurveTo(-11, -h * 0.24, -3, -h * 0.32);
        ctx.moveTo(6, -h * 0.12); ctx.quadraticCurveTo(12, -h * 0.22, 4, -h * 0.31);
        ctx.stroke();
      } else if (t === 3) {
        // Tier 3: Summer-Night Twin-Eared Incense Burner / Censer Pot (completely distinct silhouette!)
        // Side ring handles
        ctx.strokeStyle = '#ffd573';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(-w * 0.24, h * 0.05, w * 0.055, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(w * 0.24, h * 0.05, w * 0.055, 0, Math.PI * 2); ctx.stroke();

        // Round censer belly + 2 little feet
        ctx.fillStyle = style.main;
        rr(-w * 0.16, h * 0.18, w * 0.07, h * 0.08, 2); ctx.fill();
        rr(w * 0.09, h * 0.18, w * 0.07, h * 0.08, 2); ctx.fill();
        rr(-w * 0.23, -h * 0.06, w * 0.46, h * 0.27, 11);
        ctx.fill();

        // Domed censer lid + knob
        ctx.fillStyle = '#a3f2d8';
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.07, w * 0.2, h * 0.08, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd573';
        ctx.beginPath(); ctx.arc(0, -h * 0.16, w * 0.04, 0, Math.PI * 2); ctx.fill();

        // Mini glowing spiral 🌀 engraved on censer belly
        ctx.strokeStyle = style.sub;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2.6; a += 0.25) {
          const rad = 1.5 + a * (w * 0.014);
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad + h * 0.07;
          if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // 3 lush emerald smoke plumes rising above lid
        ctx.strokeStyle = '#c8fff0';
        ctx.lineWidth = 2.2;
        [-w * 0.11, 0, w * 0.11].forEach((sx, i) => {
          ctx.beginPath();
          ctx.moveTo(sx, -h * 0.18);
          ctx.quadraticCurveTo(sx + (i === 1 ? 6 : -6), -h * 0.26, sx, -h * 0.34);
          ctx.stroke();
        });
      } else {
        // Tier 4: Tempest Cyclone Censer (double swirling vortex aura + glowing jade core)
        ctx.strokeStyle = style.accent;
        ctx.lineWidth = 2.4;
        for (let k = 0; k < 3; k++) {
          const off = (k * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.arc(0, 0, w * 0.27, off, off + Math.PI * 0.48);
          ctx.stroke();
        }
        ctx.fillStyle = style.main;
        ctx.beginPath(); ctx.arc(0, 0, w * 0.17, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = style.sub;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 3.2; a += 0.22) {
          const rad = 1.5 + a * (w * 0.013);
          const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
          if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    } else if (it.family === 'protect') {
      // Floral Water bottle progression (T1 round droplet phial -> T2 tall spray bottle -> T3 winged gold-cap decanter -> T4 halo fountain)
      ctx.fillStyle = style.main;
      if (t === 1) {
        ctx.beginPath(); ctx.arc(0, h * 0.08, w * 0.16, 0, Math.PI * 2); ctx.fill();
        rr(-w * 0.06, -h * 0.16, w * 0.12, h * 0.14, 2.5); ctx.fill();
        ctx.fillStyle = style.accent;
        rr(-w * 0.08, -h * 0.22, w * 0.16, h * 0.06, 2); ctx.fill();
      } else if (t === 2) {
        rr(-w * 0.13, -h * 0.08, w * 0.26, h * 0.34, 7); ctx.fill();
        rr(-w * 0.06, -h * 0.21, w * 0.12, h * 0.14, 2.5); ctx.fill();
        // Spray nozzle head
        rr(-w * 0.08, -h * 0.27, w * 0.19, h * 0.07, 2.5); ctx.fill();
      } else {
        // Winged shield flourishes on T3/T4
        if (t === 4) {
          ctx.strokeStyle = style.accent;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, h * 0.03, w * 0.29, 0, Math.PI * 2); ctx.stroke();
        }
        rr(-w * 0.18, -h * 0.08, w * 0.36, h * 0.34, 8); ctx.fill();
        ctx.fillStyle = '#ffd470';
        rr(-w * 0.09, -h * 0.25, w * 0.18, h * 0.16, 3.5); ctx.fill();
      }
      // Cooling water droplet emblem on bottle
      ctx.fillStyle = style.sub;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.0);
      ctx.quadraticCurveTo(w * 0.08, h * 0.1, 0, h * 0.16);
      ctx.quadraticCurveTo(-w * 0.08, h * 0.1, 0, h * 0.0);
      ctx.fill();
    }

    ctx.restore(); // end silhouette group

    // ---------- Top-Right Tier Pill (harmonious dark night badge + warm crisp digit) ----------
    const bx = w * 0.3, by = -h * 0.3;
    ctx.fillStyle = 'rgba(10, 18, 20, 0.92)';
    ctx.beginPath();
    ctx.arc(bx, by, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = style.border;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = style.main;
    ctx.font = `800 13px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(it.tier), bx, by + 0.5);

    // ---------- Bottom Durability Gauge (Finite Mode) or Overload Bar (PvZ Mode) ----------
    if (it.family !== 'protect') {
      if (CFG().tool.lifeMode === 'finite') {
        const maxU = Math.max(1, it.maxUses || calcToolMaxUses(it.family, it.tier));
        const leftU = clamp(it.usesLeft, 0, maxU);
        const lowWarn = leftU <= 2 && leftU < maxU;
        const barColor = lowWarn ? '#ff8b7d' : style.border;
        const barW = cw * 0.76;
        const barX = -barW / 2;
        const barY = ch / 2 - 9;

        if (maxU <= 8) {
          // Crisp discrete segments so players count exact remaining shots at a glance!
          const segGap = 2;
          const segW = (barW - segGap * (maxU - 1)) / maxU;
          for (let i = 0; i < maxU; i++) {
            ctx.fillStyle = i < leftU ? barColor : 'rgba(0, 0, 0, 0.45)';
            rr(barX + i * (segW + segGap), barY, Math.max(2, segW), 4.2, 1.5);
            ctx.fill();
          }
        } else {
          // Smooth high-capacity bar + compact count badge for T3/T4 (e.g. 12 / 19 shots)
          ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
          rr(barX, barY, barW, 4.5, 2);
          ctx.fill();
          ctx.fillStyle = barColor;
          rr(barX, barY, barW * (leftU / maxU), 4.5, 2);
          ctx.fill();
        }

        // Tiny clean remaining number at top-left corner so exact count is always crystal clear
        ctx.fillStyle = lowWarn ? '#ff9b8f' : 'rgba(236, 230, 216, 0.85)';
        ctx.font = `700 10px ${UI_FONT}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${leftU}`, -cw / 2 + 6, -ch / 2 + 10);
      } else if (it.overloadMax > 0 && CFG().tool.lifeMode === 'pvz_dual') {
        const ratio = clamp(it.overloadT / it.overloadMax, 0, 1);
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(-w * 0.34, h * 0.34, w * 0.68, 4.5);
        ctx.fillStyle = '#8ce0ff';
        ctx.fillRect(-w * 0.34, h * 0.34, w * 0.68 * ratio, 4.5);
      }
    }

    // Stun overlay
    if (it.stunT > 0) {
      rr(-cw / 2, -ch / 2, cw, ch, 13);
      ctx.fillStyle = 'rgba(130, 55, 190, 0.48)';
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPalmIcon(scaleFactor) {
    ctx.save();
    ctx.scale(scaleFactor, scaleFactor);
    ctx.fillStyle = '#f5ebe6';
    rr(-7, -2, 14, 12, 4.5);
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#f5ebe6';
    ctx.lineWidth = 3.0;
    const fingers = [
      [-6.5, 2, -11, -3.5],
      [-4.8, -2, -5.8, -11],
      [-1.5, -2.5, -1.5, -13],
      [2.0, -2.5, 2.4, -12],
      [5.2, -1.5, 6.6, -9.5],
    ];
    for (const [x0, y0, x1, y1] of fingers) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawNest(n) {
    const q = cellRect(n.col, n.row, 1);
    const cx = q.x + q.w / 2, cy = q.y + q.h / 2;
    const sx = 1 + n.squash * 0.18;
    const sy = 1 - n.squash * 0.16;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);

    // Night-harmonious deep burgundy-crimson nest card (clear danger signal without neon glare)
    rr(-q.w * 0.44, -q.h * 0.44, q.w * 0.88, q.h * 0.88, 13);
    ctx.fillStyle = n.flash > 0.3 ? '#b5533c' : '#5e1922';
    ctx.fill();
    ctx.strokeStyle = '#d96b70';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = 'rgba(24, 5, 8, 0.52)';
    ctx.beginPath();
    ctx.arc(0, -1, q.w * 0.28, 0, Math.PI * 2);
    ctx.fill();

    const palmPulse = (q.w / 60) * (0.94 + Math.sin(performance.now() * 0.009) * 0.07);
    ctx.save();
    ctx.translate(0, 1);
    drawPalmIcon(palmPulse);
    ctx.restore();

    // HP bar
    const hpRatio = clamp(n.hp / n.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(-q.w * 0.34, q.h * 0.3, q.w * 0.68, 5.5);
    ctx.fillStyle = '#f0a868';
    ctx.fillRect(-q.w * 0.34, q.h * 0.3, q.w * 0.68 * hpRatio, 5.5);

    if (n.breedLeft > 0) {
      const bProg = 1 - clamp(n.breedT / (CFG().nest.breedTime || 12), 0, 1);
      ctx.beginPath();
      ctx.arc(0, -1, q.w * 0.39, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * bProg);
      ctx.strokeStyle = '#e5b968';
      ctx.lineWidth = 2.8;
      ctx.stroke();
    }

    ctx.restore();

    const isResidual = S.spawned >= S.quota && S.mosquitos.length === 0;
    if (isResidual || (S.guide && S.guide.id === 'first_nest' && S.guide.nestId === n.id)) {
      const bob = Math.sin(performance.now() * 0.01) * 5;
      ctx.fillStyle = '#f3c45a';
      ctx.beginPath();
      ctx.moveTo(cx, q.y - 6 + bob);
      ctx.lineTo(cx - 9, q.y - 18 + bob);
      ctx.lineTo(cx + 9, q.y - 18 + bob);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawSeal(sl) {
    const q = cellRect(sl.col, sl.row, 1);
    const cx = q.x + q.w / 2, cy = q.y + q.h / 2;
    ctx.save();
    ctx.translate(cx, cy);

    const palette = {
      dust: { bg: '#5c6770', border: '#ced4da', label: '尘' },
      web: { bg: '#495057', border: '#f8f9fa', label: '网' },
      ice: { bg: '#1d6f8a', border: '#caf0f8', label: '冰' },
    }[sl.kind] || { bg: '#5c6770', border: '#ced4da', label: '封' };

    rr(-q.w * 0.44, -q.h * 0.44, q.w * 0.88, q.h * 0.88, 12);
    ctx.fillStyle = palette.bg;
    ctx.fill();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Clean geometric motif by seal kind
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.8;
    if (sl.kind === 'web') {
      ctx.beginPath();
      ctx.moveTo(-14, -14); ctx.lineTo(14, 14);
      ctx.moveTo(14, -14); ctx.lineTo(-14, 14);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.stroke();
    } else if (sl.kind === 'ice') {
      ctx.beginPath();
      ctx.moveTo(0, -14); ctx.lineTo(12, 0); ctx.lineTo(0, 14); ctx.lineTo(-12, 0);
      ctx.closePath();
      ctx.stroke();
    }

    // Remaining unlock count
    const rule = CFG().seal.unlockRule || 'kill_count';
    const left = rule === 'kill_count'
      ? Math.max(0, sealKillThreshold(sl.kind) - (S.kills - sl.baseKills))
      : Math.max(0, sealMergeThreshold(sl.kind) - sl.mergesHit);

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 14px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${left}`, 0, 1);

    ctx.restore();
  }

  function drawBoard() {
    const cols = CFG().board.cols || 5;
    const rows = CFG().board.rows || 4;

    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const q = cellRect(c, r, 1);
        const usable = isCellUsable(c, r);
        rr(q.x, q.y, q.w, q.h, 12);
        if (!usable) {
          ctx.fillStyle = 'rgba(10, 16, 18, 0.32)';
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(143, 211, 199, 0.18)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    // Seals
    S.seals.forEach(drawSeal);

    // Producer
    const pq = cellRect(S.producer.col, S.producer.row, 1);
    drawProducerBox(pq.x, pq.y, pq.w, pq.h);

    // Nests
    S.nests.forEach(drawNest);

    // Shrinking fade-out ghosts for tools that just ran out of uses
    for (const d of S.dyingTools) {
      const ratio = clamp(d.life / d.maxLife, 0, 1);
      const q = cellRect(d.item.col, d.item.row, d.item.size);
      ctx.save();
      ctx.globalAlpha = ratio * 0.85;
      ctx.translate(q.x + q.w / 2, q.y + q.h / 2);
      ctx.scale(0.25 + ratio * 0.75, 0.25 + ratio * 0.75);
      ctx.rotate((1 - ratio) * 0.35);
      drawToolSilhouette(d.item, 0, 0, q.w, q.h);
      ctx.restore();
    }

    // Non-dragged tools
    for (const it of S.items) {
      if (S.drag && S.drag.item === it) continue;
      const q = cellRect(it.col, it.row, it.size);
      drawToolSilhouette(it, q.x + q.w / 2, q.y + q.h / 2, q.w, q.h);
    }

    // Dragged tool on top
    if (S.drag) {
      const it = S.drag.item;
      const q = cellRect(it.col, it.row, it.size);
      drawToolSilhouette(it, S.drag.x, S.drag.y - 10, q.w * 1.06, q.h * 1.06);
    }

    // Optional stamina bar when manual supply mode is turned on
    if ((CFG().supply.mode || 'auto_only') !== 'auto_only') {
      const bx = L.gridX, by = H - 30, bw = W - L.gridX * 2 - 74, bh = 10;
      rr(bx, by, bw, bh, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fill();
      rr(bx, by, bw * clamp(S.stamina / S.staminaMax, 0, 1), bh, 5);
      ctx.fillStyle = '#ffd166';
      ctx.fill();
      ctx.fillStyle = '#e8e2d2';
      ctx.font = `600 10px ${UI_FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(`⚡ 体力 ${Math.floor(S.stamina)}/${S.staminaMax}（点箱子催产）`, bx, by - 4);
    }
  }

  function drawMosquitos() {
    const hoverCol = S.drag ? S.drag.hoverCol : -1;
    const hoverSpan = S.drag ? toolAttackSpan(S.drag.item) : 0;

    for (const m of S.mosquitos) {
      ctx.save();
      ctx.translate(m.x, m.y);

      // Drag target reticle!
      if (hoverCol >= 0 && Math.abs(m.lane - hoverCol) <= hoverSpan) {
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, m.r + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      const img = MOS_IMG[m.sprite];
      if (img && img.complete && img.naturalWidth > 0) {
        const s = m.r * 2.2;
        ctx.drawImage(img, -s / 2, -s / 2, s, s);
      } else {
        ctx.fillStyle = m.type === 'tank' ? '#d4a04c' : m.type === 'fast' ? '#c77dff' : '#e07a5f';
        ctx.beginPath();
        ctx.arc(0, 0, m.r * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }

      if (m.hitFlash > 0.2) {
        ctx.fillStyle = `rgba(255,255,255,${m.hitFlash * 0.75})`;
        ctx.beginPath();
        ctx.arc(0, 0, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Slowed cyan aura
      if (m.slowT > 0) {
        ctx.strokeStyle = '#7ae5c8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, m.r + 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Breeder egg badge
      if (m.breeder) {
        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath();
        ctx.arc(m.r * 0.7, m.r * 0.65, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(m.r * 0.7, m.r * 0.65, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crisp HP bar
      if (m.hp < m.maxHp || m.type === 'tank') {
        const bw = m.r * 1.9;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(-bw / 2, -m.r - 8, bw, 4.5);
        ctx.fillStyle = m.type === 'tank' ? '#ffd166' : '#ff6b6b';
        ctx.fillRect(-bw / 2, -m.r - 8, bw * clamp(m.hp / m.maxHp, 0, 1), 4.5);
      }
      ctx.restore();
    }
  }

  function drawVfx() {
    // Lightning arcs
    for (const a of S.arcs) {
      ctx.save();
      ctx.globalAlpha = clamp(a.life / a.maxLife, 0, 1);
      ctx.strokeStyle = a.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < a.points.length; i++) {
        const pt = a.points[i];
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else {
          const prev = a.points[i - 1];
          const mx = (prev.x + pt.x) / 2 + rand(-9, 9);
          const my = (prev.y + pt.y) / 2 + rand(-9, 9);
          ctx.lineTo(mx, my);
          ctx.lineTo(pt.x, pt.y);
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    // Smoke ribbons
    for (const s of S.smokes) {
      ctx.save();
      ctx.globalAlpha = clamp(s.life / s.maxLife, 0, 1) * 0.75;
      ctx.strokeStyle = '#7ae5c8';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.x0, s.y0);
      ctx.quadraticCurveTo((s.x0 + s.x1) / 2 + 18, (s.y0 + s.y1) / 2, s.x1, s.y1);
      ctx.stroke();
      ctx.restore();
    }

    // Rings
    for (const r of S.rings) {
      ctx.save();
      ctx.globalAlpha = clamp(r.life / r.maxLife, 0, 1);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of S.particles) {
      ctx.save();
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floats
    for (const f of S.floats) {
      ctx.save();
      ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
      ctx.font = `700 ${f.size}px ${UI_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    if (S.flash > 0.02) {
      ctx.fillStyle = `rgba(255, 80, 70, ${S.flash * 0.25})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawTopBar() {
    ctx.fillStyle = 'rgba(10, 20, 22, 0.88)';
    ctx.fillRect(0, 0, W, L.hudH);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.moveTo(0, L.hudH); ctx.lineTo(W, L.hudH);
    ctx.stroke();

    // Left: Life + optional shield
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `800 16px ${UI_FONT}`;
    ctx.fillStyle = '#ff7b7b';
    const lifeText = S.shield > 0 ? `❤️ ${S.life}  🛡️${S.shield}` : `❤️ ${S.life}`;
    ctx.fillText(lifeText, 14, 27);

    // Center: Remaining mosquitoes OR Residual Nest Alert!
    const remainMos = Math.max(0, (S.quota - S.spawned) + S.mosquitos.length);
    const isResidual = remainMos === 0 && S.nests.length > 0;
    if (isResidual) {
      const pulse = 0.75 + Math.sin(performance.now() * 0.01) * 0.25;
      rr(W / 2 - 92, 9, 178, 36, 18);
      ctx.fillStyle = `rgba(255, 92, 60, ${pulse})`;
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `800 13px ${UI_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`拍碎最后 ${S.nests.length} 个巢过关！`, W / 2 - 3, 27);
    } else {
      ctx.textAlign = 'center';
      ctx.font = `700 14px ${UI_FONT}`;
      ctx.fillStyle = '#f1ead8';
      ctx.fillText(`还剩 ${remainMos} 只蚊子`, W / 2 - 14, 27);
    }

    // Right: Permanent 1-tap icons
    const icons = { home: '🏠', restart: '↻', sound: SAVE.sound ? '🔊' : '🔇' };
    for (const nb of topNavButtons()) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.arc(nb.x, nb.y, nb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `600 15px ${UI_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ece6d8';
      ctx.fillText(icons[nb.id], nb.x, nb.y + 0.5);
    }

    // Surge / event banner
    if (S.bannerTimer > 0 && S.bannerText) {
      rr(W / 2 - 110, L.fieldTop + 10, 220, 32, 16);
      ctx.fillStyle = 'rgba(255, 107, 107, 0.9)';
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `700 13px ${UI_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(S.bannerText, W / 2, L.fieldTop + 26);
    }
  }

  function wrapTextLines(text, maxW, font) {
    ctx.font = font;
    const lines = [];
    let cur = '';
    for (const ch of String(text || '')) {
      if (ctx.measureText(cur + ch).width > maxW && cur.length > 0) {
        lines.push(cur);
        cur = ch;
      } else {
        cur += ch;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawTapRipple(cx, cy) {
    const t = (performance.now() % 1100) / 1100;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 224, 102, ${1 - t * 0.8})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 14 + t * 22, 0, Math.PI * 2);
    ctx.stroke();

    const bounce = Math.sin(t * Math.PI * 2) * 5;
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(cx, cy + bounce, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0c1518';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function drawGuide() {
    if (!S.guide || S.mode !== 'playing') return;
    const g = S.guide;

    // 1. Visual spotlight / pointer on the exact new item, nest, producer, seal, or mosquito!
    if (g.id === 'first_merge') {
      const a = S.items.find((x) => x.id === g.fromId);
      const b = S.items.find((x) => x.id === g.toId);
      if (a && b) {
        const qa = cellRect(a.col, a.row, a.size);
        const qb = cellRect(b.col, b.row, b.size);
        const ax = qa.x + qa.w / 2, ay = qa.y + qa.h / 2;
        const bx = qb.x + qb.w / 2, by = qb.y + qb.h / 2;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 224, 102, 0.65)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.setLineDash([]);
        const t = (performance.now() % 1300) / 1300;
        const fx = lerp(ax, bx, t);
        const fy = lerp(ay, by, t);
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.arc(fx, fy, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0c1518';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
    } else if (g.itemId) {
      const it = S.items.find((x) => x.id === g.itemId);
      if (it) {
        const q = cellRect(it.col, it.row, it.size);
        drawTapRipple(q.x + q.w / 2, q.y + q.h / 2);
      }
    } else if (g.nestId) {
      const n = S.nests.find((x) => x.id === g.nestId);
      if (n) {
        const q = cellRect(n.col, n.row, 1);
        drawTapRipple(q.x + q.w / 2, q.y + q.h / 2);
      }
    } else if (g.showProducer) {
      const pq = cellRect(S.producer.col, S.producer.row, 1);
      drawTapRipple(pq.x + pq.w / 2, pq.y + pq.h / 2);
    } else if (g.sealId) {
      const sl = S.seals.find((x) => x.id === g.sealId);
      if (sl) {
        const q = cellRect(sl.col, sl.row, 1);
        drawTapRipple(q.x + q.w / 2, q.y + q.h / 2);
      }
    } else if (g.mosId) {
      const m = S.mosquitos.find((x) => x.id === g.mosId);
      if (m) {
        ctx.save();
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r + 10 + Math.sin(performance.now() * 0.01) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 2. Clean summer-night onboarding card positioned just above defense line (never covering board cells!)
    const cw = Math.min(W - 28, 344);
    const bodyFont = `600 12.5px ${UI_FONT}`;
    const lines = wrapTextLines(g.text, cw - 28, bodyFont);
    const ch = 40 + lines.length * 18;
    const cx = (W - cw) / 2;
    const cy = Math.max(L.fieldTop + 12, L.biteY - ch - 12);
    g._cardRect = { x: cx, y: cy, w: cw, h: ch };

    ctx.save();
    rr(cx, cy, cw, ch, 14);
    ctx.fillStyle = 'rgba(14, 27, 30, 0.95)';
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top tag pill + '知道了 ×' dismiss cue
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd166';
    ctx.font = `800 11.5px ${UI_FONT}`;
    ctx.fillText(`💡 ${g.tag || '新手引导'}`, cx + 14, cy + 17);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(159, 211, 199, 0.85)';
    ctx.font = `600 10.5px ${UI_FONT}`;
    ctx.fillText('点此收起 ×', cx + cw - 12, cy + 17);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f5efe2';
    ctx.font = bodyFont;
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, cx + 14, cy + 38 + idx * 18);
    });
    ctx.restore();
  }

  function drawHome() {
    drawBackground();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8f2e4';
    ctx.font = `800 28px ${UI_FONT}`;
    ctx.fillText('灭蚊事务所', W / 2, 72);
    ctx.fillStyle = '#8fd3c7';
    ctx.font = `500 13px ${UI_FONT}`;
    const sub = (CFG().tool.fireMode || 'manual_tap') === 'manual_tap'
      ? '点按电拍发射 · 拖放合体变色 · 守住夏夜好觉'
      : '下合成摆位 · 上自动灭蚊 · 守住夏夜好觉';
    ctx.fillText(sub, W / 2, 102);

    const levels = CFG().levels || [];
    for (const b of homeButtons()) {
      const lv = levels.find((x) => x.id === b.levelId);
      rr(b.x, b.y, b.w, b.h, 14);
      ctx.fillStyle = b.locked ? 'rgba(20, 30, 34, 0.65)' : 'rgba(24, 42, 46, 0.92)';
      ctx.fill();
      ctx.strokeStyle = b.locked ? 'rgba(255,255,255,0.08)' : 'rgba(255, 209, 102, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = b.locked ? '#6b7a7d' : '#fff4dc';
      ctx.font = `700 15px ${UI_FONT}`;
      ctx.fillText(lv.name, b.x + 18, b.y + 27);
      ctx.fillStyle = b.locked ? '#566467' : '#9bc4bc';
      ctx.font = `400 12px ${UI_FONT}`;
      ctx.fillText(lv.subtitle, b.x + 18, b.y + 49);

      const st = SAVE.stars[lv.id] || 0;
      ctx.textAlign = 'right';
      ctx.font = `700 15px ${UI_FONT}`;
      ctx.fillStyle = b.locked ? '#566467' : '#ffd166';
      ctx.fillText(b.locked ? '🔒' : '★'.repeat(st) + '☆'.repeat(3 - st), b.x + b.w - 16, b.y + 36);
    }
  }

  function drawModal() {
    ctx.fillStyle = 'rgba(4, 10, 12, 0.72)';
    ctx.fillRect(0, 0, W, H);

    // Confetti behind win card
    for (const c of S.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }

    const pw = Math.min(W - 48, 326);
    const ph = 290;
    const px = (W - pw) / 2;
    const py = (H - ph) / 2;
    rr(px, py, pw, ph, 18);
    ctx.fillStyle = '#122226';
    ctx.fill();
    ctx.strokeStyle = S.mode === 'win' ? '#ffd166' : '#ff6b6b';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    if (S.mode === 'win') {
      const praise = WIN_PRAISE[clamp(S.levelId - 1, 0, WIN_PRAISE.length - 1)];
      const st = SAVE.stars[S.levelId] || 1;
      ctx.fillStyle = '#ffd166';
      ctx.font = `800 22px ${UI_FONT}`;
      ctx.fillText('★'.repeat(st) + '☆'.repeat(3 - st), W / 2, py + 42);
      ctx.fillStyle = '#fff5e0';
      ctx.font = `800 20px ${UI_FONT}`;
      ctx.fillText(praise.title, W / 2, py + 82);
      ctx.fillStyle = '#9fd3c7';
      ctx.font = `500 12px ${UI_FONT}`;
      ctx.fillText(praise.sub, W / 2, py + 114);
      ctx.fillStyle = '#cfc7b6';
      ctx.font = `400 12px ${UI_FONT}`;
      ctx.fillText(`用时 ${Math.round(S.elapsed)}s · 合成 ${S.mergeCount} 次 · 清巢 ${S.nestCleared} 个`, W / 2, py + 144);
    } else {
      ctx.fillStyle = '#ff7b7b';
      ctx.font = `800 22px ${UI_FONT}`;
      ctx.fillText('防线失守！差点就过了', W / 2, py + 58);
      ctx.fillStyle = '#e8e2d2';
      ctx.font = `500 13px ${UI_FONT}`;
      const mosName = MOS_LABELS[S.lastBiteMos] || '漏网蚊子';
      ctx.fillText(`第 ${S.lastBiteLane + 1} 列被「${mosName}」突破`, W / 2, py + 98);
      ctx.fillStyle = '#9fd3c7';
      ctx.font = `500 12px ${UI_FONT}`;
      ctx.fillText(`进度 ${Math.round((S.kills / Math.max(1, S.quota)) * 100)}% · 试试提前拖电拍换列或合高阶！`, W / 2, py + 128);
    }

    for (const b of modalButtons()) {
      rr(b.x, b.y, b.w, b.h, 12);
      ctx.fillStyle = b.primary ? '#d4a04c' : 'rgba(255,255,255,0.09)';
      ctx.fill();
      ctx.fillStyle = b.primary ? '#0c1518' : '#ece6d8';
      ctx.font = `700 15px ${UI_FONT}`;
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
    }
  }

  function draw() {
    ctx.save();
    ctx.scale(DPR, DPR);
    if (S.shake > 0.01) {
      const mag = S.shake * 5 * (CFG().feel.shakeScale || 1);
      ctx.translate(rand(-mag, mag), rand(-mag, mag));
    }

    if (S.mode === 'home') {
      drawHome();
    } else {
      drawBackground();
      drawLanes();
      drawMosquitos();
      drawBoard();
      drawVfx();
      drawTopBar();
      drawGuide();
      if (S.mode === 'win' || S.mode === 'lose') drawModal();
    }
    ctx.restore();
  }

  // ---------- Loop & Events ----------
  let last = 0;
  function loop(ts) {
    if (!last) last = ts;
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  canvas.addEventListener('pointerdown', onDown, { passive: false });
  canvas.addEventListener('pointermove', onMove, { passive: false });
  canvas.addEventListener('pointerup', onUp, { passive: false });
  canvas.addEventListener('pointercancel', () => { S.drag = null; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('resize', resize);
  window.addEventListener('beforeunload', () => {
    if (S.mode === 'playing' && TEL()) {
      TEL().track('level_abort', {
        reason: 'unload',
        progress_pct: S.quota ? S.kills / S.quota : 0,
        nests_alive: S.nests.length,
        mos_alive: S.mosquitos.length,
      });
    }
  });

  resize();
  if (TEL()) TEL().track('app_open', { viewport_w: window.innerWidth, viewport_h: window.innerHeight, is_returning: SAVE.unlocked > 1 });
  requestAnimationFrame(loop);

  window.__mosquitoGame = {
    state: S,
    reset: startLevel,
    startLevel,
    showHome,
    resetGuides,
  };
})();
