(() => {
  'use strict';

  if (!window.CONFIG || !window.CONFIG_API) return;
  const API = window.CONFIG_API;

  const SCHEMA_CORE = [
    {
      group: '1. 产料与防卡死（要素 1）',
      items: [
        { path: 'supply.mode', label: '产料模式', type: 'select', options: [
          ['auto_only', '纯自动定时'],
          ['auto_and_manual', '自动 + 手动耗体催产'],
          ['manual_only', '纯手动耗体'],
        ] },
        { path: 'supply.autoInterval', label: '自动产料间隔(秒)', type: 'range', min: 0.3, max: 6.0, step: 0.1 },
        { path: 'supply.burstWeight', label: '电拍产出权重', type: 'range', min: 0.3, max: 0.95, step: 0.02 },
        { path: 'supply.tier2DirectChance', label: '直出二阶概率', type: 'range', min: 0, max: 0.25, step: 0.01 },
        { path: 'guard.deadlockEnabled', label: '全局防卡死兜底', type: 'bool' },
        { path: 'guard.deadlockFreeThreshold', label: '兜底触发空位数', type: 'range', min: 1, max: 3, step: 1 },
        { path: 'guard.emptyBoardBoost', label: '空场0工具紧急补货', type: 'bool' },
      ],
    },
    {
      group: '2. 二合升阶与占位（要素 2）',
      items: [
        { path: 'merge.maxTier', label: '最高合成阶数', type: 'select', options: [['3', '3 阶'], ['4', '4 阶']], parse: Number },
        { path: 'merge.twoCellFromTier', label: '高阶占 2 格起始阶', type: 'select', options: [['99', '全占 1 格'], ['3', '3 阶起占 2 格'], ['2', '2 阶起占 2 格']], parse: Number },
        { path: 'merge.pulseEnabled', label: '合成瞬间脉冲开关', type: 'bool' },
        { path: 'merge.pulseRangeMode', label: '合成脉冲范围', type: 'select', options: [
          ['same_lane', '仅本列'],
          ['three_lanes', '相邻三列'],
          ['full_screen', '全屏冲击'],
        ] },
        { path: 'merge.t4OverloadSec', label: '满阶过载持续(秒)', type: 'range', min: 6, max: 20, step: 1 },
        { path: 'merge.t4FinisherDmg', label: '满阶清屏终结伤', type: 'range', min: 20, max: 120, step: 5 },
      ],
    },
    {
      group: '3. 开火方式、攻击次数公式与战力（要素 3）',
      formulaPreview: true,
      items: [
        { path: 'tool.fireMode', label: '武器开火模式', type: 'select', options: [
          ['manual_tap', '点按手动发射(当前定稿)'],
          ['auto', '自动索敌开火'],
        ] },
        { path: 'tool.manualTapCd', label: '手动点按间隔(秒)', type: 'range', min: 0.1, max: 1.0, step: 0.05 },
        { path: 'tool.missConsumesUse', label: '打空无蚊也扣次数', type: 'bool' },
        { path: 'tool.lifeMode', label: '工具寿命模式', type: 'select', options: [
          ['finite', '阶梯有限次数(当前定稿)'],
          ['pvz_dual', 'PvZ 双轨(1-3常驻)'],
          ['permanent', '全部常驻不坏'],
        ] },
        { path: 'tool.durability.baseUses', label: '1阶基础次数(base)', type: 'range', min: 2, max: 12, step: 1 },
        { path: 'tool.durability.tierGrowth', label: '升阶成长倍率(growth)', type: 'range', min: 1.1, max: 2.5, step: 0.05 },
        { path: 'tool.durability.tierFlatAdd', label: '每阶固定加成(flat)', type: 'range', min: 0, max: 6, step: 1 },
        { path: 'tool.durability.controlUsesMul', label: '蚊香次数倍率', type: 'range', min: 0.5, max: 2.0, step: 0.05 },
        { path: 'tool.durability.mergeRefreshMode', label: '合成耐久继承规则', type: 'select', options: [
          ['full_refresh', '合体直接回满新阶次数'],
          ['inherit_bonus', '按剩余比例折算+奖励'],
        ] },
        { path: 'tool.durability.t4ExitFinisher', label: '满阶耗尽触发清场波', type: 'bool' },
        { path: 'tool.targetRule', label: '自动索敌优先级', type: 'select', options: [
          ['nearest_line', '最靠近防线'],
          ['lowest_hp', '优先收残血'],
          ['highest_hp', '优先打厚血'],
        ] },
        { path: 'tool.burst.t2Chain', label: '二阶电拍链击数', type: 'range', min: 2, max: 5, step: 1 },
        { path: 'tool.burst.t3SplashRatio', label: '三阶邻列溅射比例', type: 'range', min: 0.2, max: 0.8, step: 0.05 },
        { path: 'tool.control.vulnMul', label: '熏电联动易伤倍率', type: 'range', min: 1.0, max: 2.0, step: 0.05 },
        { path: 'tool.control.lureEnabled', label: '高阶蚊香聚蚊开关', type: 'bool' },
      ],
    },
    {
      group: '4. 换列调度与协同（要素 4）',
      items: [
        { path: 'synergy.dragSwapAllowed', label: '允许直接互换位置', type: 'bool' },
        { path: 'synergy.moveResetCdRatio', label: '换列冷却重置比例', type: 'range', min: 0, max: 1.0, step: 0.1 },
        { path: 'synergy.smokeZapEnabled', label: '熏电联动暴击开关', type: 'bool' },
      ],
    },
    {
      group: '5. 蚊子、蚊巢与手感（要素 5/9）',
      items: [
        { path: 'mos.spawnRateMul', label: '全局刷蚊速度倍率', type: 'range', min: 0.4, max: 2.5, step: 0.1 },
        { path: 'mos.speedScale', label: '全局飞行移速倍率', type: 'range', min: 0.35, max: 1.2, step: 0.05 },
        { path: 'mos.normal.hp', label: '家蚊血量', type: 'range', min: 4, max: 30, step: 1 },
        { path: 'mos.fast.hp', label: '花蚊血量', type: 'range', min: 4, max: 20, step: 1 },
        { path: 'mos.tank.hp', label: '厚皮蚊血量', type: 'range', min: 18, max: 80, step: 2 },
        { path: 'nest.hp', label: '基础蚊巢血量', type: 'range', min: 5, max: 35, step: 1 },
        { path: 'nest.handDmg', label: '手拍单次伤害', type: 'range', min: 2, max: 10, step: 1 },
        { path: 'nest.breedLimit', label: '单巢繁衍代数', type: 'range', min: 0, max: 2, step: 1 },
        { path: 'feel.hitstopMs', label: '击杀定帧(ms)', type: 'range', min: 0, max: 80, step: 5 },
        { path: 'feel.buzzNearRatio', label: '近线嗡嗡声距离比', type: 'range', min: 0.4, max: 0.9, step: 0.05 },
        { path: 'feel.shakeScale', label: '震屏强度倍率', type: 'range', min: 0, max: 2.0, step: 0.1 },
        { path: 'debug.tutorialsEnabled', label: '新玩法新手引导开关', type: 'bool' },
        { path: 'debug.unlockAllLevels', label: '测试期解锁全关卡', type: 'bool' },
      ],
    },
  ];

  const SCHEMA_ADVANCED = [
    {
      group: '要素 1-2/1-3 · 体力与供给波动',
      items: [
        { path: 'supply.staminaMax', label: '体力上限', type: 'range', min: 6, max: 24, step: 1 },
        { path: 'supply.staminaRegen', label: '每秒回体', type: 'range', min: 0.2, max: 1.5, step: 0.1 },
        { path: 'supply.costControl', label: '蚊香耗体', type: 'range', min: 1, max: 3, step: 1 },
        { path: 'supply.costBurst', label: '电拍耗体', type: 'range', min: 1, max: 4, step: 1 },
        { path: 'supply.waveFluctuationEnabled', label: '充沛/紧张波动开关', type: 'bool' },
        { path: 'supply.richSpeedMul', label: '充沛期产速倍率', type: 'range', min: 1.1, max: 2.0, step: 0.1 },
        { path: 'supply.leanSpeedMul', label: '紧张期产速倍率', type: 'range', min: 0.3, max: 0.9, step: 0.1 },
      ],
    },
    {
      group: '要素 3-3 & 4-3 · 花露水与邻格共鸣',
      items: [
        { path: 'tool.protect.enabled', label: '花露水产线开关', type: 'bool' },
        { path: 'tool.protect.mode', label: '花露水生效模式', type: 'select', options: [
          ['shield_charges', '防线护盾抵挡'],
          ['heal_life', '直接回复生命'],
          ['both', '护盾 + 回血'],
        ] },
        { path: 'tool.protect.weight', label: '花露水产料权重', type: 'range', min: 0.1, max: 0.5, step: 0.05 },
        { path: 'synergy.neighborHasteEnabled', label: '邻格共鸣加速开关', type: 'bool' },
        { path: 'synergy.neighborHasteMinTier', label: '共鸣最低阶数', type: 'range', min: 2, max: 4, step: 1 },
        { path: 'synergy.neighborHasteCdCut', label: '邻格冷却缩减', type: 'range', min: 0.05, max: 0.4, step: 0.05 },
      ],
    },
    {
      group: '要素 6 & 7 · 特殊蚊、狂潮与 Boss',
      items: [
        { path: 'mos.zigzag.enabled', label: '蛇形换道蚊开关', type: 'bool' },
        { path: 'mos.zigzag.hopIntervalSec', label: '蛇形横跳间隔(秒)', type: 'range', min: 1.5, max: 5.0, step: 0.1 },
        { path: 'mos.split.enabled', label: '分裂母蚊开关', type: 'bool' },
        { path: 'mos.split.splitCountdownSec', label: '分裂倒计时(秒)', type: 'range', min: 3.5, max: 10, step: 0.5 },
        { path: 'mos.toxic.enabled', label: '毒爆干扰蚊开关', type: 'bool' },
        { path: 'mos.toxic.stunToolSec', label: '毒液停机时长(秒)', type: 'range', min: 1.0, max: 4.0, step: 0.5 },
        { path: 'wave.surgeDurationSec', label: '狂潮持续时长(秒)', type: 'range', min: 5, max: 20, step: 1 },
        { path: 'wave.surgeSpawnSpeedMul', label: '狂潮刷怪加速倍', type: 'range', min: 1.2, max: 3.0, step: 0.1 },
        { path: 'boss.hp', label: '蚊后血量', type: 'range', min: 80, max: 320, step: 10 },
        { path: 'boss.vulnWindowSec', label: '蚊后破绽窗口(秒)', type: 'range', min: 1.0, max: 4.0, step: 0.1 },
      ],
    },
    {
      group: '要素 8/9/10 · 封印、进阶巢与天气',
      items: [
        { path: 'seal.sandboxCount', label: '沙盒测试封印格数', type: 'range', min: 0, max: 5, step: 1 },
        { path: 'seal.unlockRule', label: '封印统一解封规则', type: 'select', options: [
          ['kill_count', '累计击杀数冲破(拍板)'],
          ['adjacent_merge', '相邻合成震动冲破'],
        ] },
        { path: 'seal.dustThreshold', label: '尘封解封门槛', type: 'range', min: 1, max: 15, step: 1 },
        { path: 'seal.webThreshold', label: '网封解封门槛', type: 'range', min: 2, max: 25, step: 1 },
        { path: 'seal.iceThreshold', label: '冰封解封门槛', type: 'range', min: 3, max: 35, step: 1 },
        { path: 'nest.dragSmashEnabled', label: '拖工具砸巢开关', type: 'bool' },
        { path: 'nest.hardHp', label: '硬壳巢血量', type: 'range', min: 20, max: 60, step: 5 },
        { path: 'env.windMode', label: '穿堂夜风方向', type: 'select', options: [
          ['none', '无风'],
          ['left', '左风'],
          ['right', '右风'],
          ['alternate', '左右交替'],
        ] },
        { path: 'env.weather', label: '夏夜天气', type: 'select', options: [
          ['clear', '晴朗夏夜'],
          ['humid_storm', '雷雨潮湿(弱香强电)'],
          ['sultry', '闷热无风(强香)'],
        ] },
      ],
    },
  ];

  const style = document.createElement('style');
  style.textContent = `
    #mw-tune-fab {
      position: fixed; right: 10px; bottom: 10px; z-index: 9999;
      background: rgba(14, 26, 29, 0.88); color: #e8e2d2;
      border: 1px solid rgba(212, 160, 76, 0.55); border-radius: 999px;
      padding: 6px 11px; font: 600 12px/1 -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
      cursor: pointer; backdrop-filter: blur(6px); box-shadow: 0 4px 12px rgba(0,0,0,.35);
      user-select: none; touch-action: manipulation;
    }
    #mw-tune-fab:hover { background: rgba(24, 42, 46, 0.96); }
    #mw-tune-drawer {
      position: fixed; top: 0; right: 0; bottom: 0; width: min(360px, 92vw); z-index: 10000;
      background: rgba(12, 21, 24, 0.96); color: #ece6d8;
      border-left: 1px solid rgba(255,255,255,.12); box-shadow: -8px 0 28px rgba(0,0,0,.55);
      display: none; flex-direction: column;
      font: 400 12px/1.4 -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
    }
    #mw-tune-drawer.open { display: flex; }
    .mwt-head {
      padding: 10px 12px; border-bottom: 1px solid rgba(255,255,255,.1);
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
    }
    .mwt-title { font-weight: 700; font-size: 13px; color: #f3c872; }
    .mwt-hash { font-family: ui-monospace, monospace; font-size: 10px; color: #8fd3c7; background: rgba(143,211,199,.12); padding: 2px 6px; border-radius: 4px; }
    .mwt-bar {
      padding: 8px 12px; border-bottom: 1px solid rgba(255,255,255,.08);
      display: flex; flex-wrap: wrap; gap: 6px; align-items: center;
    }
    .mwt-btn {
      background: rgba(255,255,255,.08); color: #ece6d8; border: 1px solid rgba(255,255,255,.14);
      border-radius: 6px; padding: 4px 8px; font-size: 11px; cursor: pointer;
    }
    .mwt-btn.primary { background: rgba(212,160,76,.22); border-color: #d4a04c; color: #ffe09a; }
    .mwt-tabs { display: flex; border-bottom: 1px solid rgba(255,255,255,.1); }
    .mwt-tab {
      flex: 1; text-align: center; padding: 7px 4px; cursor: pointer; font-size: 11px; color: #9db0b2;
      border-bottom: 2px solid transparent;
    }
    .mwt-tab.active { color: #ffe09a; border-bottom-color: #d4a04c; font-weight: 600; }
    .mwt-body { flex: 1; overflow-y: auto; padding: 10px 12px 24px; }
    .mwt-group { margin-bottom: 12px; padding: 8px 10px; background: rgba(255,255,255,.035); border-radius: 8px; }
    .mwt-group h4 { margin: 0 0 8px; font-size: 11px; color: #8fd3c7; letter-spacing: .3px; }
    .mwt-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 7px; }
    .mwt-row label { flex: 1; color: #d6d1c4; font-size: 11px; }
    .mwt-ctrl { display: flex; align-items: center; gap: 6px; }
    .mwt-ctrl input[type="range"] { width: 108px; accent-color: #d4a04c; }
    .mwt-ctrl select {
      background: #17272b; color: #ece6d8; border: 1px solid rgba(255,255,255,.18);
      border-radius: 5px; padding: 3px 6px; font-size: 11px; max-width: 150px;
    }
    .mwt-val { width: 34px; text-align: right; font-family: ui-monospace, monospace; font-size: 11px; color: #ffe09a; }
    .mwt-toast {
      position: fixed; right: 16px; bottom: 48px; z-index: 10001;
      background: rgba(20, 40, 36, 0.95); color: #8fd3c7; border: 1px solid rgba(143,211,199,.4);
      padding: 6px 10px; border-radius: 6px; font-size: 11px; display: none;
    }
  `;
  document.head.appendChild(style);

  const fab = document.createElement('button');
  fab.id = 'mw-tune-fab';
  fab.type = 'button';
  fab.textContent = '⚙️ 调参';

  const drawer = document.createElement('div');
  drawer.id = 'mw-tune-drawer';

  const toastEl = document.createElement('div');
  toastEl.className = 'mwt-toast';

  let toastTimer = 0;
  function showMsg(msg) {
    toastEl.textContent = msg;
    toastEl.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.style.display = 'none'; }, 1600);
  }

  let activeTab = 'core';
  const customTabs = {};

  function stopBubble(el) {
    ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'touchstart', 'wheel'].forEach((ev) => {
      el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    });
  }

  function renderField(item) {
    const row = document.createElement('div');
    row.className = 'mwt-row';
    const lab = document.createElement('label');
    lab.textContent = item.label;
    const ctrl = document.createElement('div');
    ctrl.className = 'mwt-ctrl';
    const val = API.get(item.path);

    if (item.type === 'bool') {
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!val;
      cb.addEventListener('change', () => {
        API.set(item.path, cb.checked);
        updateHash();
      });
      ctrl.appendChild(cb);
    } else if (item.type === 'select') {
      const sel = document.createElement('select');
      for (const [optVal, optLabel] of item.options) {
        const o = document.createElement('option');
        o.value = optVal;
        o.textContent = optLabel;
        if (String(val) === String(optVal)) o.selected = true;
        sel.appendChild(o);
      }
      sel.addEventListener('change', () => {
        const next = item.parse ? item.parse(sel.value) : sel.value;
        API.set(item.path, next);
        updateHash();
      });
      ctrl.appendChild(sel);
    } else {
      const inp = document.createElement('input');
      inp.type = 'range';
      inp.min = item.min;
      inp.max = item.max;
      inp.step = item.step;
      inp.value = val;
      const num = document.createElement('span');
      num.className = 'mwt-val';
      num.textContent = Number(val).toFixed(item.step < 1 ? (item.step < 0.1 ? 2 : 1) : 0);
      inp.addEventListener('input', () => {
        const v = Number(inp.value);
        num.textContent = v.toFixed(item.step < 1 ? (item.step < 0.1 ? 2 : 1) : 0);
        API.set(item.path, v);
        updateHash();
      });
      ctrl.appendChild(inp);
      ctrl.appendChild(num);
    }

    row.appendChild(lab);
    row.appendChild(ctrl);
    return row;
  }

  function renderLevels(container) {
    const levels = window.CONFIG.levels || [];
    levels.forEach((lv, idx) => {
      const g = document.createElement('div');
      g.className = 'mwt-group';
      const h = document.createElement('h4');
      h.textContent = `${lv.name}（开放 ${lv.activeCols.length} 条跑道）`;
      g.appendChild(h);

      // Quick lane count selector (1 / 3 / 5 lanes)
      const laneRow = document.createElement('div');
      laneRow.className = 'mwt-row';
      const laneLab = document.createElement('label');
      laneLab.textContent = '开放跑道数量';
      const laneCtrl = document.createElement('div');
      laneCtrl.className = 'mwt-ctrl';
      const laneSel = document.createElement('select');
      [[1, '1 条跑道(中列)', [2]], [3, '3 条跑道(中3列)', [1, 2, 3]], [5, '5 条跑道(全开)', [0, 1, 2, 3, 4]]].forEach(([cnt, label, cols]) => {
        const o = document.createElement('option');
        o.value = String(cnt);
        o.textContent = label;
        if ((lv.activeCols || []).length === cnt) o.selected = true;
        o._cols = cols;
        laneSel.appendChild(o);
      });
      laneSel.addEventListener('change', () => {
        const cnt = Number(laneSel.value);
        const nextCols = cnt === 1 ? [2] : cnt === 3 ? [1, 2, 3] : [0, 1, 2, 3, 4];
        API.set(`levels.${idx}.activeCols`, nextCols);
        h.textContent = `${lv.name}（开放 ${nextCols.length} 条跑道）`;
        updateHash();
      });
      laneCtrl.appendChild(laneSel);
      laneRow.appendChild(laneLab);
      laneRow.appendChild(laneCtrl);
      g.appendChild(laneRow);

      const fields = [
        { path: `levels.${idx}.speedMul`, label: '本关蚊速倍率', type: 'range', min: 0.25, max: 1.4, step: 0.05 },
        { path: `levels.${idx}.quota`, label: '本关蚊子总数', type: 'range', min: 6, max: 60, step: 1 },
        { path: `levels.${idx}.life`, label: '防线初始生命', type: 'range', min: 4, max: 20, step: 1 },
        { path: `levels.${idx}.fastChance`, label: '快蚊比例', type: 'range', min: 0, max: 0.8, step: 0.05 },
        { path: `levels.${idx}.tankChance`, label: '厚皮蚊比例', type: 'range', min: 0, max: 0.6, step: 0.05 },
        { path: `levels.${idx}.nestChance`, label: '筑巢蚊比例', type: 'range', min: 0, max: 0.6, step: 0.05 },
        { path: `levels.${idx}.surgeAt`, label: '狂潮触发进度(0关)', type: 'range', min: 0, max: 0.9, step: 0.05 },
      ];
      fields.forEach((f) => g.appendChild(renderField(f)));
      container.appendChild(g);
    });
  }

  function renderBody() {
    const body = drawer.querySelector('.mwt-body');
    if (!body) return;
    body.innerHTML = '';

    if (activeTab === 'core' || activeTab === 'advanced') {
      const list = activeTab === 'core' ? SCHEMA_CORE : SCHEMA_ADVANCED;
      for (const grp of list) {
        const g = document.createElement('div');
        g.className = 'mwt-group';
        const h = document.createElement('h4');
        h.textContent = grp.group;
        g.appendChild(h);
        if (grp.formulaPreview && typeof API.calcMaxUses === 'function') {
          const prev = document.createElement('div');
          prev.id = 'mwt-dur-preview';
          prev.style.cssText = 'margin:0 0 8px;padding:5px 7px;border-radius:6px;background:rgba(212,160,76,0.12);border:1px solid rgba(212,160,76,0.3);color:#ffe09a;font-size:11px;';
          g.appendChild(prev);
        }
        for (const item of grp.items) g.appendChild(renderField(item));
        body.appendChild(g);
      }
      updateFormulaPreview();
    } else if (activeTab === 'levels') {
      renderLevels(body);
    } else if (activeTab === 'telemetry') {
      if (typeof customTabs.telemetry === 'function') {
        customTabs.telemetry(body);
      } else if (window.Telemetry && typeof window.Telemetry.renderDashboard === 'function') {
        window.Telemetry.renderDashboard(body);
      } else {
        const g = document.createElement('div');
        g.className = 'mwt-group';
        g.innerHTML = '<h4>📊 全链路数据看板</h4><p style="margin:0;color:#9db0b2">未检测到 telemetry.js。</p>';
        body.appendChild(g);
      }
    }
  }

  function updateFormulaPreview() {
    const el = drawer.querySelector('#mwt-dur-preview');
    if (!el || typeof API.calcMaxUses !== 'function') return;
    const b = [1, 2, 3, 4].map((t) => API.calcMaxUses('burst', t)).join(' / ');
    const c = [1, 2, 3, 4].map((t) => API.calcMaxUses('control', t)).join(' / ');
    el.textContent = `1~4 阶次数预览：电拍 ${b} · 蚊香 ${c}`;
  }

  function updateHash() {
    const el = drawer.querySelector('.mwt-hash');
    if (el) el.textContent = '#' + API.hash();
    updateFormulaPreview();
  }

  function buildDrawer() {
    drawer.innerHTML = `
      <div class="mwt-head">
        <span class="mwt-title">⚙️ 策略调参面板</span>
        <span class="mwt-hash">#${API.hash()}</span>
        <button class="mwt-btn" id="mwt-close" type="button">收起</button>
      </div>
      <div class="mwt-bar">
        <select id="mwt-preset" style="flex:1;background:#17272b;color:#ece6d8;border:1px solid rgba(255,255,255,.18);border-radius:6px;padding:4px 6px;font-size:11px;">
          <option value="">-- 一键切换策略组合预设 --</option>
          ${Object.entries(API.presets).map(([id, p]) => `<option value="${id}">${p.label}</option>`).join('')}
        </select>
      </div>
      <div class="mwt-bar">
        <button class="mwt-btn primary" id="mwt-restart" type="button">↻ 重开本关</button>
        <button class="mwt-btn" id="mwt-reset-guide" type="button">重播引导</button>
        <button class="mwt-btn" id="mwt-copy" type="button">复制 JSON</button>
        <button class="mwt-btn" id="mwt-reset" type="button">恢复默认</button>
      </div>
      <div class="mwt-tabs">
        <div class="mwt-tab active" data-tab="core">一期核心</div>
        <div class="mwt-tab" data-tab="advanced">百关沙盒</div>
        <div class="mwt-tab" data-tab="levels">1-5关表</div>
        <div class="mwt-tab" data-tab="telemetry">📊 看板</div>
      </div>
      <div class="mwt-body"></div>
    `;

    drawer.querySelector('#mwt-close').addEventListener('click', () => {
      drawer.classList.remove('open');
      fab.style.display = 'block';
    });

    drawer.querySelector('#mwt-preset').addEventListener('change', (e) => {
      const id = e.target.value;
      if (!id) return;
      API.applyPreset(id);
      updateHash();
      renderBody();
      showMsg('已应用预设：' + API.presets[id].label);
      e.target.value = '';
    });

    drawer.querySelector('#mwt-restart').addEventListener('click', () => {
      if (window.__mosquitoGame && typeof window.__mosquitoGame.reset === 'function') {
        const lv = (window.__mosquitoGame.state && window.__mosquitoGame.state.levelId) || 1;
        window.__mosquitoGame.reset(lv);
        showMsg('已按当前参数重开第 ' + lv + ' 关');
      } else {
        location.reload();
      }
    });

    drawer.querySelector('#mwt-reset-guide').addEventListener('click', () => {
      if (window.__mosquitoGame && typeof window.__mosquitoGame.resetGuides === 'function') {
        window.__mosquitoGame.resetGuides();
        showMsg('已重置全套新手引导！');
      }
    });

    drawer.querySelector('#mwt-copy').addEventListener('click', async () => {
      const txt = API.exportJSON();
      try {
        await navigator.clipboard.writeText(txt);
        showMsg('配置 JSON 已复制（#' + API.hash() + '）');
      } catch (_) {
        prompt('复制以下配置 JSON：', txt);
      }
    });

    drawer.querySelector('#mwt-reset').addEventListener('click', () => {
      API.reset();
      updateHash();
      renderBody();
      showMsg('已恢复全部默认参数');
    });

    drawer.querySelectorAll('.mwt-tab').forEach((t) => {
      t.addEventListener('click', () => {
        activeTab = t.dataset.tab;
        drawer.querySelectorAll('.mwt-tab').forEach((x) => x.classList.toggle('active', x === t));
        renderBody();
      });
    });

    renderBody();
  }

  fab.addEventListener('click', () => {
    drawer.classList.add('open');
    fab.style.display = 'none';
    updateHash();
    renderBody();
  });

  stopBubble(fab);
  stopBubble(drawer);
  buildDrawer();
  document.body.appendChild(fab);
  document.body.appendChild(drawer);
  document.body.appendChild(toastEl);

  window.TUNE_PANEL = {
    open() { fab.click(); },
    close() { drawer.classList.remove('open'); fab.style.display = 'block'; },
    registerTab(name, renderFn) {
      customTabs[name] = renderFn;
      if (activeTab === name && drawer.classList.contains('open')) renderBody();
    },
    refresh() {
      updateHash();
      if (drawer.classList.contains('open')) renderBody();
    },
  };
})();
