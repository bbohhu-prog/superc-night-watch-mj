// 守夜工作台 v6.1 · 前 20 关完整慢弹道与田野式 5 关波浪爽感配置表
window.SY_DATA = (() => {
  const COLS = 5, ROWS = 4;

  const RULES = {
    boardCols: COLS,
    boardRows: ROWS,
    supplySlots: 4,       // 武器/道具产料台（4 格，与能源彻底物理分离）
    energySlots: 2,       // 独立能源专用舱（2 格，专放/专合 1~3 阶电池）
    stashSlots: 1,        // 暂存格（1 格）
    startCoins: 6,
    lifeMax: 100,
    emergeOffsetPx: 48,   // 战斗区顶边 y=56，蚊子必须飞过 y=104 完整露头才允许被瞄准和命中!
    baseProduceInterval: 4.2,
    energyProduceInterval: 6.2,
    critT2Prob: 0.08,
    rushCost: 4,
    unjamCost: 3,
    mergeResetCd: true,
    mergeShockDmgPerTier: 4,
    pluginOverflowCoins: 2,
    pityMaxMissDevice: 4,
    visionLowThresholdSec: 8,
    deadlockPairFeedSpace: 2,
    subtractiveConstC: 0, // 直算面板伤：10攻打20血0甲普通蚊精准 2 弹必死!
    cornerBreakerBossHpPct: 0.25,
    cornerBreakerBossKnockPct: 0.45,
    bossDirectBiteDmg: 25,
    bossDirectRecoilPct: 0.15,
    overchargeSpNeed: 12,
    feedT1Sp: 4,
    feedT2Sp: 8,
    overchargeDurSec: 5.0,
    starAtkBonus: 0.15,
    maxStar: 3,
    chargerSpeedBonus: 0.25,
    chargerAutoSpPeriod: 12,
    chargerAutoSpGain: 6,
    hitFeedback: { flashSec: 0.065, lightStopSec: 0.035, heavyStopSec: 0.075, comboWindowSec: 2.8 },
    iapEnabled: false,
  };

  const FAMILY = {
    output: { name: '攻击', color: '#FFD447', dark: '#6b5410', grad: ['#4d4220', '#2b2a1e'], glyph: 'bolt' },
    control: { name: '防御', color: '#58D68D', dark: '#1d4a34', grad: ['#204a3a', '#1a2f2e'], glyph: 'wave' },
    device: { name: '装置', color: '#A77BF3', dark: '#3a2a5e', grad: ['#352a58', '#1e2238'], glyph: 'star' },
    aux: { name: '辅助', color: '#FF9F4A', dark: '#5a3412', grad: ['#44302a', '#232532'], glyph: 'square' },
    tactical: { name: '道具', color: '#FF6B6B', dark: '#5e1f24', grad: ['#4e242c', '#291922'], glyph: 'flame' },
  };

  const TIER_COLOR = { 1: '#6F8FBF', 2: '#58D68D', 3: '#A77BF3', 4: '#FFB347', 5: '#FF66C4' };
  const REFUND = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 12 };

  // 1攻(电球线) + 1防(驱蚊气浪线)：合成升阶直观改变【射速 + 子弹飞速 + 发射方向范围】
  const LINES = {
    output: {
      t1: {
        name: '电蚊拍', visualId: 'racket', range: 'col', span: 1,
        dmg: 10, cd: 1.50, bulletSpeed: 145, pattern: 'single', uses: 10, permanent: false,
      },
      t2: {
        name: '双频高压拍', visualId: 'racket2', range: 'col', span: 1,
        dmg: 16, subDmg: 8, cd: 1.10, bulletSpeed: 175, pattern: 'y_split', bypassPropHalf: true, uses: 14, permanent: false,
      },
      t3: {
        name: '插电灭蚊塔', visualId: 'tower', range: 'three', span: 2,
        dmg: 22, sideDmg: 13, cd: 0.82, bulletSpeed: 210, pattern: 'fan3', permanent: true, high: true,
        overcharge: { name: '电网爆闪', dmg: 55, range: 'three', stun: 0.9 },
      },
      t4: {
        name: '特斯拉雷暴塔', visualId: 'storm', range: 'all', span: 2,
        dmg: 32, sideDmg: 18, cd: 0.62, bulletSpeed: 250, pattern: 'fan5_burst', permanent: true, high: true,
        overcharge: { name: '万雷天牢', dmg: 110, range: 'all', stun: 1.5 },
      },
      t5: {
        name: '等离子天网', visualId: 'skynet', range: 'all', span: 2,
        dmg: 40, sideDmg: 28, cd: 0.55, bulletSpeed: 270, pattern: 'skynet5', permanent: true, high: true,
        slow: 0.60, slowT: 3.5, vuln: 1.40, vulnT: 3.5, poison: 5.0, poisonT: 3.5,
        hybridRecipe: ['output:4', 'control:4'],
        overcharge: { name: '白昼净空', dmg: 180, range: 'all', stun: 2.0, executeNonBoss: true },
      },
    },
    control: {
      t1: {
        name: '驱蚊香炉', visualId: 'coil', range: 'col', span: 1,
        dmg: 3, cd: 1.70, bulletSpeed: 125, pattern: 'wave1', waveW: 30,
        slow: 0.40, slowT: 2.5, uses: 10, permanent: false,
      },
      t2: {
        name: '双孔电蚊香', visualId: 'e_coil', range: 'three', span: 1,
        dmg: 5, cd: 1.30, bulletSpeed: 155, pattern: 'wave2', waveW: 44,
        slow: 0.50, slowT: 3.0, vuln: 1.20, vulnT: 3.0, knockPx: 10, uses: 14, permanent: false,
      },
      t3: {
        name: '涡轮熏蒸塔', visualId: 'coiltower', range: 'three', span: 2,
        dmg: 8, cd: 1.00, bulletSpeed: 185, pattern: 'wave3', waveW: 66,
        permanent: true, high: true, slow: 0.55, slowT: 3.5, vuln: 1.30, vulnT: 3.5, poison: 4.0, poisonT: 3.5, knockPx: 18,
        overcharge: { name: '飓风毒瘴', dmg: 48, range: 'three', stun: 1.0, knock: 0.18 },
      },
      t4: {
        name: '声波驱蚊大阵', visualId: 'array', range: 'all', span: 2,
        dmg: 12, cd: 0.85, bulletSpeed: 220, pattern: 'wave5', waveW: 72,
        permanent: true, high: true, slow: 0.62, slowT: 4.0, vuln: 1.40, vulnT: 4.0, poison: 6.0, poisonT: 4.0, knockPx: 26,
        overcharge: { name: '极寒声爆', dmg: 82, range: 'all', stun: 1.6, knock: 0.22 },
      },
    },
  };

  const DEVICE_LINES = {
    night: {
      t1: { name: '夜视镜', visualId: 'goggles', range: 'col', span: 1, kind: 'vision', quota: 28, permanent: false },
      t2: { name: '夜视仪', visualId: 'binocular', range: 'three', span: 1, kind: 'vision', quota: 36, permanent: false },
      t3: { name: '夜视灯塔', visualId: 'visionTower', range: 'all', span: 2, kind: 'vision', permanent: true, high: true, overcharge: { name: '全频强光弹', dmg: 52, range: 'all', stun: 1.8 } },
    },
  };

  // 统一能源线(1->2->3阶，全阶可二合、全阶皆可拖/双击装给任意武器) + 统一组合配件(1->2阶可二合、全阶皆可拖/双击叠加到武器)
  const AUX = {
    battery: { name: '1阶电池', visualId: 'battery', subType: 'energy', tier: 1, next: 'battery2', hasteSec: 3.5, spGain: 6, bonusStars: 0 },
    battery2: { name: '2阶快充', visualId: 'battery2', subType: 'energy', tier: 2, next: 'battery3', hasteSec: 6.0, noDrainSec: 6.0, spGain: 12, bonusStars: 1 },
    battery3: { name: '3阶核能电', visualId: 'battery3', subType: 'energy', tier: 3, next: null, hasteSec: 8.0, noDrainSec: 8.0, surgeFan: true, spGain: 12, bonusStars: 2 },
    plug_focus: { name: '聚焦环', visualId: 'ring', subType: 'plugin', plug: 'focus', label: '聚', tier: 1, next: 'plug_focus2', dmgMul: 1.35 },
    plug_focus2: { name: '超导聚焦', visualId: 'ring', subType: 'plugin', plug: 'focus', label: '聚+', tier: 2, next: null, dmgMul: 1.75 },
    plug_spread: { name: '扩散罩', visualId: 'spread', subType: 'plugin', plug: 'spread', label: '散', tier: 1, next: 'plug_spread2', dmgMul: 0.82 },
    plug_spread2: { name: '广角散射', visualId: 'spread', subType: 'plugin', plug: 'spread', label: '散+', tier: 2, next: null, dmgMul: 0.92 },
  };

  // 每关首次出现新道具/新武器/新能源时的阻塞式玩法说明弹窗（用户点击【确认】后才开始战斗）
  const LEVEL_GUIDES = {
    0: {
      title: '新武器上岗：攻防双拍与统一操作',
      icon: { family: 'output', tier: 1, kind: 'racket' },
      icon2: { family: 'control', tier: 1, kind: 'coil' },
      lines: [
        '【电蚊拍(攻)】发射慢速电球，2弹打死初级蚊；【驱蚊香炉(防)】发射绿烟减速40%。',
        '【统一二合】同类同阶在产料台或工作台均可二合升阶（同类不同阶不能合）。',
        '【统一双击】双击产料台道具：能二合直接合，否则自动弹入工作台空位!',
      ],
    },
    1: {
      title: '新武器解锁：3阶·插电灭蚊塔',
      icon: { family: 'output', tier: 3, kind: 'tower' },
      lines: [
        '两把【2阶双频高压拍】在产料台或工作台均可二合为【3阶插电灭蚊塔】!',
        '纵双格 ∞ 永久常驻永不耗尽，一次向三通道扇形齐射破甲电球。',
        '双击即可自动合成并弹上工作台空位（满位会自动挤开邻居）。',
      ],
    },
    3: {
      title: '独立能源舱开启：1→2→3阶电池统一规则',
      icon: { family: 'aux', tier: 1, kind: 'battery' },
      icon2: { family: 'aux', tier: 2, kind: 'battery2' },
      lines: [
        '左下角【⚡能源舱】专产电池，绝不与武器产料台抢格子!',
        '【全阶统一】同阶电池可二合升级(1→2→3阶)；且1/2/3阶任意电池都可直接拖/双击装给场上武器!',
        '1阶满电+3.5s加速(常驻塔+6能量)；2阶瞬发超载+1★；3阶超级超载连升2★!',
      ],
    },
    5: {
      title: '新防具解锁：3阶·涡轮熏蒸塔',
      icon: { family: 'control', tier: 3, kind: 'coiltower' },
      lines: [
        '两座【2阶双孔电蚊香】二合晋升【3阶涡轮熏蒸塔】（∞ 永久常驻）。',
        '每1秒推出三通道横排绿烟墙，减速55% + 易伤30% + 每次击退18px!',
      ],
    },
    6: {
      title: '新战地道具：强力粘蚊板（一次性消耗）',
      icon: { family: 'tactical', tier: 1, kind: 'sticky_pad' },
      lines: [
        '【强力粘蚊板】是一次性战地道具，不占工作台格子。',
        '拖入上方任意通道（或双击自动铺到怪最多的通道），强制粘住定身前5只蚊子4秒!',
      ],
    },
    8: {
      title: '新组合配件：聚焦环 & 扩散罩',
      icon: { family: 'aux', tier: 1, kind: 'ring' },
      icon2: { family: 'aux', tier: 1, kind: 'spread' },
      lines: [
        '【聚焦环】拖给武器：聚拢火力变成高伤狙击弹(攻×1.35，二合2阶×1.75)，专破铁盾!',
        '【扩散罩】拖给武器：扩宽发射方向多打相邻通道(1阶扩3道，2阶扩5道)，专清群怪!',
        '同类配件支持1→2阶二合，任意阶双击/拖到武器身上直接组合升级!',
      ],
    },
    10: {
      title: '新武器解锁：4阶·特斯拉雷暴塔',
      icon: { family: 'output', tier: 4, kind: 'storm' },
      lines: [
        '两座【3阶插电灭蚊塔】二合晋升【4阶特斯拉雷暴塔】（∞ 永久常驻）。',
        '0.62s/发极速双连穿透电球 + 五道弧弹；装2阶以上电池立刻放全屏【万雷天牢】!',
      ],
    },
    12: {
      title: '新战地道具：花露水护盾瓶（一次性消耗）',
      icon: { family: 'tactical', tier: 1, kind: 'floral_shield' },
      lines: [
        '【花露水护盾瓶】属于一次性战地道具，用完即消不占格子。',
        '拖至上方红线或直接双击：立即回复 +15 防线生命，并生成抵挡 2 次叮咬的清凉护盾!',
      ],
    },
    15: {
      title: '顶阶防具 & 杀虫气雾罐登场',
      icon: { family: 'control', tier: 4, kind: 'array' },
      icon2: { family: 'tactical', tier: 1, kind: 'spray_can' },
      lines: [
        '【4阶声波大阵】全五道环形声波减速62%+击退26px。',
        '【杀虫气雾罐】一次性战地道具（和粘蚊板同类）：拖入通道或双击释放单道纵贯烈焰，瞬爆45无视护甲伤 + 2.5秒每秒20灼烧（共95伤，秒杀常规怪、重创重甲怪）!',
      ],
    },
    19: {
      title: '二十关终极合体：5阶·等离子灭蚊天网',
      icon: { family: 'output', tier: 5, kind: 'skynet' },
      lines: [
        '将【4阶特斯拉雷暴塔】与【4阶声波大阵】拖到一起跨系组合，即可合体为【5阶等离子天网】!',
        '全五道交叉电幕 + 超载【白昼净空】一击清空蚊王召唤的全部护卫果蝇!',
      ],
    },
  };

  const TACTICAL = {
    sticky_pad: { name: '强力粘蚊板', visualId: 'sticky_pad', trapCount: 5, rootSec: 4.0 },
    floral_shield: { name: '花露水护盾', visualId: 'floral_shield', healLife: 15, blockHits: 2 },
    spray_can: { name: '杀虫气雾罐', visualId: 'spray_can', burstDmg: 45, dotDmg: 20, dur: 2.5 },
  };

  // 前 20 关严格封顶 5 种基础蚊种（almanacId 严格 5 种）
  const SPECIES = {
    normal: {
      name: '普通吸管蚊', almanacId: 'normal', visualId: 'mosquito', propId: 'straw', sizeTier: 'prop_std',
      baseHp: 20, armor: 0, bite: 10, speed: 30, r: 22, killCoins: 1, laneColor: 'red',
      tone: '#231F20', accent: '#E84855', introText: '20血匀速 · 1阶电蚊拍精准两弹击落',
      motion: { sway: 1.8, amp: 5, wing: 28, bob: 1.8, bank: 0.08 },
    },
    fruitfly: {
      name: '疾行果蝇', almanacId: 'fruitfly', visualId: 'fruitfly', propId: 'none', sizeTier: 'swarm_1x',
      baseHp: 16, armor: 0, bite: 8, speed: 48, r: 19, killCoins: 1, laneColor: 'red',
      tone: '#2A211B', accent: '#E07A3C', introText: '高速冲刺 · 用驱蚊香炉减速再打!',
      motion: { sway: 4.0, amp: 8, wing: 34, bob: 2.4, bank: 0.14 },
    },
    bottle_shield: {
      name: '瓶盖铁盾蚊', almanacId: 'bottle_shield', visualId: 'mosquito', propId: 'bottle_cap', propHp: 20, propReduceLow: 0.5, sizeTier: 'prop_std',
      baseHp: 24, armor: 1, bite: 14, speed: 26, r: 24, killCoins: 2, laneColor: 'red',
      tone: '#202630', accent: '#D94E34', introText: '啤酒瓶盖盾 · 合2~3阶电塔轰飞瓶盖!',
      motion: { sway: 1.6, amp: 4, wing: 24, bob: 1.5, bank: 0.06 },
    },
    bottle_captain: {
      name: '红盖铁盾队长', almanacId: 'bottle_shield', visualId: 'mosquito', propId: 'bottle_cap', propHp: 28, propReduceLow: 0.5, sizeTier: 'elite_2x',
      baseHp: 62, armor: 2, bite: 18, speed: 23, r: 30, killCoins: 5, laneColor: 'red',
      tone: '#2D1B1E', accent: '#FF4B3E', introText: '十关红盖队长 · 装聚焦环或喂电池轰杀!',
      motion: { sway: 1.4, amp: 4, wing: 22, bob: 1.4, bank: 0.05 },
    },
    battery_thief: {
      name: '换列盗电蚊', almanacId: 'battery_thief', visualId: 'mosquito', propId: 'coin_battery', dropAux: 'battery', behavior: 'shift', cadence: 2.4, sizeTier: 'prop_std',
      baseHp: 32, armor: 2, bite: 12, speed: 36, r: 23, killCoins: 2, laneColor: 'red',
      tone: '#1E2430', accent: '#00C2D1', introText: '横跳换道 · 击杀必掉免费高能电池!',
      motion: { sway: 3.0, amp: 6, wing: 30, bob: 2.2, bank: 0.14 },
    },
    heavy_buffalo: {
      name: '重甲大水牛蚊', almanacId: 'heavy_buffalo', visualId: 'boss_king', propId: 'tin_foil', propHp: 30, propReduceLow: 0.5, sizeTier: 'elite_2x',
      baseHp: 110, armor: 4, bite: 25, speed: 20, r: 32, killCoins: 4, laneColor: 'red',
      tone: '#2B1A16', accent: '#C85A17', introText: '4点重护甲 · 声波易伤推退+高阶塔破甲!',
      motion: { sway: 1.1, amp: 3, wing: 18, bob: 1.2, bank: 0.04 },
    },
    boss_king: {
      name: '大水牛蚊王', almanacId: 'heavy_buffalo', visualId: 'boss_king', propId: 'bottle_cap', propHp: 41, isBoss: true, crossCols: 2, summonHalf: 10, sizeTier: 'boss_4x',
      baseHp: 164, armor: 5, bite: 25, speed: 18, r: 48, killCoins: 12, laneColor: 'red',
      tone: '#2B1414', accent: '#FF4B3E', introText: '二十关总领主 · 合5阶等离子天网决战!',
      motion: { sway: 0.9, amp: 3, wing: 16, bob: 1.2, bank: 0.03 },
    },
  };

  // 按配比生成确定性交错波次序列
  function buildWaves(counts, numWaves, start0 = 0.6, iv = 2.0, waveGap = 11.0, bossEnd = null) {
    const pool = [];
    const keys = Object.keys(counts);
    const rem = Object.assign({}, counts);
    let total = keys.reduce((s, k) => s + rem[k], 0);
    while (total > 0) {
      for (const k of keys) {
        if (rem[k] > 0) { pool.push(k); rem[k]--; total--; }
      }
    }
    const waves = [];
    let cursor = 0, t = start0;
    for (let w = 0; w < numWaves; w++) {
      const leftW = numWaves - w;
      const take = Math.ceil((pool.length - cursor) / leftW);
      const seq = pool.slice(cursor, cursor + take);
      cursor += take;
      if (w === numWaves - 1 && bossEnd) seq.splice(Math.floor(seq.length / 2), 0, ...bossEnd);
      waves.push({ start: Number(t.toFixed(1)), interval: Number(Math.max(1.05, iv - w * 0.1).toFixed(2)), seq });
      t += seq.length * iv + waveGap;
    }
    return waves;
  }

  // 前 20 关逐关精确配置（4 个田野式 5 关波浪循环单元）
  const LEVELS = [
    // ===== 单元一：第 1~5 关（破冰篇：1道→3道，普通蚊+疾行果蝇） =====
    {
      id: 0, chapter: 0, name: '晨光初试', tag: '1道破冰', sub: '单道1种蚊 · 露头两弹必死', scene: 'day',
      activeCols: [2], prep: 0, hpMul: 1.00, speedMul: 1.00, diff: 12, fun: 55,
      maxTierOut: 2, maxTierCtrl: 2, allowBattery: false, plugins: false, tacticalList: [],
      presetGrid: [{ row: 1, col: 2, line: 'output', tier: 1 }],
      openingSupply: [
        { cat: 'tool', line: 'output', tier: 1 }, { cat: 'tool', line: 'control', tier: 1 },
        { cat: 'tool', line: 'output', tier: 1 }, { cat: 'tool', line: 'control', tier: 1 }, null,
      ],
      weights: { output: 58, control: 42, aux: 0, tactical: 0 },
      waves: buildWaves({ normal: 8 }, 2, 0.5, 2.6, 8.0),
      unlockPopup: { title: '开启新武器阶数!', name: '3阶·插电灭蚊塔', family: 'output', tier: 3, visualId: 'tower', desc: '纵双格 ∞ 永久常驻 · 三通道扇形齐射破甲电球!' },
    },
    {
      id: 1, chapter: 0, name: '双道微风', tag: '扩2通道', sub: '无新怪 · 首次合出T3永久扇形塔', scene: 'day',
      activeCols: [1, 2], prep: 0, hpMul: 1.00, speedMul: 1.05, diff: 18, fun: 50,
      maxTierOut: 3, maxTierCtrl: 2, allowBattery: false, plugins: false, tacticalList: [],
      presetGrid: [{ row: 1, col: 2, line: 'output', tier: 2 }],
      openingSupply: [
        { cat: 'tool', line: 'output', tier: 1 }, { cat: 'tool', line: 'output', tier: 1 },
        { cat: 'tool', line: 'control', tier: 1 }, { cat: 'tool', line: 'output', tier: 1 }, null,
      ],
      weights: { output: 62, control: 38, aux: 0, tactical: 0 },
      waves: buildWaves({ normal: 13 }, 3, 0.6, 2.2, 8.5),
    },
    {
      id: 2, chapter: 0, name: '三道夜巡', tag: '斩杀小考', sub: '扩3道22血 · 不合成要3弹才死', scene: 'day',
      activeCols: [1, 2, 3], prep: 0, hpMul: 1.10, speedMul: 1.12, diff: 28, fun: 46,
      maxTierOut: 3, maxTierCtrl: 2, allowBattery: false, plugins: false, tacticalList: [],
      presetGrid: [{ row: 1, col: 2, line: 'output', tier: 2 }, { row: 2, col: 1, line: 'control', tier: 1 }],
      openingSupply: [
        { cat: 'tool', line: 'output', tier: 1 }, { cat: 'tool', line: 'output', tier: 2 },
        { cat: 'tool', line: 'control', tier: 1 }, { cat: 'tool', line: 'output', tier: 1 }, { cat: 'tool', line: 'control', tier: 1 },
      ],
      weights: { output: 62, control: 38, aux: 0, tactical: 0 },
      waves: buildWaves({ normal: 20 }, 3, 0.6, 1.8, 8.5),
      unlockPopup: { title: '开启独立能源舱!', name: '1→2→3阶 能源电池线', family: 'aux', tier: 1, visualId: 'battery', desc: '全阶可二合升级，且任意阶都能直接拖给武器充能爆超载!' },
    },
    {
      id: 3, chapter: 0, name: '果蝇突袭', tag: '新怪爽割', sub: '首见疾行果蝇 · 喂电池爆超载烟花', scene: 'day',
      activeCols: [1, 2, 3], prep: 0, hpMul: 1.10, speedMul: 1.00, diff: 24, fun: 72,
      maxTierOut: 3, maxTierCtrl: 2, allowBattery: true, plugins: false, tacticalList: [],
      presetGrid: [{ row: 1, col: 2, line: 'output', tier: 3 }],
      openingSupply: [
        { cat: 'aux', key: 'battery' }, { cat: 'tool', line: 'control', tier: 1 },
        { cat: 'tool', line: 'control', tier: 1 }, { cat: 'tool', line: 'output', tier: 1 }, { cat: 'tool', line: 'output', tier: 1 },
      ],
      weights: { output: 50, control: 32, aux: 18, tactical: 0 },
      waves: buildWaves({ normal: 10, fruitfly: 12 }, 3, 0.6, 1.75, 8.0),
    },
    {
      id: 4, chapter: 0, name: '阳台小潮', tag: '五关总考', sub: '30只快慢混编 · 香炉减速配合超载', scene: 'day',
      activeCols: [1, 2, 3], prep: 2, hpMul: 1.20, speedMul: 1.06, diff: 38, fun: 80,
      maxTierOut: 3, maxTierCtrl: 2, allowBattery: true, plugins: false, tacticalList: [],
      presetGrid: [{ row: 1, col: 2, line: 'output', tier: 2 }, { row: 2, col: 2, line: 'control', tier: 2 }],
      openingSupply: [
        { cat: 'tool', line: 'output', tier: 2 }, { cat: 'aux', key: 'battery' },
        { cat: 'tool', line: 'control', tier: 1 }, { cat: 'tool', line: 'output', tier: 1 }, { cat: 'tool', line: 'output', tier: 1 },
      ],
      weights: { output: 52, control: 30, aux: 18, tactical: 0 },
      waves: buildWaves({ normal: 16, fruitfly: 14 }, 4, 0.8, 1.6, 8.0),
      unlockPopup: { title: '开启永久常驻防具!', name: '3阶·涡轮熏蒸塔', family: 'control', tier: 3, visualId: 'coiltower', desc: '纵双格 ∞ 常驻防具 · 三通道横排推浪减速55%并击退!' },
    },

    // ===== 单元二：第 6~10 关（破盾篇：扩4道，首见啤酒瓶盖铁盾蚊） =====
    {
      id: 5, chapter: 1, name: '气浪推推乐', tag: '新防爽割', sub: '无新怪 · 3阶熏蒸塔横排推退果蝇潮', scene: 'day',
      activeCols: [1, 2, 3], prep: 2, hpMul: 1.20, speedMul: 1.10, diff: 30, fun: 74,
      maxTierOut: 3, maxTierCtrl: 3, allowBattery: true, plugins: false, tacticalList: [],
      presetGrid: [{ row: 1, col: 1, line: 'output', tier: 3 }, { row: 1, col: 2, line: 'control', tier: 2 }],
      openingSupply: [
        { cat: 'tool', line: 'control', tier: 2 }, { cat: 'aux', key: 'battery' },
        { cat: 'tool', line: 'output', tier: 1 }, { cat: 'tool', line: 'output', tier: 1 }, { cat: 'tool', line: 'control', tier: 1 },
      ],
      weights: { output: 48, control: 34, aux: 18, tactical: 0 },
      waves: buildWaves({ fruitfly: 22, normal: 10 }, 3, 0.8, 1.5, 8.0),
      unlockPopup: { title: '开启战术拦截道具!', name: '强力粘蚊板', family: 'tactical', tier: 1, visualId: 'sticky_pad', desc: '拖入任意通道即铺设 · 定身前5只快怪4秒，粘满自动卷走!' },
    },
    {
      id: 6, chapter: 1, name: '瓶盖铁盾', tag: '扩4道新怪', sub: '首见瓶盖铁盾蚊 · 高阶电球轰飞瓶盖', scene: 'rain',
      activeCols: [0, 1, 2, 3], prep: 2, hpMul: 1.25, speedMul: 1.04, diff: 39, fun: 60,
      maxTierOut: 3, maxTierCtrl: 3, allowBattery: true, plugins: false, tacticalList: ['sticky_pad'],
      presetGrid: [{ row: 1, col: 1, line: 'output', tier: 2 }, { row: 1, col: 2, line: 'output', tier: 2 }],
      openingSupply: [
        { cat: 'tactical', key: 'sticky_pad' }, { cat: 'tool', line: 'output', tier: 1 },
        { cat: 'tool', line: 'control', tier: 2 }, { cat: 'aux', key: 'battery' }, { cat: 'tool', line: 'output', tier: 1 },
      ],
      weights: { output: 48, control: 26, aux: 16, tactical: 10 },
      waves: buildWaves({ normal: 12, fruitfly: 8, bottle_shield: 6 }, 3, 0.8, 1.7, 8.5),
    },
    {
      id: 7, chapter: 1, name: '铁桶慢阵', tag: '盾阵小考', sub: '无新怪 · 38%高占比铁盾护航快果蝇', scene: 'rain',
      activeCols: [0, 1, 2, 3], prep: 2, hpMul: 1.32, speedMul: 1.08, diff: 50, fun: 54,
      maxTierOut: 3, maxTierCtrl: 3, allowBattery: true, plugins: false, tacticalList: ['sticky_pad'],
      presetGrid: [{ row: 1, col: 1, line: 'output', tier: 3 }],
      openingSupply: [
        { cat: 'tool', line: 'output', tier: 2 }, { cat: 'tool', line: 'control', tier: 2 },
        { cat: 'tactical', key: 'sticky_pad' }, { cat: 'aux', key: 'battery' }, { cat: 'tool', line: 'output', tier: 1 },
      ],
      weights: { output: 48, control: 26, aux: 16, tactical: 10 },
      waves: buildWaves({ bottle_shield: 12, fruitfly: 12, normal: 8 }, 4, 0.8, 1.6, 8.5),
      unlockPopup: { title: '开启武器强化插件!', name: '聚焦环 & 扩散罩', family: 'aux', tier: 1, visualId: 'ring', desc: '装在2阶以上武器：聚焦环攻击×1.35专破重盾，扩散罩扩宽射界!' },
    },
    {
      id: 8, chapter: 1, name: '聚焦碎盖爽局', tag: '满屏飞盖', sub: '无新怪 · 装聚焦环一发掀翻整排啤酒盖', scene: 'rain',
      activeCols: [0, 1, 2, 3], prep: 2, hpMul: 1.32, speedMul: 1.06, diff: 44, fun: 82,
      maxTierOut: 3, maxTierCtrl: 3, allowBattery: true, plugins: true, tacticalList: ['sticky_pad'],
      presetGrid: [{ row: 1, col: 1, line: 'output', tier: 3 }, { row: 1, col: 2, line: 'control', tier: 3 }],
      openingSupply: [
        { cat: 'aux', key: 'plug_focus' }, { cat: 'aux', key: 'plug_spread' },
        { cat: 'aux', key: 'battery' }, { cat: 'tool', line: 'output', tier: 2 }, { cat: 'tactical', key: 'sticky_pad' },
      ],
      weights: { output: 46, control: 26, aux: 20, tactical: 8 },
      waves: buildWaves({ bottle_shield: 10, normal: 14, fruitfly: 10 }, 3, 0.8, 1.5, 8.0),
    },
    {
      id: 9, chapter: 1, name: '十关瓶盖大阵', tag: '十关大考', sub: '42只四道满压 + 双红盖队长带队冲锋', scene: 'rain',
      activeCols: [0, 1, 2, 3], prep: 3, hpMul: 1.45, speedMul: 1.10, diff: 62, fun: 88,
      maxTierOut: 3, maxTierCtrl: 3, allowBattery: true, plugins: true, tacticalList: ['sticky_pad'],
      presetGrid: [{ row: 1, col: 1, line: 'output', tier: 3 }, { row: 1, col: 2, line: 'control', tier: 2 }],
      openingSupply: [
        { cat: 'tool', line: 'output', tier: 2 }, { cat: 'tool', line: 'control', tier: 2 },
        { cat: 'aux', key: 'plug_focus' }, { cat: 'aux', key: 'battery' }, { cat: 'tactical', key: 'sticky_pad' },
      ],
      weights: { output: 48, control: 24, aux: 18, tactical: 10 },
      waves: buildWaves({ bottle_shield: 14, fruitfly: 16, normal: 10 }, 4, 0.8, 1.45, 8.5, ['bottle_captain', 'bottle_captain']),
      unlockPopup: { title: '十关里程碑神塔开启!', name: '4阶·特斯拉雷暴塔', family: 'output', tier: 4, visualId: 'storm', desc: '0.62s/发极速双连弹+五道追踪弧弹 · 超载释放全屏万雷天牢!' },
    },

    // ===== 单元三：第 11~15 关（五道篇：5道全开，换列盗电蚊狂掉电池） =====
    {
      id: 10, chapter: 2, name: '五道移动充电宝', tag: '5道全开', sub: '首见换列盗电蚊 · 击杀掉电池喂4阶雷暴塔', scene: 'night',
      activeCols: [0, 1, 2, 3, 4], prep: 2, hpMul: 1.40, speedMul: 1.06, diff: 50, fun: 80,
      maxTierOut: 4, maxTierCtrl: 3, allowBattery: true, plugins: true, tacticalList: ['sticky_pad'],
      presetGrid: [{ row: 1, col: 2, line: 'output', tier: 3 }],
      openingSupply: [
        { cat: 'tool', line: 'output', tier: 3 }, { cat: 'aux', key: 'battery' },
        { cat: 'tool', line: 'control', tier: 2 }, { cat: 'tool', line: 'output', tier: 2 }, { cat: 'tactical', key: 'sticky_pad' },
      ],
      weights: { output: 48, control: 24, aux: 18, tactical: 10 },
      waves: buildWaves({ battery_thief: 10, normal: 14, fruitfly: 10 }, 3, 0.8, 1.5, 8.0),
    },
    {
      id: 11, chapter: 2, name: '左右闪避阵', tag: '边道博弈', sub: '无新怪 · 盗电蚊跳边道，第2/4列双核布防', scene: 'night',
      activeCols: [0, 1, 2, 3, 4], prep: 3, hpMul: 1.48, speedMul: 1.10, diff: 58, fun: 66,
      maxTierOut: 4, maxTierCtrl: 3, allowBattery: true, plugins: true, tacticalList: ['sticky_pad'],
      presetGrid: [{ row: 1, col: 1, line: 'output', tier: 3 }, { row: 1, col: 3, line: 'output', tier: 2 }],
      openingSupply: [
        { cat: 'tool', line: 'output', tier: 2 }, { cat: 'tool', line: 'control', tier: 2 },
        { cat: 'aux', key: 'battery' }, { cat: 'tactical', key: 'sticky_pad' }, { cat: 'tool', line: 'output', tier: 1 },
      ],
      weights: { output: 48, control: 24, aux: 18, tactical: 10 },
      waves: buildWaves({ battery_thief: 14, bottle_shield: 10, fruitfly: 14 }, 4, 0.8, 1.45, 8.0),
      unlockPopup: { title: '开启防线续航道具!', name: '花露水护盾瓶', family: 'tactical', tier: 1, visualId: 'floral_shield', desc: '拖至防守红线立即回+15生命，并套上抵挡2次叮咬的清凉护盾!' },
    },
    {
      id: 12, chapter: 2, name: '盾掩跳跳潮', tag: '三速小考', sub: '无新怪 · 慢铁盾+中跳道+快果蝇三档速度差', scene: 'night',
      activeCols: [0, 1, 2, 3, 4], prep: 3, hpMul: 1.56, speedMul: 1.12, diff: 70, fun: 58,
      maxTierOut: 4, maxTierCtrl: 3, allowBattery: true, plugins: true, tacticalList: ['sticky_pad', 'floral_shield'],
      presetGrid: [{ row: 1, col: 1, line: 'output', tier: 3 }, { row: 1, col: 3, line: 'control', tier: 3 }],
      openingSupply: [
        { cat: 'tool', line: 'output', tier: 2 }, { cat: 'tool', line: 'output', tier: 2 },
        { cat: 'tactical', key: 'floral_shield' }, { cat: 'tactical', key: 'sticky_pad' }, { cat: 'aux', key: 'battery' },
      ],
      weights: { output: 46, control: 24, aux: 18, tactical: 12 },
      waves: buildWaves({ bottle_shield: 14, battery_thief: 14, fruitfly: 12, normal: 6 }, 4, 0.8, 1.4, 8.5),
    },
    {
      id: 13, chapter: 2, name: '十电狂欢夜', tag: '万雷连炸', sub: '无新怪 · 22只盗电蚊爆满屏电池无限放万雷', scene: 'night',
      activeCols: [0, 1, 2, 3, 4], prep: 2, hpMul: 1.52, speedMul: 1.10, diff: 62, fun: 88,
      maxTierOut: 4, maxTierCtrl: 3, allowBattery: true, plugins: true, tacticalList: ['sticky_pad', 'floral_shield'],
      presetGrid: [{ row: 1, col: 2, line: 'output', tier: 4 }],
      openingSupply: [
        { cat: 'aux', key: 'battery' }, { cat: 'tool', line: 'control', tier: 3 },
        { cat: 'tool', line: 'output', tier: 2 }, { cat: 'tactical', key: 'sticky_pad' }, { cat: 'aux', key: 'plug_focus' },
      ],
      weights: { output: 46, control: 24, aux: 20, tactical: 10 },
      waves: buildWaves({ battery_thief: 22, fruitfly: 14, normal: 8 }, 3, 0.8, 1.35, 7.5),
    },
    {
      id: 14, chapter: 2, name: '十五关五道风暴', tag: '十五大考', sub: '56只五道齐压 · 雷暴塔+熏蒸塔铁三角决战', scene: 'night',
      activeCols: [0, 1, 2, 3, 4], prep: 3, hpMul: 1.68, speedMul: 1.14, diff: 80, fun: 93,
      maxTierOut: 4, maxTierCtrl: 3, allowBattery: true, plugins: true, tacticalList: ['sticky_pad', 'floral_shield'],
      presetGrid: [{ row: 1, col: 1, line: 'output', tier: 3 }, { row: 1, col: 3, line: 'output', tier: 3 }],
      openingSupply: [
        { cat: 'tool', line: 'control', tier: 2 }, { cat: 'tool', line: 'control', tier: 2 },
        { cat: 'aux', key: 'battery' }, { cat: 'tactical', key: 'floral_shield' }, { cat: 'aux', key: 'plug_spread' },
      ],
      weights: { output: 46, control: 24, aux: 18, tactical: 12 },
      waves: buildWaves({ bottle_shield: 18, battery_thief: 16, fruitfly: 16, normal: 6 }, 4, 0.8, 1.3, 8.5),
      unlockPopup: { title: '开启顶阶防具与清道大招!', name: '4阶·声波大阵 & 杀虫气雾罐', family: 'control', tier: 4, visualId: 'array', desc: '声波阵全五道减速62%+击退26px；气雾罐拖入列2.5s烈焰秒清虫潮!' },
    },

    // ===== 单元四：第 16~20 关（决战篇：第5种重甲大水牛封顶，二十关毕业总考） =====
    {
      id: 15, chapter: 3, name: '重甲大水牛登场', tag: '5种集齐', sub: '首见重甲大蚊(满5种封顶) · 声波阵+气雾罐试刀', scene: 'store',
      activeCols: [0, 1, 2, 3, 4], prep: 3, hpMul: 1.65, speedMul: 1.05, diff: 68, fun: 84,
      maxTierOut: 4, maxTierCtrl: 4, allowBattery: true, plugins: true, tacticalList: ['sticky_pad', 'floral_shield', 'spray_can'],
      presetGrid: [{ row: 1, col: 2, line: 'output', tier: 3 }, { row: 1, col: 3, line: 'control', tier: 4 }],
      openingSupply: [
        { cat: 'tactical', key: 'spray_can' }, { cat: 'tool', line: 'output', tier: 3 },
        { cat: 'aux', key: 'plug_focus' }, { cat: 'aux', key: 'battery' }, { cat: 'tool', line: 'output', tier: 2 },
      ],
      weights: { output: 45, control: 23, aux: 18, tactical: 14 },
      waves: buildWaves({ heavy_buffalo: 4, normal: 14, fruitfly: 12, battery_thief: 8 }, 3, 0.8, 1.5, 8.5),
    },
    {
      id: 16, chapter: 3, name: '奇偶分流阵', tag: '对位考题', sub: '无新怪 · 奇道重甲慢推 + 偶道极速果蝇狂冲', scene: 'store',
      activeCols: [0, 1, 2, 3, 4], colSplitMode: 'odd_heavy_even_fast', prep: 3, hpMul: 1.75, speedMul: 1.12, diff: 76, fun: 70,
      maxTierOut: 4, maxTierCtrl: 4, allowBattery: true, plugins: true, tacticalList: ['sticky_pad', 'floral_shield', 'spray_can'],
      presetGrid: [{ row: 1, col: 2, line: 'output', tier: 3 }, { row: 1, col: 1, line: 'control', tier: 3 }],
      openingSupply: [
        { cat: 'tool', line: 'output', tier: 3 }, { cat: 'aux', key: 'plug_focus' },
        { cat: 'tactical', key: 'sticky_pad' }, { cat: 'tactical', key: 'spray_can' }, { cat: 'aux', key: 'battery' },
      ],
      weights: { output: 45, control: 23, aux: 18, tactical: 14 },
      waves: buildWaves({ heavy_buffalo: 6, bottle_shield: 12, fruitfly: 20, battery_thief: 10 }, 4, 0.8, 1.35, 8.5),
    },
    {
      id: 17, chapter: 3, name: '双重护航铁壁', tag: '重装小考', sub: '无新怪 · 8重甲+18铁盾，喂低阶散件憋超载破甲', scene: 'store',
      activeCols: [0, 1, 2, 3, 4], prep: 3, hpMul: 1.85, speedMul: 1.14, diff: 86, fun: 62,
      maxTierOut: 4, maxTierCtrl: 4, allowBattery: true, plugins: true, tacticalList: ['sticky_pad', 'floral_shield', 'spray_can'],
      presetGrid: [{ row: 1, col: 1, line: 'output', tier: 4 }, { row: 1, col: 3, line: 'control', tier: 3 }],
      openingSupply: [
        { cat: 'tool', line: 'output', tier: 3 }, { cat: 'tool', line: 'control', tier: 3 },
        { cat: 'aux', key: 'plug_focus' }, { cat: 'aux', key: 'battery' }, { cat: 'tactical', key: 'spray_can' },
      ],
      weights: { output: 46, control: 22, aux: 18, tactical: 14 },
      waves: buildWaves({ heavy_buffalo: 8, bottle_shield: 18, battery_thief: 14, fruitfly: 12 }, 4, 0.8, 1.35, 9.0),
    },
    {
      id: 18, chapter: 3, name: '极速电光割草夜', tag: '满屏爆金', sub: '无新怪 · 68只0盾脆皮潮，连电x25爽感蓄力!', scene: 'store',
      activeCols: [0, 1, 2, 3, 4], prep: 2, hpMul: 1.70, speedMul: 1.16, diff: 78, fun: 92,
      maxTierOut: 4, maxTierCtrl: 4, allowBattery: true, plugins: true, tacticalList: ['sticky_pad', 'floral_shield', 'spray_can'],
      presetGrid: [{ row: 1, col: 1, line: 'output', tier: 4 }, { row: 1, col: 3, line: 'control', tier: 4 }],
      openingSupply: [
        { cat: 'aux', key: 'battery' }, { cat: 'aux', key: 'battery' },
        { cat: 'tool', line: 'output', tier: 3 }, { cat: 'tactical', key: 'spray_can' }, { cat: 'aux', key: 'plug_spread' },
      ],
      weights: { output: 46, control: 22, aux: 20, tactical: 12 },
      waves: buildWaves({ fruitfly: 32, battery_thief: 20, normal: 16 }, 4, 0.6, 1.10, 7.0),
    },
    {
      id: 19, chapter: 3, name: '大水牛蚊王压境', tag: '二十毕业考', sub: '5种害虫总集结 + 跨双道蚊王 · 开放合体5阶天网!', scene: 'store',
      activeCols: [0, 1, 2, 3, 4], prep: 3, hpMul: 1.95, speedMul: 1.14, diff: 95, fun: 98,
      maxTierOut: 4, maxTierCtrl: 4, allowHybridT5: true, allowBattery: true, plugins: true, tacticalList: ['sticky_pad', 'floral_shield', 'spray_can'],
      presetGrid: [{ row: 1, col: 1, line: 'output', tier: 4 }, { row: 1, col: 3, line: 'control', tier: 3 }],
      openingSupply: [
        { cat: 'tool', line: 'control', tier: 3 }, { cat: 'tool', line: 'output', tier: 3 },
        { cat: 'aux', key: 'plug_focus' }, { cat: 'aux', key: 'battery' }, { cat: 'tactical', key: 'spray_can' },
      ],
      weights: { output: 45, control: 25, aux: 18, tactical: 12 },
      waves: buildWaves({ normal: 12, fruitfly: 18, bottle_shield: 14, battery_thief: 14, heavy_buffalo: 5 }, 4, 0.8, 1.28, 9.0, ['boss_king']),
      unlockPopup: { title: '二十关毕业超武永久解锁!', name: '5阶·等离子灭蚊天网', family: 'output', tier: 5, visualId: 'skynet', desc: '4阶雷暴塔+4阶声波阵跨系合体 · 全五道交叉电幕，白昼净空秒清群虫!' },
    },
  ];

  const CHAPTERS = [
    { id: 0, title: '1-5 破冰篇' },
    { id: 1, title: '6-10 破盾篇' },
    { id: 2, title: '11-15 五道篇' },
    { id: 3, title: '16-20 决战篇' },
  ];

  return {
    COLS, ROWS, RULES, FAMILY, TIER_COLOR, REFUND, LINES, DEVICE_LINES, AUX, TACTICAL, SPECIES, LEVELS, CHAPTERS, LEVEL_GUIDES,
    SPAWN_INTERVAL: 1.65,
    LIFE_MAX: RULES.lifeMax,
    START_COINS: RULES.startCoins,
    PRODUCE_INTERVAL: RULES.baseProduceInterval,
    ENERGY_INTERVAL: RULES.energyProduceInterval,
    RUSH_COST: RULES.rushCost,
    KILL_COIN: 1,
  };
})();
