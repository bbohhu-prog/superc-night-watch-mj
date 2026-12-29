// 守夜工作台 v6.0 阶段一 · 核心状态 / 伪随机保底产料 / 阶梯永驻二合 / 挤位与回收
window.SY = window.SY || {};
(function () {
  const D = window.SY_DATA;
  const A = () => window.SY_AUDIO;
  const W = 390, H = 844;

  // 所有按钮与交互槽位严格 >= 44x44px，彻底移除窄条误触广告位（RED-01 / EVAL-02）
  const LAYOUT = {
    coinsHud: { x: 10, y: 6, w: 100, h: 44 },
    waveHud: { x: 114, y: 6, w: 96, h: 44 },
    muteBtn: { x: 224, y: 6, w: 46, h: 44 },
    speedBtn: { x: 276, y: 6, w: 48, h: 44 },
    pause: { x: 330, y: 6, w: 48, h: 44 },
    combat: { x: 12, y: 56, w: 366, h: 342 },
    grid: { x: 21.5, y: 424, cell: 63, gap: 8, cols: 5, rows: 4 },
    bar: { y: 710, h: 134 },
    energy: { x: 12, y: 716, size: 48, gap: 6, cols: 2 },
    energyBar: { x: 122, y: 718, w: 172, h: 20 },
    prodBar: { x: 122, y: 742, w: 172, h: 20 },
    rush: { x: 302, y: 716, w: 76, h: 48 },
    supply: { x: 12, y: 774, size: 52, gap: 6, cols: 4 },
    stash: { x: 244, y: 774, size: 52, gap: 6, cols: 1 },
    recycle: { x: 302, y: 774, w: 76, h: 52 },
    guideBtn: { x: 64, y: 584, w: 262, h: 52 },
  };

  const ROWS = D.ROWS, COLS = D.COLS;
  const SUPPLY_MAX = D.RULES.supplySlots;
  const ENERGY_MAX = D.RULES.energySlots || 2;
  const STASH_MAX = D.RULES.stashSlots;
  const AD = { dur: 2.5, revive: 1 };
  const bloodY = LAYOUT.combat.y + LAYOUT.combat.h - 38;
  const laneW = LAYOUT.combat.w / COLS;
  const laneX = c => LAYOUT.combat.x + (c + 0.5) * laneW;
  const laneAtX = x => Math.max(0, Math.min(COLS - 1, Math.floor((x - LAYOUT.combat.x) / laneW)));
  const gx = c => LAYOUT.grid.x + c * (LAYOUT.grid.cell + LAYOUT.grid.gap);
  const cellRect = (r, c) => ({ x: gx(c), y: LAYOUT.grid.y + r * (LAYOUT.grid.cell + LAYOUT.grid.gap), w: LAYOUT.grid.cell, h: LAYOUT.grid.cell });
  const cellCenterIdx = i => { const b = cellRect(Math.floor(i / COLS), i % COLS); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; };
  const cellCenterOf = it => {
    const b = cellRect(it.row, it.col);
    const h = (it.span || 1) > 1 ? b.h * 2 + LAYOUT.grid.gap : b.h;
    return { x: b.x + b.w / 2, y: b.y + h / 2 };
  };
  const gridAt = (x, y) => {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const b = cellRect(r, c);
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return { r, c, idx: r * COLS + c };
    }
    return null;
  };
  const supplyRect = i => ({
    x: LAYOUT.supply.x + i * (LAYOUT.supply.size + LAYOUT.supply.gap),
    y: LAYOUT.supply.y, w: LAYOUT.supply.size, h: LAYOUT.supply.size,
  });
  const energyRect = i => ({
    x: LAYOUT.energy.x + i * (LAYOUT.energy.size + LAYOUT.energy.gap),
    y: LAYOUT.energy.y, w: LAYOUT.energy.size, h: LAYOUT.energy.size,
  });
  const stashRect = i => ({
    x: LAYOUT.stash.x + i * (LAYOUT.stash.size + LAYOUT.stash.gap),
    y: LAYOUT.stash.y, w: LAYOUT.stash.size, h: LAYOUT.stash.size,
  });
  const inRect = (x, y, b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  const dist = (x, y, cx, cy) => Math.hypot(x - cx, y - cy);

  // ---------- 可控随机种子发牌器（Mulberry32，RED-A1） ----------
  let rngState = 20261225;
  function setSeed(s) { rngState = (s >>> 0) || 1; }
  function rng() {
    let t = (rngState += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ---------- 实体工厂 ----------
  let uid = 1;
  function lineDef(line, tier, lv) {
    if (line === 'output') return D.LINES.output['t' + tier] || null;
    if (line === 'control') return D.LINES.control['t' + tier] || null;
    if (line === 'device') return (lv && lv.deviceLine && D.DEVICE_LINES[lv.deviceLine]) ? (D.DEVICE_LINES[lv.deviceLine]['t' + tier] || null) : null;
    return null;
  }
  function makeTool(line, tier, lv, instantReady = false) {
    const def = lineDef(line, tier, lv || S.level);
    if (!def) return null;
    const isVisionQuota = def.kind === 'vision' && !def.permanent;
    const permanent = !!def.permanent;
    return {
      id: uid++, cat: 'tool', line, tier, kind: def.visualId, def,
      family: line === 'device' ? 'device' : line,
      name: def.name,
      span: def.span || (tier >= 3 ? 2 : 1),
      permanent,
      dormant: false,
      jammed: false,
      uses: permanent ? Infinity : (def.uses || 0),
      maxUses: permanent ? Infinity : (def.uses || 0),
      persistent: isVisionQuota,
      quota: isVisionQuota ? (def.quota || 28) : 0,
      maxQuota: isVisionQuota ? (def.quota || 28) : 0,
      cd: instantReady ? 0 : 0.15,
      plugin: null, plugTier: 0,
      sp: 0,
      spMax: D.RULES.overchargeSpNeed,
      star: 0,
      overchargeT: 0,
      hasteT: 0, noDrainT: 0, surgeFanT: 0,
      deployAnim: tier >= 3 ? 0.35 : 0,
      recoilT: 0,
      row: -1, col: -1,
    };
  }
  function makeAux(key) {
    const a = D.AUX[key];
    if (!a) return null;
    return {
      id: uid++, cat: 'aux', key, name: a.name, plug: a.plug || null,
      family: 'aux', kind: a.visualId, def: a,
      permanent: !!a.permanent, span: 1, timer: D.RULES.chargerAutoSpPeriod,
      row: -1, col: -1,
    };
  }
  function makeTactical(key) {
    const t = D.TACTICAL[key];
    if (!t) return null;
    return {
      id: uid++, cat: 'tactical', key, name: t.name,
      family: 'tactical', kind: t.visualId, def: t, span: 1,
      row: -1, col: -1,
    };
  }
  function makeFromSpec(spec, lv) {
    if (!spec) return null;
    if (spec.cat === 'tool') return makeTool(spec.line, spec.tier || 1, lv);
    if (spec.cat === 'aux') return makeAux(spec.key);
    if (spec.cat === 'tactical') return makeTactical(spec.key);
    return null;
  }

  // ---------- 核心运行态 S ----------
  const S = {
    screen: 'select', time: 0, clock: 0, speedMul: 1,
    levelIdx: 0, level: null,
    coins: 0, coinPop: 0, life: 100, lifeMax: 100, lineShield: 0,
    kills: 0, combo: 0, comboT: 0, maxCombo: 0,
    lastKill: null, lastBreach: null, finish: null,
    grid: new Array(ROWS * COLS).fill(null),
    supply: new Array(SUPPLY_MAX).fill(null),
    energy: new Array(ENERGY_MAX).fill(null),
    stash: new Array(STASH_MAX).fill(null),
    breakers: ['armed', 'armed', 'armed', 'armed', 'armed'],
    laneTraps: {}, sprayCols: {},
    prodTimer: 0, prodFx: 0, energyTimer: 0, pityMissDevice: 0,
    recycleShake: 0, mergeHintPulse: 0,
    mosquitos: [], bullets: [], effects: [], floats: [], flyCoins: [], flyProps: [], webShots: [],
    spawnPlan: [], spawnIdx: 0, wave: 0, totalWaves: 3, chapterTab: 0,
    prep: 0, paused: false, guideModal: null, skipGuides: false,
    lit: { cols: [], t: 0 }, vision: { cols: [] },
    rain: { on: false, t: 0, next: 9999 },
    wet: {}, blocks: {}, obstacles: {}, metaLocked: {},
    seenSpecies: {}, newSpeciesInRun: [], introCard: null,
    drag: null, hover: null, lastTap: null,
    result: null, ad: null, adUse: { revive: 0 },
    toast: null, shake: 0, combatShake: 0, hint: '',
    done: [], stars: {},
  };

  try {
    S.done = JSON.parse(localStorage.getItem('sy_v6_done') || '[]');
    S.stars = JSON.parse(localStorage.getItem('sy_v6_stars') || '{}');
  } catch (e) { S.done = []; S.stars = {}; }

  // ---------- 合成与交互判定规则（合并升级不受关卡限制，任何关卡皆可一路二合到顶阶与 5 阶合体） ----------
  function maxTierAllowed(line) {
    if (line === 'output' || line === 'control') return 4;
    return 3;
  }
  function canToolsMerge(a, b) {
    if (!a || !b || a === b || a.cat !== 'tool' || b.cat !== 'tool') return false;
    if (a.line === b.line && a.tier === b.tier) {
      const next = lineDef(a.line, a.tier + 1, S.level);
      return !!next;
    }
    if (a.tier === 4 && b.tier === 4 &&
      ((a.line === 'output' && b.line === 'control') || (a.line === 'control' && b.line === 'output'))) {
      return !!D.LINES.output.t5;
    }
    return false;
  }
  function isEnergy(it) { return !!(it && it.cat === 'aux' && it.def && it.def.subType === 'energy'); }
  function isPlugin(it) { return !!(it && it.cat === 'aux' && it.def && it.def.subType === 'plugin'); }
  function canAuxMerge(a, b) {
    if (!a || !b || a === b || a.cat !== 'aux' || b.cat !== 'aux') return false;
    if (a.key !== b.key) return false; // 同类同阶才可二合，不同阶绝不能合!
    const def = D.AUX[a.key];
    return !!(def && def.next);
  }
  function canFeedTower(item, target) {
    // 严格统一：仅 1/2/3 阶能源电池可叠加到常驻塔充能超载，同类不同阶武器严禁互相吞噬!
    return !!(isEnergy(item) && target && target.cat === 'tool' && target.permanent);
  }
  function canBatteryWake(item, target) {
    // 严格统一：1/2/3 阶任意能源电池皆可叠加到低阶武器唤醒并加速!
    return !!(isEnergy(item) && target && target.cat === 'tool' && !target.permanent);
  }
  function canInstallPlugin(item, target) {
    // 严格统一：1/2 阶聚焦环/扩散罩皆可叠加到任意武器上组合变换弹道!
    if (!isPlugin(item) || !target || target.cat !== 'tool') return false;
    if (item.plug === 'spread' && target.def.range === 'all') return false;
    if (target.plugin && target.plugin === item.plug && (target.plugTier || 1) >= (item.def.tier || 1)) return false;
    if (target.plugin && target.plugin !== item.plug) return false;
    return true;
  }

  // ---------- 盘面扫描与零死锁保底发牌（REQ-A1 ~ REQ-A3） ----------
  function allBoardTools() {
    const out = [];
    for (let i = 0; i < ROWS * COLS; i++) {
      const g = S.grid[i];
      if (g && !g.ref) out.push(g);
    }
    return out;
  }
  function allHeldItems() {
    const list = allBoardTools();
    for (const it of S.supply) if (it) list.push(it);
    for (const it of S.energy) if (it) list.push(it);
    for (const it of S.stash) if (it) list.push(it);
    return list;
  }
  function colHasCharger() { return false; } // 已废除充电桩，能源全阶统一为可二合可装武器的高能电池!
  function activeVisionQuotaSec() {
    let sec = 0;
    for (const it of allBoardTools()) {
      if (it.cat !== 'tool' || it.def.kind !== 'vision' || it.jammed || it.dormant) continue;
      if (it.permanent || colHasCharger(it.col)) return 999;
      sec += Math.max(0, it.quota || 0);
    }
    return sec;
  }
  function freePlayableSpaces() {
    let n = 0;
    for (let i = 0; i < ROWS * COLS; i++) {
      if (!S.grid[i] && !S.obstacles[i] && !S.metaLocked[i] && !S.wet[i] && !S.blocks[i]) n++;
    }
    for (let i = 0; i < SUPPLY_MAX; i++) if (!S.supply[i]) n++;
    for (let i = 0; i < STASH_MAX; i++) if (!S.stash[i]) n++;
    return n;
  }
  function hasAnyActionableMove() {
    const all = allHeldItems();
    for (const it of all) if (it.cat === 'tactical') return true;
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        if (canToolsMerge(all[i], all[j]) || canAuxMerge(all[i], all[j])) return true;
      }
      for (let j = 0; j < all.length; j++) {
        if (i !== j && (canFeedTower(all[i], all[j]) || (canBatteryWake(all[i], all[j]) && all[j].dormant))) return true;
      }
    }
    return false;
  }

  function weightedKey(map) {
    let sum = 0;
    for (const k in map) sum += map[k];
    if (sum <= 0) return Object.keys(map)[0];
    let r = rng() * sum;
    for (const k in map) { r -= map[k]; if (r <= 0) return k; }
    return Object.keys(map)[0];
  }

  function rollSmartItem(lv) {
    // 保底 1：刚需夜视/装置防断档（连续 4 次未出装置且场上夜视剩余 <8s，REQ-A2 / EVAL-03）
    if (lv.deviceLine && S.pityMissDevice >= D.RULES.pityMaxMissDevice) {
      const lowVision = lv.deviceLine === 'night' && activeVisionQuotaSec() < D.RULES.visionLowThresholdSec;
      const hasDeviceOnField = allHeldItems().some(it => it.cat === 'tool' && it.line === 'device' && !it.dormant);
      if (lowVision || !hasDeviceOnField) {
        S.pityMissDevice = 0;
        return makeTool('device', 1, lv);
      }
    }
    // 保底 2：满盘防死锁强制喂对子（剩余空格 <=2 且无任何可合/可喂动作，REQ-A3）
    if (freePlayableSpaces() <= D.RULES.deadlockPairFeedSpace && !hasAnyActionableMove()) {
      const cands = allHeldItems().filter(it =>
        (it.cat === 'tool' && it.tier < maxTierAllowed(it.line, lv) && lineDef(it.line, it.tier + 1, lv)) || (it.cat === 'aux' && it.key === 'battery')
      );
      if (cands.length) {
        const pick = cands[Math.floor(rng() * cands.length)];
        const twin = pick.cat === 'tool' ? makeTool(pick.line, pick.tier, lv) : makeAux('battery');
        if (twin) {
          if (twin.cat === 'tool' && twin.line === 'device') S.pityMissDevice = 0;
          else if (lv.deviceLine) S.pityMissDevice++;
          return twin;
        }
      }
    }

    const tList = lv.tacticalList || (lv.tactical ? ['sticky_pad', 'floral_shield', 'spray_can'] : []);
    const w = Object.assign({ output: 56, control: 34, aux: 0, device: 0, tactical: 0 }, lv.weights);
    if (!lv.deviceLine) w.device = 0;
    if (!tList.length) w.tactical = 0;
    // 产料台与能源舱分离：武器产料台只出武器、组合配件(聚焦/扩散)和战地道具，电池归独立能源舱!
    w.aux = lv.plugins ? Math.max(10, Math.round((w.aux || 14) * 0.6)) : 0;
    const fam = weightedKey(w);
    const critTier = rng() < D.RULES.critT2Prob ? 2 : 1;

    let out = null;
    if (fam === 'output' || fam === 'control') {
      out = makeTool(fam, Math.min(critTier, maxTierAllowed(fam, lv)), lv) || makeTool(fam, 1, lv);
      out.critSpawn = out.tier === 2;
    } else if (fam === 'device') {
      out = makeTool('device', critTier, lv) || makeTool('device', 1, lv);
      out.critSpawn = critTier === 2;
    } else if (fam === 'tactical') {
      const tk = tList[Math.floor(rng() * tList.length)];
      out = makeTactical(tk);
    } else if (lv.plugins) {
      out = makeAux(rng() < 0.5 ? 'plug_focus' : 'plug_spread');
    }

    if (lv.deviceLine) {
      if (out && out.cat === 'tool' && out.line === 'device') S.pityMissDevice = 0;
      else S.pityMissDevice++;
    }
    return out || makeTool('output', 1, lv);
  }

  // ---------- 槽位与网格放置 ----------
  function cellItem(r, c) { const it = S.grid[r * COLS + c]; return it && it.ref ? it.ref : it; }
  function freeCells(it) {
    for (let i = 0; i < ROWS * COLS; i++) {
      const g = S.grid[i];
      if (g === it || (g && g.ref === it)) S.grid[i] = null;
    }
  }
  function removeFromAllContainers(it) {
    freeCells(it);
    for (let i = 0; i < SUPPLY_MAX; i++) if (S.supply[i] === it) S.supply[i] = null;
    for (let i = 0; i < ENERGY_MAX; i++) if (S.energy[i] === it) S.energy[i] = null;
    for (let i = 0; i < STASH_MAX; i++) if (S.stash[i] === it) S.stash[i] = null;
  }
  function cellBlocked(i) { return !!S.obstacles[i] || !!S.metaLocked[i] || !!S.wet[i] || !!S.blocks[i]; }
  function cellHardBlocked(i) { return !!S.obstacles[i] || !!S.metaLocked[i]; }

  function placeOnGrid(it, r, c) {
    const span = it.span || 1;
    if (span > 1) {
      r = Math.max(0, Math.min(r, ROWS - 2));
      const i0 = r * COLS + c, i1 = (r + 1) * COLS + c;
      if (S.grid[i0] || S.grid[i1] || cellBlocked(i0) || cellBlocked(i1)) return false;
      it.row = r; it.col = c;
      S.grid[i0] = it;
      S.grid[i1] = { ref: it };
    } else {
      const i0 = r * COLS + c;
      if (S.grid[i0] || cellBlocked(i0)) return false;
      it.row = r; it.col = c;
      S.grid[i0] = it;
    }
    return true;
  }

  function supplyHasRoom() { return S.supply.some(x => !x); }
  function energyHasRoom() { return S.energy.some(x => !x); }
  function stashHasRoom() { return S.stash.some(x => !x); }
  function placeInSupply(it) {
    const idx = S.supply.findIndex(x => !x);
    if (idx >= 0) S.supply[idx] = it;
    return idx;
  }
  function placeInEnergy(it) {
    const idx = S.energy.findIndex(x => !x);
    if (idx >= 0) S.energy[idx] = it;
    return idx;
  }
  function placeInStash(it) {
    const idx = S.stash.findIndex(x => !x);
    if (idx >= 0) S.stash[idx] = it;
    return idx;
  }

  function addFloat(x, y, text, color) { S.floats.push({ x, y, text, color, t: 0, dur: 0.9 }); }
  function addFx(kind, x, y, opt = {}) { S.effects.push(Object.assign({ kind, x, y, t: 0, dur: 0.38 }, opt)); }
  function toast(text) { S.toast = { text, t: 0 }; }

  function spawnFlyCoins(x, y, amount) {
    const count = Math.min(6, Math.max(1, amount));
    for (let i = 0; i < count; i++) {
      const share = i === count - 1 ? (amount - Math.floor(amount / count) * (count - 1)) : Math.floor(amount / count);
      S.flyCoins.push({
        sx: x + (rng() - 0.5) * 18, sy: y + (rng() - 0.5) * 14,
        cx: x + (rng() - 0.5) * 70, cy: Math.min(y, 180) - 40 - rng() * 40,
        tx: LAYOUT.coinsHud.x + 22, ty: LAYOUT.coinsHud.y + 22,
        t: -i * 0.035, dur: 0.44, val: share,
      });
    }
  }

  function produceOnce(preferStash = false) {
    const item = rollSmartItem(S.level);
    let slot = placeInSupply(item);
    let where = 'supply';
    if (slot < 0 && preferStash) {
      slot = placeInStash(item);
      where = 'stash';
    }
    if (slot >= 0) {
      const r = where === 'supply' ? supplyRect(slot) : stashRect(slot);
      addFx('ring', r.x + r.w / 2, r.y + r.h / 2, { color: item.critSpawn ? '#FFE08A' : '#9FD8FF', dur: 0.45, r: 30 });
      if (item.critSpawn) {
        addFloat(r.x + r.w / 2, r.y - 8, '暴击T2!', '#FFE08A');
        if (A()) A().playMerge(2);
      }
      return { where, slot, item };
    }
    return null;
  }

  // 金币加急与满栏引导（REQ-A4 / EVAL-04：绝不静默吞钱，自动进暂存或高亮抖动回收槽）
  function rushProduce() {
    if (S.drag || S.result) return false;
    if (S.coins < D.RUSH_COST) { toast('金币不足（需 4 金）'); return false; }
    if (!supplyHasRoom() && !stashHasRoom()) {
      S.recycleShake = 0.9;
      S.mergeHintPulse = 1.4;
      toast('补给与暂存已满 · 请先合并或拖至右下回收');
      if (A()) A().playClick();
      return false;
    }
    S.coins -= D.RUSH_COST;
    const res = produceOnce(true);
    S.prodFx = 0.5;
    if (res && res.where === 'stash') addFloat(stashRect(res.slot).x + 24, stashRect(res.slot).y - 8, '入暂存', '#9FD8FF');
    if (A()) A().playClick();
    return true;
  }

  function refundOf(it) {
    if (!it) return 0;
    if (it.cat === 'tool') return D.REFUND[it.tier] || 1;
    if (it.cat === 'aux' && it.key === 'charger') return 2;
    return 1;
  }

  function recycleItem(it, fxX, fxY) {
    const val = refundOf(it);
    removeFromAllContainers(it);
    S.coins += val;
    S.coinPop = 0.25;
    const rc = LAYOUT.recycle;
    spawnFlyCoins(fxX || (rc.x + rc.w / 2), fxY || (rc.y + rc.h / 2), 0);
    addFx('ring', rc.x + rc.w / 2, rc.y + rc.h / 2, { color: '#FFC857', dur: 0.4, r: 32 });
    addFloat(rc.x + rc.w / 2, rc.y - 10, '回收 +' + val + '金', '#FFE08A');
    if (A()) A().playCombo(2);
    return val;
  }

  // ---------- 二合插件无损继承与挤位（RED-B2 / REQ-B3 / REQ-B4 / EVAL-06 / EVAL-07） ----------
  function applyPluginEffect(tool, plug, plugTier = 1) {
    tool.plugin = plug;
    tool.plugTier = Math.max(1, plugTier || 1);
  }

  function resolveMergedPlugins(merged, target, item) {
    const plugs = [target.plugin, item.plugin].filter(Boolean);
    if (!plugs.length) return;
    let kept = false;
    for (const p of plugs) {
      const compat = !(p === 'spread' && merged.def.range === 'all');
      if (!kept && compat) {
        applyPluginEffect(merged, p);
        kept = true;
      } else {
        const auxItem = makeAux('plug_' + p);
        let placed = placeInSupply(auxItem);
        if (placed < 0) placed = placeInStash(auxItem);
        const ct = cellCenterOf(merged);
        if (placed >= 0) {
          addFloat(ct.x, ct.y - 30, '插件退回栏位', '#9FD8FF');
        } else {
          const bonus = D.RULES.pluginOverflowCoins;
          S.coins += bonus;
          spawnFlyCoins(ct.x, ct.y, 0);
          addFloat(ct.x, ct.y - 30, '满栏折算 +' + bonus + '金', '#FFE08A');
        }
      }
    }
  }

  // 将阻挡格上的非障碍棋子自动挤往同列或邻列最近空位（pushAside）
  function relocateBlocker(blocker, preferCol, preferRow, reservedIdxs) {
    const bSpan = blocker.span || 1;
    const origR = blocker.row, origC = blocker.col;
    freeCells(blocker);
    const cands = [];
    for (let row = 0; row <= ROWS - bSpan; row++) {
      for (let col = 0; col < COLS; col++) {
        const idxs = bSpan > 1 ? [row * COLS + col, (row + 1) * COLS + col] : [row * COLS + col];
        if (idxs.some(i => reservedIdxs.has(i) || S.grid[i] || cellBlocked(i))) continue;
        const score = (col === preferCol ? 0 : 20 + Math.abs(col - preferCol) * 10) + Math.abs(row - preferRow);
        cands.push({ row, col, score });
      }
    }
    cands.sort((a, b) => a.score - b.score);
    if (cands.length && placeOnGrid(blocker, cands[0].row, cands[0].col)) return true;
    placeOnGrid(blocker, origR, origC);
    return false;
  }

  // 二合蓝色电脉冲：震碎同列及左右邻列全部蛛网(jammed)/积水/粘块，并对障碍与害虫造成 4*新阶数 伤害（REQ-B3）
  function cleanupAt(c, newTier) {
    const dmg = D.RULES.mergeShockDmgPerTier * newTier;
    for (const k in S.obstacles) {
      const i = +k, oc = i % COLS;
      if (Math.abs(oc - c) <= 1) {
        S.obstacles[k] -= dmg;
        if (S.obstacles[k] <= 0) {
          const p = cellCenterIdx(i);
          addFx('burst', p.x, p.y, { color: '#FFB37A', dur: 0.35, r: 28 });
          delete S.obstacles[k];
        }
      }
    }
    for (const k in S.blocks) { if (Math.abs((+k) % COLS - c) <= 1) delete S.blocks[k]; }
    for (const k in S.wet) { if (Math.abs((+k) % COLS - c) <= 1) delete S.wet[k]; }
    for (const t of allBoardTools()) {
      if (t.jammed && Math.abs(t.col - c) <= 1) {
        t.jammed = false;
        const p = cellCenterOf(t);
        addFx('burst', p.x, p.y, { color: '#7CF2FF', dur: 0.4, r: 32 });
        addFloat(p.x, p.y - 16, '震碎蛛网!', '#7CF2FF');
      }
    }
    if (window.SY.combat && window.SY.combat.shockLanes) {
      window.SY.combat.shockLanes([c - 1, c, c + 1].filter(v => v >= 0 && v < COLS), dmg);
    }
  }

  function tryMergeOnBoard(item, r, c) {
    const target = cellItem(r, c);
    if (!canToolsMerge(item, target)) return false;
    const isHybrid = item.line !== target.line;
    const nextLine = isHybrid ? 'output' : item.line;
    const nextTier = isHybrid ? 5 : item.tier + 1;
    const merged = makeTool(nextLine, nextTier, S.level, true); // instantReady: cd = 0 瞬发首击!
    if (!merged) return false;
    merged.star = Math.max(target.star || 0, item.star || 0);

    const span = merged.span || 1;
    const origTarget = { r: target.row, c: target.col };
    const origItemGrid = item.row >= 0 ? { r: item.row, c: item.col } : null;

    // 先释放两件底材所占格子（使同列原底材格立刻空出供 pushAside 腾挪!）
    freeCells(target);
    freeCells(item);

    let placedRow = -1;
    if (span === 1) {
      if (!cellHardBlocked(r * COLS + c)) {
        delete S.wet[r * COLS + c]; delete S.blocks[r * COLS + c];
        if (placeOnGrid(merged, r, c)) placedRow = r;
      }
    } else {
      const base = Math.min(ROWS - 2, origTarget.c === c ? origTarget.r : r);
      const candRows = [];
      [base, r, base - 1, r - 1, 0, 1, 2].forEach(v => {
        if (v >= 0 && v <= ROWS - 2 && !candRows.includes(v)) candRows.push(v);
      });
      // 第一轮：优先找无需挤位的双格空位
      for (const ar of candRows) {
        const i0 = ar * COLS + c, i1 = (ar + 1) * COLS + c;
        if (cellHardBlocked(i0) || cellHardBlocked(i1)) continue;
        if (!S.grid[i0] && !S.grid[i1]) {
          delete S.wet[i0]; delete S.wet[i1]; delete S.blocks[i0]; delete S.blocks[i1];
          if (placeOnGrid(merged, ar, c)) { placedRow = ar; break; }
        }
      }
      // 第二轮：自动调用 relocateBlocker (pushAside) 挤开相邻阻挡棋子（EVAL-07）
      if (placedRow < 0) {
        for (const ar of candRows) {
          const i0 = ar * COLS + c, i1 = (ar + 1) * COLS + c;
          if (cellHardBlocked(i0) || cellHardBlocked(i1)) continue;
          const reserved = new Set([i0, i1]);
          const blockers = [];
          [cellItem(ar, c), cellItem(ar + 1, c)].forEach(b => { if (b && !blockers.includes(b)) blockers.push(b); });
          const snaps = blockers.map(b => ({ b, r: b.row, c: b.col }));
          let allMoved = true;
          for (const b of blockers) {
            if (!relocateBlocker(b, c, ar, reserved)) { allMoved = false; break; }
          }
          if (allMoved) {
            delete S.wet[i0]; delete S.wet[i1]; delete S.blocks[i0]; delete S.blocks[i1];
            if (placeOnGrid(merged, ar, c)) { placedRow = ar; break; }
          }
          // 回滚挤位尝试
          snaps.forEach(s => freeCells(s.b));
          snaps.forEach(s => placeOnGrid(s.b, s.r, s.c));
        }
      }
    }

    if (placedRow < 0) {
      // 全盘 0 空格无法腾挪：100% 原子回滚原位，零资产损失（RED-B2）
      placeOnGrid(target, origTarget.r, origTarget.c);
      if (origItemGrid) placeOnGrid(item, origItemGrid.r, origItemGrid.c);
      toast('全盘无空位可腾挪');
      return false;
    }

    removeFromAllContainers(item); // 确保从 supply/stash 移除
    resolveMergedPlugins(merged, target, item);
    cleanupAt(c, merged.tier);

    const ct = cellCenterOf(merged);
    addFx('shock', ct.x, ct.y, { color: merged.permanent ? '#7CF2FF' : '#FFE08A', dur: 0.55, r: 96 });
    S.combatShake = Math.max(S.combatShake, merged.permanent ? 5 : 3);
    addFloat(ct.x, ct.y - 18, merged.permanent ? ('⚡' + merged.name + '·永驻!') : ('升级 ' + merged.name), merged.permanent ? '#7CF2FF' : '#FFE08A');
    if (A()) A().playMerge(merged.tier);
    return true;
  }

  function pushAsideForPlace(target, r, c, incoming) {
    const inSpan = incoming.span || 1;
    const ar = inSpan > 1 ? Math.min(r, ROWS - 2) : r;
    const reserved = new Set(inSpan > 1 ? [ar * COLS + c, (ar + 1) * COLS + c] : [ar * COLS + c]);
    for (const idx of reserved) if (cellBlocked(idx)) return false;
    const blockers = [];
    for (const idx of reserved) {
      const b = cellItem(Math.floor(idx / COLS), idx % COLS);
      if (b && b !== incoming && !blockers.includes(b)) blockers.push(b);
    }
    const snaps = blockers.map(b => ({ b, r: b.row, c: b.col }));
    for (const b of blockers) {
      if (!relocateBlocker(b, c, ar, reserved)) {
        snaps.forEach(s => freeCells(s.b));
        snaps.forEach(s => placeOnGrid(s.b, s.r, s.c));
        return false;
      }
    }
    return placeOnGrid(incoming, ar, c);
  }

  // ---------- 战术耗材即放即消（REQ-C3） ----------
  function castTactical(item, col) {
    const c = Math.max(0, Math.min(COLS - 1, col));
    if (item.key === 'spray_can') {
      S.sprayCols[c] = { t: item.def.dur, dot: item.def.dotDmg };
      delete S.blocks[c];
      for (let r = 0; r < ROWS; r++) {
        delete S.blocks[r * COLS + c];
        delete S.wet[r * COLS + c];
        const t = cellItem(r, c);
        if (t && t.jammed) t.jammed = false;
      }
      if (window.SY.combat && window.SY.combat.sprayLane) window.SY.combat.sprayLane(c, item.def.burstDmg);
      addFloat(laneX(c), bloodY - 90, '🔥 烈焰清道!', '#FF8B7A');
      if (A()) A().playOvercharge();
      return true;
    }
    if (item.key === 'sticky_pad') {
      S.laneTraps[c] = { left: item.def.trapCount, rootSec: item.def.rootSec };
      addFx('ring', laneX(c), bloodY - 36, { color: '#FFD447', dur: 0.45, r: 34 });
      addFloat(laneX(c), bloodY - 56, '粘蚊板×5 已铺设', '#FFD447');
      if (A()) A().playClick();
      return true;
    }
    if (item.key === 'floral_shield') {
      S.life = Math.min(S.lifeMax, S.life + item.def.healLife);
      S.lineShield += item.def.blockHits;
      addFx('ring', W / 2, bloodY, { color: '#58D68D', dur: 0.5, r: 120 });
      addFloat(W / 2, bloodY - 26, '+' + item.def.healLife + '生命 · 清凉护盾×' + S.lineShield, '#7CF29C');
      if (A()) A().playMerge(2);
      return true;
    }
    return false;
  }

  function tryDropOnCell(item, r, c) {
    const idx = r * COLS + c;
    if (S.metaLocked[idx]) { toast('边缘增益格待次日解锁'); return false; }
    if (S.obstacles[idx]) { toast('杂物占格 · 用二合脉冲或清障锤破除'); return false; }
    if (item.cat === 'tactical') return castTactical(item, c);

    const target = cellItem(r, c);

    // 1. 辅助/能源/配件同阶二合（电池 1->2->3 阶；聚焦/扩散 1->2 阶）
    if (target && canAuxMerge(item, target)) {
      const merged = makeAux(D.AUX[item.key].next);
      freeCells(target); removeFromAllContainers(item);
      placeOnGrid(merged, r, c);
      const p = cellCenterOf(merged);
      addFx('shock', p.x, p.y, { color: '#FFC857', dur: 0.5, r: 64 });
      addFloat(p.x, p.y - 18, '升级 ' + merged.name + '!', '#FFE08A');
      if (A()) A().playMerge(merged.def.tier || 2);
      return true;
    }
    // 2. 全阶能源电池(1/2/3阶)统一叠加给 T3~T5 常驻塔充能超载!
    if (target && canFeedTower(item, target)) {
      const def = item.def;
      removeFromAllContainers(item);
      if (window.SY.combat && window.SY.combat.feedTower) {
        window.SY.combat.feedTower(target, def.spGain || 6, def.bonusStars || 0);
      }
      return true;
    }
    // 3. 全阶能源电池(1/2/3阶)统一叠加给 T1~T2 低阶武器唤醒并狂暴加速!
    if (target && canBatteryWake(item, target)) {
      const def = item.def;
      removeFromAllContainers(item);
      target.dormant = false; target.jammed = false;
      if (target.persistent) target.quota = target.maxQuota;
      else target.uses = target.maxUses;
      target.hasteT = Math.max(target.hasteT || 0, def.hasteSec || 3.5);
      if (def.noDrainSec) target.noDrainT = Math.max(target.noDrainT || 0, def.noDrainSec);
      if (def.surgeFan) target.surgeFanT = Math.max(target.surgeFanT || 0, def.hasteSec || 8.0);
      target.cd = 0;
      const p = cellCenterOf(target);
      addFx('shock', p.x, p.y, { color: '#FFE08A', dur: 0.45, r: 58 });
      const label = def.tier >= 3 ? '核能狂暴·扇形连发8s!' : def.tier === 2 ? '双芯快充·6s免耗电×2速!' : '满电唤醒·3.5s×2速!';
      addFloat(p.x, p.y - 18, label, '#FFE08A');
      if (A()) A().playMerge(def.tier || 2);
      return true;
    }
    // 4. 组合升级配件(聚焦环/扩散罩 1~2阶)直接叠加到任意武器变换弹道玩法!
    if (target && target.cat === 'tool' && isPlugin(item)) {
      if (!canInstallPlugin(item, target)) {
        toast(item.plug === 'spread' && target.def.range === 'all' ? '已覆盖全五列，无需扩散罩' : '该武器已装有同阶或更高阶配件');
        return false;
      }
      removeFromAllContainers(item);
      applyPluginEffect(target, item.plug, item.def.tier || 1);
      const p = cellCenterOf(target);
      addFx('ring', p.x, p.y, { color: '#FFB37A', dur: 0.4, r: 34 });
      addFloat(p.x, p.y - 18, '组合升级：' + item.name, '#FFB37A');
      if (A()) A().playMerge(2);
      return true;
    }
    // 5. 同类同阶武器二合（同类不同阶严禁合并！）
    if (target && canToolsMerge(item, target)) {
      return tryMergeOnBoard(item, r, c);
    }
    if (target && target !== item && item.cat === 'tool' && target.cat === 'tool' && item.line === target.line) {
      if (item.tier !== target.tier) {
        toast('同类不同阶不能合并 · 请寻找同阶二合!');
        return false;
      }
    }

    if (S.wet[idx] || S.blocks[idx]) { toast('此格受积水/黏液阻挡 · 邻格合并可震清'); return false; }

    if (item.cat === 'tool') {
      if (target) {
        if (pushAsideForPlace(target, r, c, item)) return true;
        toast('空间不足'); return false;
      }
      return placeOnGrid(item, r, c);
    }
    if (item.cat === 'aux') {
      toast(isEnergy(item) ? '能源电池请拖到武器上充能，或在能源舱二合升阶' : '配件请直接拖到武器上组合升级');
      return false;
    }
    return false;
  }

  // 统一双击三段规则：① 能二合直接二合(含产料台与工作台 1->2/2->3/3->4/电池/配件) -> ② 能叠加直接弹上去叠加 -> ③ 弹入工作台空位，无空位提示不弹!
  function createMergedOf(a, b) {
    if (canToolsMerge(a, b)) {
      const isHybrid = a.line !== b.line;
      return makeTool(isHybrid ? 'output' : a.line, isHybrid ? 5 : a.tier + 1, S.level, true);
    }
    if (canAuxMerge(a, b)) return makeAux(D.AUX[a.key].next);
    return null;
  }

  function findOpenBoardCellFor(it) {
    const span = it.span || 1;
    const act = (S.level && S.level.activeCols) || [0, 1, 2, 3, 4];
    const colOrder = [...act, ...[0, 1, 2, 3, 4].filter(c => !act.includes(c))];
    for (const c of colOrder) {
      for (let r = 0; r <= ROWS - span; r++) {
        const idxs = span > 1 ? [r * COLS + c, (r + 1) * COLS + c] : [r * COLS + c];
        if (idxs.every(i => !S.grid[i] && !cellBlocked(i))) return { r, c };
      }
    }
    return null;
  }

  function quickAutoMerge(item, origin) {
    // ① 优先与工作台同阶目标二合
    const boardTwin = allBoardTools().find(t => t !== item && (canToolsMerge(item, t) || canAuxMerge(item, t)));
    if (boardTwin) {
      if (origin.from === 'supply') S.supply[origin.slot] = null;
      if (origin.from === 'energy') S.energy[origin.slot] = null;
      if (origin.from === 'stash') S.stash[origin.slot] = null;
      if (tryDropOnCell(item, boardTwin.row, boardTwin.col)) return true;
      restoreDraggedOrigin(origin);
    }

    // ①-B 与产料台 / 能源舱 / 暂存格内的同阶目标直接二合（支持 1->2、2->3、3->4、电池 1->2->3、配件 1->2!）
    const trays = [
      { arr: S.supply, name: 'supply', rect: supplyRect },
      { arr: S.energy, name: 'energy', rect: energyRect },
      { arr: S.stash, name: 'stash', rect: stashRect },
    ];
    for (const tr of trays) {
      for (let i = 0; i < tr.arr.length; i++) {
        const other = tr.arr[i];
        if (!other || other === item) continue;
        const merged = createMergedOf(item, other);
        if (!merged) continue;
        if (origin.from === 'grid') {
          tr.arr[i] = null;
          if (tryDropOnCell(other, item.row, item.col)) return true;
          tr.arr[i] = other;
        } else {
          if (origin.from === 'supply') S.supply[origin.slot] = null;
          if (origin.from === 'energy') S.energy[origin.slot] = null;
          if (origin.from === 'stash') S.stash[origin.slot] = null;
          tr.arr[i] = merged;
          const rr = tr.rect(i);
          addFx('ring', rr.x + rr.w / 2, rr.y + rr.h / 2, { color: '#FFE08A', dur: 0.45, r: 30 });
          addFloat(rr.x + rr.w / 2, rr.y - 8, '合出 ' + merged.name, '#FFE08A');
          if (A()) A().playMerge(merged.tier || (merged.def && merged.def.tier) || 2);
          return true;
        }
      }
    }

    // ② 不能二合，但能叠加到场上道具上升级/充能，或属于战地一次性道具 -> 直接自动弹上去叠加生效!
    if (isEnergy(item)) {
      const tools = allBoardTools().filter(t => t.cat === 'tool');
      // 优先常驻塔(未超载优先) -> 空电休眠低阶 -> 最高阶在场武器
      tools.sort((a, b) => {
        const sa = (a.permanent ? 100 : (a.dormant ? 60 : 10)) + a.tier * 5 - (a.overchargeT > 0 ? 50 : 0);
        const sb = (b.permanent ? 100 : (b.dormant ? 60 : 10)) + b.tier * 5 - (b.overchargeT > 0 ? 50 : 0);
        return sb - sa;
      });
      if (tools.length) {
        if (origin.from === 'energy') S.energy[origin.slot] = null;
        if (origin.from === 'supply') S.supply[origin.slot] = null;
        if (origin.from === 'stash') S.stash[origin.slot] = null;
        if (tryDropOnCell(item, tools[0].row, tools[0].col)) return true;
        restoreDraggedOrigin(origin);
      } else {
        toast('工作台上暂无武器可充能');
      }
      return false;
    }

    if (isPlugin(item)) {
      const cands = allBoardTools().filter(t => canInstallPlugin(item, t)).sort((a, b) => b.tier - a.tier);
      if (cands.length) {
        if (origin.from === 'supply') S.supply[origin.slot] = null;
        if (origin.from === 'stash') S.stash[origin.slot] = null;
        if (tryDropOnCell(item, cands[0].row, cands[0].col)) return true;
        restoreDraggedOrigin(origin);
      } else {
        toast('工作台暂无可组合该配件的武器');
      }
      return false;
    }

    if (item.cat === 'tactical') {
      const act = (S.level && S.level.activeCols) || [0, 1, 2, 3, 4];
      let bestCol = act[Math.floor(act.length / 2)];
      let bestCnt = -1;
      for (const c of act) {
        const cnt = S.mosquitos.filter(m => !m.dead && m.occupyCols.includes(c)).length;
        if (cnt > bestCnt) { bestCnt = cnt; bestCol = c; }
      }
      if (origin.from === 'supply') S.supply[origin.slot] = null;
      if (origin.from === 'stash') S.stash[origin.slot] = null;
      if (castTactical(item, bestCol)) return true;
      restoreDraggedOrigin(origin);
      return false;
    }

    // ③ 既不能二合也不能叠加 -> 产料台/暂存槽武器自动弹到工作台空位；无空位不弹并提示「无空位」!
    if (origin.from === 'supply' || origin.from === 'stash') {
      const pos = findOpenBoardCellFor(item);
      if (!pos) {
        toast('工作台无空位 · 请先合并或拖至右下回收');
        return false;
      }
      if (origin.from === 'supply') S.supply[origin.slot] = null;
      if (origin.from === 'stash') S.stash[origin.slot] = null;
      if (placeOnGrid(item, pos.r, pos.c)) {
        const ct = cellCenterOf(item);
        addFx('ring', ct.x, ct.y, { color: '#7CF29C', dur: 0.35, r: 28 });
        if (A()) A().playClick();
        return true;
      }
      restoreDraggedOrigin(origin);
    }
    return false;
  }

  // ---------- 关卡初始化 ----------
  function setEdgeLocks(enabled) {
    S.metaLocked = enabled ? { 0: 'D2', 4: 'D2', 15: 'D3', 19: 'D7' } : {};
  }

  function startLevel(idx, keepSeed = false) {
    const lv = D.LEVELS[Math.max(0, Math.min(D.LEVELS.length - 1, idx))];
    if (!keepSeed) setSeed(20261226 + idx * 7919 + ((Date.now() & 0xffff)));
    S.levelIdx = lv.id; S.level = lv; S.chapterTab = Math.floor(lv.id / 5);
    const lifeVal = lv.life || D.LIFE_MAX;
    S.coins = D.START_COINS; S.coinPop = 0;
    S.life = lifeVal; S.lifeMax = lifeVal; S.lineShield = 0;
    S.kills = 0; S.combo = 0; S.comboT = 0; S.maxCombo = 0;
    S.lastKill = null; S.lastBreach = null; S.finish = null;
    S.grid = new Array(ROWS * COLS).fill(null);
    S.supply = new Array(SUPPLY_MAX).fill(null);
    S.energy = new Array(ENERGY_MAX).fill(null);
    S.stash = new Array(STASH_MAX).fill(null);
    const actCols = lv.activeCols || [0, 1, 2, 3, 4];
    S.breakers = [0, 1, 2, 3, 4].map(c => actCols.includes(c) ? 'armed' : 'closed');
    S.laneTraps = {}; S.sprayCols = {};
    S.mosquitos = []; S.bullets = []; S.effects = []; S.floats = []; S.flyCoins = []; S.flyProps = []; S.webShots = [];
    S.prodTimer = D.PRODUCE_INTERVAL; S.prodFx = 0; S.energyTimer = D.ENERGY_INTERVAL || 6.2; S.pityMissDevice = 0;
    S.recycleShake = 0; S.mergeHintPulse = 0;
    S.wet = {}; S.blocks = {}; S.obstacles = {}; S.metaLocked = {};
    S.newSpeciesInRun = []; S.introCard = null;
    S.guideModal = (!S.skipGuides && D.LEVEL_GUIDES && D.LEVEL_GUIDES[lv.id]) ? D.LEVEL_GUIDES[lv.id] : null;

    if (lv.presetGrid) {
      lv.presetGrid.forEach(p => {
        const t = makeTool(p.line, p.tier, lv, true);
        if (t) placeOnGrid(t, p.row, p.col);
      });
    }
    if (lv.obstacles) {
      const cands = [];
      for (let i = 0; i < ROWS * COLS; i++) if (!S.grid[i]) cands.push(i);
      shuffle(cands);
      cands.slice(0, lv.obstacles).forEach(i => { S.obstacles[i] = lv.obstacleHp || 10; });
    }
    // 开局补给：能源电池归独立能源舱，武器/道具归武器产料台，互不抢位!
    if (lv.openingSupply) {
      lv.openingSupply.forEach(spec => {
        if (!spec) return;
        const it = makeFromSpec(spec, lv);
        if (!it) return;
        if (isEnergy(it)) placeInEnergy(it);
        else if (placeInSupply(it) < 0) placeInStash(it);
      });
    } else {
      for (let i = 0; i < SUPPLY_MAX; i++) S.supply[i] = rollSmartItem(lv);
      if (lv.allowBattery) placeInEnergy(makeAux('battery'));
    }

    // 严格在 activeCols 开放通道内刷怪（第1关仅中道 [2]；第17关支持奇偶道兵种分流）
    S.spawnPlan = [];
    lv.waves.forEach((w, wi) => {
      const iv = w.interval || D.SPAWN_INTERVAL;
      w.seq.forEach((spKey, i) => {
        const spDef = D.SPECIES[spKey] || D.SPECIES.normal;
        let pool = actCols;
        if (lv.colSplitMode === 'odd_heavy_even_fast' && !spDef.isBoss) {
          const isHeavy = spKey === 'heavy_buffalo' || spKey === 'bottle_shield';
          const filtered = actCols.filter(c => isHeavy ? (c % 2 === 0) : (c % 2 === 1));
          if (filtered.length) pool = filtered;
        }
        let col = pool[Math.floor(rng() * pool.length)];
        if (spDef.crossCols && spDef.crossCols > 1) {
          col = Math.min(COLS - spDef.crossCols, Math.max(actCols[0], 1));
        }
        S.spawnPlan.push({ t: w.start + i * iv, sp: spKey, col, wave: wi });
      });
    });
    S.spawnPlan.sort((a, b) => a.t - b.t);
    S.spawnIdx = 0; S.wave = 0; S.totalWaves = lv.waves.length;
    S.prep = lv.prep != null ? lv.prep : 0;
    S.paused = false;
    S.lit = { cols: [], t: 0 }; S.vision = { cols: [] };
    S.rain = { on: false, t: 0, next: lv.rain ? lv.rain.firstAt : 9999 };
    S.drag = null; S.hover = null; S.result = null; S.toast = null;
    S.shake = 0; S.combatShake = 0; S.clock = 0;
    S.ad = null; S.adUse = { revive: 0 };
    S.hint = '第' + (lv.id + 1) + '关 · ' + (lv.sub || '合成升阶提射速扩方向!');
    S.screen = 'play';
  }

  function backToSelect() {
    S.screen = 'select'; S.drag = null; S.result = null; S.paused = false;
    if (A()) A().updateBuzz(0);
  }

  // ---------- 场景与主循环更新 ----------
  function updateScene(dt) {
    if (S.lit.t > 0) { S.lit.t -= dt; if (S.lit.t <= 0) S.lit.cols = []; }
    const lv = S.level;
    if (lv && lv.rain) {
      if (S.rain.on) {
        S.rain.t -= dt;
        if (S.rain.t <= 0) { S.rain.on = false; S.rain.next = lv.rain.period; }
      } else {
        S.rain.next -= dt;
        if (S.rain.next <= 0) {
          S.rain.on = true; S.rain.t = lv.rain.duration;
          const free = [];
          for (let i = 0; i < ROWS * COLS; i++) if (!S.grid[i] && !S.obstacles[i] && !S.metaLocked[i] && !S.wet[i]) free.push(i);
          shuffle(free);
          const room = Math.max(0, (lv.rain.wetCap || 4) - Object.keys(S.wet).length);
          free.slice(0, Math.min(lv.rain.wetCount, room)).forEach(i => { S.wet[i] = 1; });
        }
      }
    }
    for (const k in S.blocks) { S.blocks[k] -= dt; if (S.blocks[k] <= 0) delete S.blocks[k]; }
    for (const c in S.sprayCols) {
      S.sprayCols[c].t -= dt;
      if (S.sprayCols[c].t <= 0) delete S.sprayCols[c];
    }

    // 夜视照亮列（休眠或被蛛网封锁的夜视镜暂停照亮，T3 夜视灯塔永久全亮）
    const cols = [];
    for (const it of allBoardTools()) {
      if (it.cat !== 'tool' || it.def.kind !== 'vision' || it.dormant || it.jammed) continue;
      let rc = it.def.range;
      if (it.plugin === 'spread') rc = 'all';
      else if (it.plugin === 'focus') rc = rc === 'all' ? 'three' : 'col';
      const list = rc === 'col' ? [it.col] : rc === 'three' ? [it.col - 1, it.col, it.col + 1] : [0, 1, 2, 3, 4];
      list.forEach(v => { if (v >= 0 && v < COLS && !cols.includes(v)) cols.push(v); });
    }
    S.vision.cols = cols;
  }

  function updateVisualParticles(rawDt) {
    if (S.toast) { S.toast.t += rawDt; if (S.toast.t > 1.7) S.toast = null; }
    if (S.introCard) { S.introCard.t += rawDt; if (S.introCard.t >= S.introCard.dur) S.introCard = null; }
    S.shake = Math.max(0, S.shake - rawDt * 24);
    S.combatShake = Math.max(0, S.combatShake - rawDt * 22);
    S.prodFx = Math.max(0, S.prodFx - rawDt);
    S.coinPop = Math.max(0, S.coinPop - rawDt);
    S.recycleShake = Math.max(0, S.recycleShake - rawDt);
    S.mergeHintPulse = Math.max(0, S.mergeHintPulse - rawDt);

    for (const e of S.effects) e.t += rawDt;
    S.effects = S.effects.filter(e => e.t < e.dur);
    for (const f of S.floats) { f.t += rawDt; f.y -= rawDt * 26; }
    S.floats = S.floats.filter(f => f.t < f.dur);

    // 贝塞尔曲线飞金币入槽（REQ-D3）
    for (const fc of S.flyCoins) {
      fc.t += rawDt;
      if (fc.t >= fc.dur && !fc.done) {
        fc.done = true;
        if (fc.val > 0) S.coins += fc.val;
        S.coinPop = 0.22;
      }
    }
    S.flyCoins = S.flyCoins.filter(fc => !fc.done);

    // 破盾高抛旋转弹飞外挂道具（350ms，REQ-D2）
    for (const fp of S.flyProps) {
      fp.t += rawDt;
      fp.x += fp.vx * rawDt;
      fp.y += fp.vy * rawDt;
      fp.vy += 680 * rawDt;
      fp.rot += fp.vrot * rawDt;
    }
    S.flyProps = S.flyProps.filter(fp => fp.t < fp.dur);
  }

  function update(rawDt) {
    S.time += rawDt;
    updateVisualParticles(rawDt);
    if (S.screen !== 'play') return;
    if (S.ad) { S.ad.t += rawDt; if (S.ad.t >= S.ad.dur) applyAd(); return; }
    if (S.result) { S.result.t += rawDt; return; }
    if (S.guideModal || S.paused) { if (A()) A().updateBuzz(0); return; }

    const dt = rawDt * (S.speedMul || 1);
    if (S.comboT > 0) {
      S.comboT -= dt;
      if (S.comboT <= 0) S.combo = 0;
    }

    updateScene(dt);
    // 武器/道具产料台独立计时
    if (supplyHasRoom()) {
      S.prodTimer -= dt;
      if (S.prodTimer <= 0) {
        produceOnce(false);
        S.prodTimer = D.PRODUCE_INTERVAL;
        S.prodFx = 0.45;
      }
    } else {
      S.prodTimer = D.PRODUCE_INTERVAL;
    }
    // 独立能源舱自动充能产电池（第4关起开启，绝不抢武器格）
    if (S.level && S.level.allowBattery && energyHasRoom()) {
      S.energyTimer -= dt;
      if (S.energyTimer <= 0) {
        const slot = placeInEnergy(makeAux('battery'));
        S.energyTimer = D.ENERGY_INTERVAL || 6.2;
        if (slot >= 0) {
          const er = energyRect(slot);
          addFx('ring', er.x + er.w / 2, er.y + er.h / 2, { color: '#FF9F4A', dur: 0.4, r: 26 });
        }
      }
    } else {
      S.energyTimer = D.ENERGY_INTERVAL || 6.2;
    }

    if (S.prep > 0) { S.prep = Math.max(0, S.prep - dt); return; }
    if (S.finish) {
      S.finish.t += rawDt;
      if (S.finish.t >= S.finish.dur) endLevel(true);
      return;
    }

    S.clock += dt;
    window.SY.combat.update(dt);

    while (S.spawnIdx < S.spawnPlan.length && S.clock >= S.spawnPlan[S.spawnIdx].t) {
      const p = S.spawnPlan[S.spawnIdx++];
      S.wave = p.wave;
      window.SY.combat.spawn(p.sp, p.wave, p.col);
    }

    if (S.life <= 0) { endLevel(false); return; }
    if (S.spawnIdx >= S.spawnPlan.length && S.mosquitos.length === 0 && S.clock > 0.8) {
      // 确保所有在途飞金币立即入账
      S.flyCoins.forEach(fc => { if (!fc.done && fc.val > 0) S.coins += fc.val; });
      S.flyCoins = [];
      if (A()) A().updateBuzz(0);
      S.finish = { t: 0, dur: 1.0, at: S.lastKill };
    }
  }

  // ---------- 复活与三段爽感结算（节点 E） ----------
  function canAd(kind) { return (S.adUse[kind] || 0) < (AD[kind] || 0); }
  function watchAd(kind) {
    if (!canAd(kind) || S.ad) return;
    S.ad = { kind, t: 0, dur: AD.dur };
    S.drag = null; S.hover = null;
  }
  function applyAd() {
    const kind = S.ad.kind;
    S.ad = null;
    S.adUse[kind] = (S.adUse[kind] || 0) + 1;
    if (kind === 'revive') {
      // 紧急备用电源复活：回满 60% 血 + 震碎全场障碍与蛛网 + 空投 1 座永久 T3 主力电击塔!（REQ-E4）
      S.life = Math.max(1, Math.round(S.lifeMax * 0.6));
      S.mosquitos = []; S.webShots = [];
      S.obstacles = {}; S.blocks = {}; S.wet = {};
      allBoardTools().forEach(t => { t.jammed = false; t.dormant = false; if (!t.permanent && !t.persistent) t.uses = t.maxUses; });
      const drop = makeTool('output', 3, S.level, true);
      if (drop) {
        let placed = false;
        for (let c = 2; c < COLS + 2 && !placed; c++) {
          const col = c % COLS;
          for (let r = 0; r <= ROWS - 2 && !placed; r++) placed = placeOnGrid(drop, r, col);
        }
        if (!placed) placeInSupply(drop) >= 0 || placeInStash(drop);
      }
      S.result = null; S.finish = null; S.paused = false;
      S.combatShake = 6;
      addFloat(W / 2, bloodY - 46, '⚡备用电源启动 · 空投T3永久电塔!', '#7CF2FF');
      if (A()) A().playOvercharge();
    }
  }

  function endLevel(win) {
    if (S.result) return;
    if (A()) A().updateBuzz(0);
    const totalArmed = ((S.level && S.level.activeCols) || [0, 1, 2, 3, 4]).length;
    const intactBreakers = S.breakers.filter(b => b === 'armed').length;
    const lost = Math.max(0, totalArmed - intactBreakers);
    const starCount = win ? (lost === 0 ? 3 : lost <= 1 ? 2 : 1) : 0;
    const waveCleared = win ? S.totalWaves : S.wave;
    const baseWage = waveCleared * 15 + (win ? 25 : 5);
    const breakerBonus = win ? intactBreakers * 10 : 0;
    S.result = {
      win, t: 0, intactBreakers, totalArmed, starCount,
      baseWage, breakerBonus, totalWage: baseWage + breakerBonus,
      unlockPopup: win && S.level ? (S.level.unlockPopup || null) : null,
      blueprintPct: (S.level && S.level.unlockPopup) ? 100 : Math.min(95, 50 + ((S.levelIdx % 3) * 20)),
    };
    if (win) {
      if (A()) A().playBreaker(3);
      try {
        if (!S.done.includes(S.levelIdx)) S.done.push(S.levelIdx);
        S.stars[S.levelIdx] = Math.max(S.stars[S.levelIdx] || 0, starCount);
        localStorage.setItem('sy_v6_done', JSON.stringify(S.done));
        localStorage.setItem('sy_v6_stars', JSON.stringify(S.stars));
      } catch (e) { }
    }
  }

  function pauseButtons() {
    const muted = A() ? A().isMuted() : false;
    return [
      { id: 'resume', x: 72, y: 310, w: 246, h: 48, label: '继续守夜', primary: true },
      { id: 'retry', x: 72, y: 370, w: 246, h: 48, label: '重新挑战' },
      { id: 'mute', x: 72, y: 430, w: 246, h: 48, label: '音效开关：' + (muted ? '已静音' : '已开启') },
      { id: 'home', x: 72, y: 490, w: 246, h: 48, label: '返回选关' },
    ];
  }

  function resultButtons() {
    const win = S.result && S.result.win;
    const last = S.levelIdx >= D.LEVELS.length - 1;
    if (!win && canAd('revive')) {
      return [
        { id: 'revive', x: 64, y: 562, w: 262, h: 50, label: '看视频 · 空投T3电塔复活', primary: true, ad: true },
        { id: 'retry', x: 64, y: 620, w: 262, h: 46, label: '重新挑战' },
        { id: 'home', x: 64, y: 674, w: 262, h: 46, label: '返回选关' },
      ];
    }
    return [
      { id: win ? (last ? 'replay' : 'next') : 'retry', x: 72, y: 584, w: 246, h: 52, label: win ? (last ? '再爽一局' : '下一关') : '重新挑战', primary: true },
      { id: 'home', x: 72, y: 646, w: 246, h: 46, label: '返回选关' },
    ];
  }

  function chapterTabs() {
    const chs = D.CHAPTERS || [{ id: 0, title: '1-5关' }];
    return chs.map((ch, i) => ({ id: ch.id, title: ch.title, x: 14 + i * 92, y: 80, w: 86, h: 44 }));
  }

  function selectCards() {
    const tab = S.chapterTab || 0;
    const sub = D.LEVELS.filter(l => (l.chapter || 0) === tab);
    return sub.map((l, i) => ({ idx: l.id, x: 14, y: 134 + i * 130, w: 362, h: 118 }));
  }

  // ---------- 指针与拖拽交互 ----------
  function pointerDown(x, y) {
    if (A()) A().unlock();
    if (S.screen === 'select') {
      for (const tb of chapterTabs()) {
        if (inRect(x, y, tb)) { S.chapterTab = tb.id; if (A()) A().playClick(); return; }
      }
      for (const cd of selectCards()) if (inRect(x, y, cd)) { startLevel(cd.idx); return; }
      return;
    }
    if (S.screen !== 'play' || S.ad) return;
    // 新道具阻塞式玩法说明弹窗：必须由玩家主动点【确认】后才解除暂停继续游戏!
    if (S.guideModal) {
      if (inRect(x, y, LAYOUT.guideBtn)) { S.guideModal = null; if (A()) A().playClick(); }
      return;
    }
    if (S.result) {
      for (const b of resultButtons()) {
        if (inRect(x, y, b)) {
          if (b.id === 'revive') watchAd('revive');
          else if (b.id === 'next') startLevel(Math.min(S.levelIdx + 1, D.LEVELS.length - 1));
          else if (b.id === 'retry' || b.id === 'replay') startLevel(S.levelIdx);
          else backToSelect();
          return;
        }
      }
      return;
    }
    if (S.paused) {
      if (inRect(x, y, LAYOUT.pause)) { S.paused = false; return; }
      for (const b of pauseButtons()) {
        if (inRect(x, y, b)) {
          if (b.id === 'resume') S.paused = false;
          else if (b.id === 'retry') startLevel(S.levelIdx);
          else if (b.id === 'mute' && A()) A().toggleMute();
          else if (b.id === 'home') backToSelect();
          return;
        }
      }
      return;
    }

    if (inRect(x, y, LAYOUT.pause)) { S.paused = true; S.drag = null; S.hover = null; return; }
    if (inRect(x, y, LAYOUT.speedBtn)) { S.speedMul = S.speedMul === 1 ? 2 : 1; toast(S.speedMul + 'x 倍速'); if (A()) A().playClick(); return; }
    if (inRect(x, y, LAYOUT.muteBtn)) { if (A()) A().toggleMute(); return; }
    if (inRect(x, y, LAYOUT.rush)) { rushProduce(); return; }

    for (let i = 0; i < ENERGY_MAX; i++) {
      if (inRect(x, y, energyRect(i)) && S.energy[i]) {
        S.drag = { item: S.energy[i], from: 'energy', slot: i, x, y, sx: x, sy: y, moved: false };
        return;
      }
    }
    for (let i = 0; i < SUPPLY_MAX; i++) {
      if (inRect(x, y, supplyRect(i)) && S.supply[i]) {
        S.drag = { item: S.supply[i], from: 'supply', slot: i, x, y, sx: x, sy: y, moved: false };
        return;
      }
    }
    for (let i = 0; i < STASH_MAX; i++) {
      if (inRect(x, y, stashRect(i)) && S.stash[i]) {
        S.drag = { item: S.stash[i], from: 'stash', slot: i, x, y, sx: x, sy: y, moved: false };
        return;
      }
    }
    const g = gridAt(x, y);
    if (g) {
      const it = cellItem(g.r, g.c);
      if (it) {
        S.drag = { item: it, from: 'grid', r: it.row, c: it.col, x, y, sx: x, sy: y, moved: false };
        freeCells(it); // 原格在渲染时保留 40% 半透明残影（REQ-B1）
        S.hover = { type: 'cell', r: g.r, c: g.c, idx: g.idx };
      }
    }
  }

  function pointerMove(x, y) {
    const d = S.drag;
    if (!d) return;
    d.x = x; d.y = y;
    if (!d.moved && dist(x, y, d.sx, d.sy) > 6) d.moved = true;
    if (inRect(x, y, LAYOUT.recycle)) { S.hover = { type: 'recycle' }; return; }
    const g = gridAt(x, y);
    if (g) { S.hover = { type: 'cell', r: g.r, c: g.c, idx: g.idx }; return; }
    if (inRect(x, y, LAYOUT.combat)) { S.hover = { type: 'combat', col: laneAtX(x) }; return; }
    S.hover = null;
  }

  function restoreDraggedOrigin(d) {
    const it = d.item;
    if (d.from === 'grid') {
      if (!placeOnGrid(it, d.r, d.c)) {
        if (placeInSupply(it) < 0) placeInStash(it);
      }
    } else if (d.from === 'energy') {
      S.energy[d.slot] = it;
    } else if (d.from === 'supply') {
      S.supply[d.slot] = it;
    } else if (d.from === 'stash') {
      S.stash[d.slot] = it;
    }
  }

  function pointerUp(x, y) {
    const d = S.drag;
    if (!d) return;
    S.drag = null; S.hover = null;
    const it = d.item;

    // 轻点（未拖动）：破除蛛网（花 3 金）或双击自动二合
    if (!d.moved) {
      restoreDraggedOrigin(d);
      if (d.from === 'grid' && it.jammed) {
        if (S.coins >= D.RULES.unjamCost) {
          S.coins -= D.RULES.unjamCost;
          it.jammed = false;
          const p = cellCenterOf(it);
          addFx('burst', p.x, p.y, { color: '#7CF2FF', dur: 0.35, r: 30 });
          addFloat(p.x, p.y - 16, '-3金 破除蛛网!', '#7CF2FF');
          if (A()) A().playZap(2, true);
        } else {
          toast('破网需 3 金币（或在邻格二合免费震碎）');
        }
        return;
      }
      const now = S.time;
      if (S.lastTap && S.lastTap.id === it.id && (now - S.lastTap.at) < 0.34) {
        S.lastTap = null;
        quickAutoMerge(it, d);
      } else {
        S.lastTap = { id: it.id, at: now };
      }
      return;
    }

    // 1. 拖入右下角回收换金槽（100% 器具可回收，RED-C1 / EVAL-08）
    if (inRect(x, y, LAYOUT.recycle)) {
      if (d.from === 'supply') S.supply[d.slot] = null;
      if (d.from === 'energy') S.energy[d.slot] = null;
      if (d.from === 'stash') S.stash[d.slot] = null;
      recycleItem(it, x, y);
      return;
    }

    // 2. 战地一次性道具直接拖入上方战斗区车道即放即消
    if (it.cat === 'tactical' && inRect(x, y, LAYOUT.combat)) {
      if (castTactical(it, laneAtX(x))) {
        if (d.from === 'supply') S.supply[d.slot] = null;
        if (d.from === 'stash') S.stash[d.slot] = null;
        return;
      }
    }

    // 3. 统一底栏槽位二合与挪位（能源舱 / 武器产料台 / 暂存格：1->2、2->3、3->4、电池 1->2->3、配件 1->2 全部无差别支持!）
    const dropTrays = [
      { arr: S.energy, name: 'energy', rect: energyRect, onlyEnergy: true },
      { arr: S.supply, name: 'supply', rect: supplyRect, onlyEnergy: false },
      { arr: S.stash, name: 'stash', rect: stashRect, onlyEnergy: false },
    ];
    for (const tr of dropTrays) {
      for (let i = 0; i < tr.arr.length; i++) {
        if (!inRect(x, y, tr.rect(i))) continue;
        const t = tr.arr[i];
        if (t === it) break;
        // 能源舱仅放电池，武器产料台/暂存格可放非电池物品
        if (tr.onlyEnergy && !isEnergy(it)) { toast('能源舱专放电池能源'); break; }
        if (!t && d.from !== 'grid') {
          if (d.from === 'supply') S.supply[d.slot] = null;
          if (d.from === 'energy') S.energy[d.slot] = null;
          if (d.from === 'stash') S.stash[d.slot] = null;
          tr.arr[i] = it;
          if (A()) A().playClick();
          return;
        }
        const merged = createMergedOf(it, t);
        if (merged) {
          if (d.from === 'supply') S.supply[d.slot] = null;
          if (d.from === 'energy') S.energy[d.slot] = null;
          if (d.from === 'stash') S.stash[d.slot] = null;
          tr.arr[i] = merged;
          const rr = tr.rect(i);
          addFx('ring', rr.x + rr.w / 2, rr.y + rr.h / 2, { color: '#FFE08A', dur: 0.45, r: 30 });
          addFloat(rr.x + rr.w / 2, rr.y - 8, '合出 ' + merged.name, '#FFE08A');
          if (A()) A().playMerge(merged.tier || (merged.def && merged.def.tier) || 2);
          return;
        }
        if (t && it.cat === 'tool' && t.cat === 'tool' && it.line === t.line && it.tier !== t.tier) {
          toast('同类不同阶不能合并 · 请寻找同阶二合!');
        }
        break;
      }
    }

    // 4. 拖入 5x4 工作台格位
    const g = gridAt(x, y);
    if (g) {
      if (d.from === 'supply') S.supply[d.slot] = null;
      if (d.from === 'energy') S.energy[d.slot] = null;
      if (d.from === 'stash') S.stash[d.slot] = null;
      if (tryDropOnCell(it, g.r, g.c)) return;
    }

    restoreDraggedOrigin(d);
  }

  const emergeY = LAYOUT.combat.y + (D.RULES.emergeOffsetPx || 48);

  Object.assign(window.SY, {
    W, H, LAYOUT, AD, SUPPLY_MAX, ENERGY_MAX, STASH_MAX, S, bloodY, emergeY,
    laneX, laneAtX, cellRect, cellCenterIdx, cellCenterOf, gridAt, supplyRect, energyRect, stashRect, inRect,
    setSeed, rng, shuffle, setEdgeLocks, maxTierAllowed, chapterTabs, isEnergy, isPlugin,
    makeTool, makeAux, makeTactical,
    canToolsMerge, canAuxMerge, canFeedTower, canBatteryWake, canInstallPlugin,
    allBoardTools, allHeldItems, colHasCharger, activeVisionQuotaSec, freePlayableSpaces,
    placeOnGrid, placeInSupply, placeInEnergy, placeInStash, supplyHasRoom, energyHasRoom, stashHasRoom,
    produceOnce, rushProduce, recycleItem, tryDropOnCell, tryMergeOnBoard, cleanupAt, quickAutoMerge,
    startLevel, backToSelect, update, endLevel, watchAd, canAd,
    pauseButtons, resultButtons, selectCards,
    pointerDown, pointerMove, pointerUp,
    addFloat, addFx, toast, spawnFlyCoins, freeCells, cellItem,
  });
})();
