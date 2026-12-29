// 守夜工作台 v6.0 阶段一 · 夏夜害虫行军 / 减法破防 / 局部顿帧 / 超载决战技 / 墙角应急电闸
window.SY = window.SY || {};
(function () {
  const D = window.SY_DATA;
  const S = window.SY.S;
  const L = window.SY.LAYOUT;
  const A = () => window.SY_AUDIO;
  const COLS = D.COLS, ROWS = D.ROWS;
  const bloodY = window.SY.bloodY;
  const emergeY = window.SY.emergeY || (L.combat.y + 48);
  const laneX = window.SY.laneX;
  const cellCenterIdx = window.SY.cellCenterIdx;
  const cellCenterOf = window.SY.cellCenterOf;
  const rng = () => window.SY.rng();

  function rand(a, b) { return a + rng() * (b - a); }

  function pestCenterX(col, crossCols) {
    if (crossCols && crossCols > 1) {
      return (laneX(col) + laneX(Math.min(COLS - 1, col + crossCols - 1))) / 2;
    }
    return laneX(col);
  }

  // ---------- 害虫生成与首次登场 1.5s 通缉签（REQ-D1） ----------
  function spawn(key, waveIdx = 0, forceCol = null, customHp = null) {
    const sp = D.SPECIES[key] || D.SPECIES.normal;
    const cross = sp.crossCols || 1;
    let col = forceCol != null ? forceCol : Math.floor(rng() * (COLS - cross + 1));
    col = Math.max(0, Math.min(COLS - cross, col));
    const occupyCols = cross > 1 ? [col, col + 1] : [col];

    const lvMul = (S.level && S.level.hpMul) || 1;
    const spdMul = (S.level && S.level.speedMul) || 1;
    const hp = customHp != null ? customHp : Math.round(sp.baseHp * lvMul);
    const propHp = sp.propHp ? (customHp != null && sp.isBoss ? 0 : Math.round(sp.propHp * lvMul)) : 0;
    const mo = sp.motion || {};
    const cx = pestCenterX(col, cross) + (cross > 1 ? 0 : rand(-4, 4));

    let introSlowT = 0;
    const almKey = sp.almanacId || key;
    if (!S.seenSpecies[almKey]) {
      S.seenSpecies[almKey] = true;
      if (!S.newSpeciesInRun.includes(key)) S.newSpeciesInRun.push(key);
      S.introCard = { key, sp, t: 0, dur: 1.5 };
      introSlowT = 0.6;
    }

    const rVal = sp.r || 22;
    const m = {
      id: rng(), type: key, sp, col, occupyCols, crossCols: cross,
      x: cx, baseX: cx, prevX: cx, y: L.combat.y - rVal - 4, // 从顶部屏外飞入，必须越过 emergeY 露头才可被打中!
      hp, maxHp: hp,
      propHp, maxPropHp: propHp,
      speed: sp.speed * spdMul,
      r: rVal, summonedHalf: false,
      phase: rng() * Math.PI * 2,
      swaySpeed: (mo.sway || 2.2) * rand(0.9, 1.1),
      amp: (mo.amp || 6) * rand(0.85, 1.15),
      wingSpeed: (mo.wing == null ? 28 : mo.wing),
      wingPhase: rng() * Math.PI * 2,
      bob: mo.bob || 2.0,
      bank: mo.bank || 0.08,
      facing: 1, vx: 0,
      trail: mo.trail ? [] : null, trailT: 0,
      slowT: 0, slowV: 0, vulnT: 0, vulnV: 1, poisonT: 0, poisonDps: 0,
      stunT: 0, rootT: 0, introSlowT,
      hitstopT: 0, whiteFlashT: 0, squashT: 0,
      actT: (sp.cadence || sp.webCd || 2.4) * rand(0.75, 1.1),
      previewing: false, previewCol: col,
      revealed: !sp.hidden,
      trappedByPad: false,
      spawnPop: 1, dead: false,
    };
    S.mosquitos.push(m);
    window.SY.addFx('ring', cx, L.combat.y + 16, { color: sp.laneColor === 'yellow' ? '#FFD447' : '#FF7B72', dur: 0.35, r: 22 });
    return m;
  }

  function pestInCols(m, cols) {
    return m.occupyCols.some(c => cols.includes(c));
  }

  function coverMul(m) {
    for (const k in S.obstacles) {
      if (m.occupyCols.includes((+k) % COLS)) return 0.5;
    }
    return 1;
  }
  window.SY.coverMul = coverMul;

  function kill(m, killerTier = 1) {
    if (m.dead) return;
    m.dead = true;
    S.kills += 1;
    S.combo += 1;
    S.comboT = D.RULES.hitFeedback.comboWindowSec;
    S.maxCombo = Math.max(S.maxCombo, S.combo);
    S.lastKill = { x: m.x, y: m.y, sp: m.sp, r: m.r };

    const coins = m.sp.killCoins || 1;
    window.SY.spawnFlyCoins(m.x, m.y, coins);
    window.SY.addFloat(m.x, m.y - 18, '+' + coins + (S.combo >= 3 ? (' 连电x' + S.combo + '!') : ''), S.combo >= 5 ? '#7CF2FF' : '#FFE08A');
    window.SY.addFx('sparks', m.x, m.y, { color: '#FFE08A', accent: m.sp.accent, dur: 0.42, r: m.r * 1.4 });
    if (A()) {
      A().playZap(killerTier, true);
      if (S.combo >= 2) A().playCombo(S.combo);
    }

    // 纽扣电池盗电蚊：击杀必掉一块免费高能电池直入独立能源舱!
    if (m.sp.dropAux === 'battery') {
      const bat = window.SY.makeAux('battery');
      let slot = window.SY.placeInEnergy ? window.SY.placeInEnergy(bat) : -1;
      if (slot < 0) slot = window.SY.placeInStash(bat);
      if (slot >= 0) {
        window.SY.addFloat(m.x, m.y - 36, '⚡能源舱 +1电池!', '#00E1FF');
      } else {
        window.SY.spawnFlyCoins(m.x, m.y, 3);
        window.SY.addFloat(m.x, m.y - 36, '能源舱满折算 +3金', '#00E1FF');
      }
    }
  }

  // ---------- 减法破防公式 + 外挂护具旋转弹飞 + 局部微顿帧（REQ-D2 / REQ-D3 / RED-D3） ----------
  function hitMosquito(m, toolAtk, opts = {}) {
    if (!m || m.dead) return;
    let d;
    if (opts.isDirectDmg) {
      d = toolAtk;
    } else {
      const armor = opts.bypassArmor ? 0 : (m.sp.armor || 0);
      d = Math.max(1, D.RULES.subtractiveConstC + toolAtk - armor);
      if (m.sp.hidden && !m.revealed) d *= 0.5;
      if (m.vulnT > 0) d *= m.vulnV;
      if (!opts.ignoreCover) d *= coverMul(m);
    }

    let heavy = !!opts.isHeavy;
    if (m.propHp > 0 && !opts.ignoreProp) {
      let pd = d;
      if (!opts.bypassArmor && m.sp.propReduceLow) {
        pd *= (1 - m.sp.propReduceLow);
        if (A()) A().playArmorClink();
      }
      if (m.propHp > pd) {
        m.propHp -= pd;
        d = 0;
      } else {
        const overflow = pd - m.propHp;
        m.propHp = 0;
        d = overflow;
        heavy = true;
        // 外挂物带角速度高抛旋转弹飞 350ms!
        S.flyProps.push({
          propId: m.sp.propId,
          x: m.x, y: m.y - 4,
          vx: (rng() < 0.5 ? -1 : 1) * (95 + rng() * 65),
          vy: -215 - rng() * 55,
          rot: 0, vrot: (rng() < 0.5 ? -1 : 1) * 15,
          s: m.r * 1.15, t: 0, dur: 0.36,
        });
        S.combatShake = Math.max(S.combatShake, 3.2);
        window.SY.addFloat(m.x, m.y - 24, m.sp.propId === 'soap_bubble' ? '破泡!' : '破盾!', '#7CF2FF');
        if (A()) A().playPropBreak(m.sp.propId);
      }
    }

    m.hp -= d;
    m.whiteFlashT = D.RULES.hitFeedback.flashSec;
    m.squashT = 0.14;
    // 严格局部顿帧：仅冻结受击害虫实例，绝不锁全局 dt 或玩家拖拽!（EVAL-11）
    m.hitstopT = Math.max(m.hitstopT, heavy ? D.RULES.hitFeedback.heavyStopSec : D.RULES.hitFeedback.lightStopSec);
    if (heavy) S.combatShake = Math.max(S.combatShake, 2.8);
    if (opts.stunSec) m.stunT = Math.max(m.stunT, opts.stunSec);
    if (opts.knockPct) {
      const spanH = bloodY - (L.combat.y + 20);
      m.y = Math.max(L.combat.y + 20, m.y - spanH * opts.knockPct);
    }

    if (m.hp <= 0) kill(m, opts.tier || 1);
    else if (!opts.silentZap && A()) A().playZap(opts.tier || 1, false);
  }

  // ---------- 跨屏吐网软控与双格大塔状态完整性（RED-D2 / REQ-D5 / EVAL-09） ----------
  function launchSpiderWeb(spider) {
    const cands = window.SY.allBoardTools().filter(t => t.cat === 'tool' && !t.jammed);
    if (!cands.length) return;
    const target = cands[Math.floor(rng() * cands.length)];
    const tp = cellCenterOf(target);
    S.webShots.push({
      sx: spider.x, sy: spider.y, tx: tp.x, ty: tp.y,
      target, t: 0, dur: 0.45,
    });
  }

  function applyWebToTower(target) {
    if (!target) return false;
    // 确认该塔仍在棋盘上
    const stillOnBoard = window.SY.allBoardTools().includes(target);
    if (!stillOnBoard) return false;
    const p = cellCenterOf(target);
    // 超载决战技期间自带高压电离霸体，100% 免疫蛛网控制!（RED-C2 / EVAL-09 ①）
    if (target.overchargeT > 0) {
      window.SY.addFx('shock', p.x, p.y, { color: '#7CF2FF', dur: 0.35, r: 46 });
      window.SY.addFloat(p.x, p.y - 18, '⚡超载霸体免控!', '#7CF2FF');
      if (A()) A().playZap(3, false);
      return false;
    }
    // 整塔顶层状态挂 jammed=true，严禁截断双格塔或清空星级/插件（RED-D2 / EVAL-09 ②）
    target.jammed = true;
    window.SY.addFx('ring', p.x, p.y, { color: '#E0D4FF', dur: 0.45, r: 36 });
    window.SY.addFloat(p.x, p.y - 16, '蛛网封锁!', '#E0D4FF');
    return true;
  }

  // ---------- 五列墙角应急高压电闸救场（REQ-D6 / RED-D3 / EVAL-12） ----------
  function triggerLaneBreakerVisual(col, stepIdx = 0) {
    S.breakers[col] = 'depleted';
    const x = laneX(col);
    window.SY.addFx('breakerBeam', x, bloodY, { col, color: '#7CF2FF', dur: 0.55 });
    S.combatShake = 6;
    if (A()) A().playBreaker(stepIdx);
    // 秒杀该列全部非首领普通与精英害虫!
    for (const other of S.mosquitos) {
      if (!other.dead && !other.sp.isBoss && other.occupyCols.includes(col)) {
        kill(other, 4);
      }
    }
  }

  function handleBreach(m) {
    if (m.sp.isBoss) {
      // 跨列大首领触线：引爆所跨列尚存的应急电闸，每枚扣 25% 最大生命 + 击退 45% + 麻痹 2s，绝不秒杀满血 Boss!（EVAL-12）
      const armedCols = m.occupyCols.filter(c => S.breakers[c] === 'armed');
      if (armedCols.length > 0) {
        armedCols.forEach((c, i) => triggerLaneBreakerVisual(c, i));
        const pctDmg = Math.round(m.maxHp * D.RULES.cornerBreakerBossHpPct * armedCols.length);
        const arenaH = bloodY - (L.combat.y + 20);
        m.propHp = 0; // 电闸直接轰碎外挂护具并对本体造破甲重创
        m.hp -= pctDmg;
        m.y = Math.max(L.combat.y + 20, m.y - arenaH * D.RULES.cornerBreakerBossKnockPct);
        m.stunT = Math.max(m.stunT, 2.0);
        m.whiteFlashT = 0.09;
        m.hitstopT = 0.08;
        window.SY.addFloat(m.x, bloodY - 38, '⚡应急电闸重创 -' + pctDmg + '!', '#7CF2FF');
        if (m.hp <= 0) kill(m, 5);
        return;
      }
      // 所跨列电闸均已耗尽：每次啃咬扣 25 防线生命并小退 15% 行程蓄力再冲
      const bite = D.RULES.bossDirectBiteDmg;
      S.life = Math.max(0, S.life - bite);
      S.lastBreach = { sp: m.sp, type: m.type, col: m.col };
      const arenaH = bloodY - (L.combat.y + 20);
      m.y = Math.max(L.combat.y + 24, m.y - arenaH * D.RULES.bossDirectRecoilPct);
      m.stunT = Math.max(m.stunT, 0.7);
      S.combatShake = 6;
      window.SY.addFloat(m.x, bloodY - 30, '首领啃咬 -' + bite, '#FF6B6B');
      return;
    }

    // 普通与精英害虫触线：若该列应急电闸尚在，0 扣血轰穿整列!
    const col = m.col;
    if (S.breakers[col] === 'armed') {
      triggerLaneBreakerVisual(col, 0);
      window.SY.addFloat(laneX(col), bloodY - 34, '⚡墙角电闸救场!', '#7CF2FF');
      return;
    }
    // 花露水清凉护盾抵挡
    if (S.lineShield > 0) {
      S.lineShield -= 1;
      m.dead = true;
      window.SY.addFx('ring', laneX(col), bloodY, { color: '#58D68D', dur: 0.4, r: 30 });
      window.SY.addFloat(laneX(col), bloodY - 24, '清凉护盾抵挡!', '#7CF29C');
      return;
    }
    m.dead = true;
    const dmg = m.sp.bite || 8;
    S.life = Math.max(0, S.life - dmg);
    S.lastBreach = { sp: m.sp, type: m.type, col };
    S.combatShake = 5;
    window.SY.addFloat(laneX(col), bloodY - 26, '-' + dmg, '#FF6B6B');
    window.SY.addFx('ring', laneX(col), bloodY, { color: '#F25F5C', dur: 0.45, r: 30 });
  }

  // ---------- 害虫帧更新 ----------
  function updateMosquito(m, dt) {
    if (m.dead) return;
    if (m.whiteFlashT > 0) m.whiteFlashT = Math.max(0, m.whiteFlashT - dt);
    if (m.squashT > 0) m.squashT = Math.max(0, m.squashT - dt * 5);
    if (m.spawnPop > 0) m.spawnPop = Math.max(0, m.spawnPop - dt * 4.5);

    // 已触达红线的害虫优先立即判定电闸救场或咬线，不因受击顿帧卡在红线上
    if (m.y >= bloodY) { handleBreach(m); return; }

    // 局部微顿帧：挨打瞬间定格受击虫体，不阻塞任何其他系统（EVAL-11）
    if (m.hitstopT > 0) {
      m.hitstopT = Math.max(0, m.hitstopT - dt);
      return;
    }

    if (m.introSlowT > 0) m.introSlowT = Math.max(0, m.introSlowT - dt);
    if (m.slowT > 0) m.slowT = Math.max(0, m.slowT - dt);
    if (m.vulnT > 0) m.vulnT = Math.max(0, m.vulnT - dt);
    if (m.stunT > 0) m.stunT = Math.max(0, m.stunT - dt);
    if (m.rootT > 0) m.rootT = Math.max(0, m.rootT - dt);
    if (m.poisonT > 0) {
      m.poisonT = Math.max(0, m.poisonT - dt);
      m.hp -= m.poisonDps * dt;
    }
    // 杀虫气雾罐持续烈焰灼烧
    for (const c of m.occupyCols) {
      if (S.sprayCols[c]) m.hp -= S.sprayCols[c].dot * dt;
    }
    if (m.sp.hidden) {
      m.revealed = S.vision.cols.includes(m.col) || (S.lit.t > 0 && S.lit.cols.includes(m.col));
    }
    if (m.hp <= 0) { kill(m, 2); return; }
    if (m.stunT > 0) return;

    // 物种特色行为
    if (m.sp.isBoss && m.sp.summonHalf && !m.summonedHalf && m.hp <= m.maxHp * 0.5) {
      m.summonedHalf = true;
      const act = (S.level && S.level.activeCols) || [0, 1, 2, 3, 4];
      for (let i = 0; i < m.sp.summonHalf; i++) {
        const sc = act[i % act.length];
        const esc = spawn('fruitfly', 0, sc);
        esc.y = Math.max(emergeY, m.y - 18 - (i % 3) * 14);
      }
      window.SY.addFloat(m.x, m.y - 34, '蚊王半血召唤果蝇群!', '#FF6B6B');
    }
    if ((m.sp.behavior === 'shift' || m.sp.behavior === 'zdash') && m.rootT <= 0 && m.y >= emergeY) {
      m.actT -= dt;
      if (m.actT <= 0.55 && !m.previewing) {
        m.previewing = true;
        const act = (S.level && S.level.activeCols) || [0, 1, 2, 3, 4];
        const neighbors = act.filter(c => Math.abs(c - m.col) === 1);
        m.previewCol = neighbors.length ? neighbors[Math.floor(rng() * neighbors.length)] : m.col;
      }
      if (m.actT <= 0) {
        m.col = m.previewCol;
        m.occupyCols = [m.col];
        m.previewing = false;
        m.actT = m.sp.cadence || 2.2;
      }
    } else if (m.sp.behavior === 'web_shot') {
      m.actT -= dt;
      if (m.actT <= 0) {
        m.actT = m.sp.webCd || 8.5;
        launchSpiderWeb(m);
      }
    }

    // 地面强力粘蚊板拦截（肥皂泡浮空蚊带泡时与高空飞蛾免疫地面粘板）
    const immunePad = m.sp.airborne && (m.sp.propId !== 'soap_bubble' || m.propHp > 0);
    if (!immunePad && !m.trappedByPad && !m.sp.isBoss && m.y >= bloodY - 58) {
      const trap = S.laneTraps[m.col];
      if (trap && trap.left > 0) {
        trap.left -= 1;
        m.trappedByPad = true;
        m.rootT = Math.max(m.rootT, trap.rootSec || 4.0);
        window.SY.addFloat(m.x, m.y - 16, '粘住定身!', '#FFD447');
        if (trap.left <= 0) {
          delete S.laneTraps[m.col];
          window.SY.addFloat(laneX(m.col), bloodY - 40, '粘满卷走', '#FFD447');
        }
      }
    }

    const bubbleSlowImmune = m.sp.propId === 'soap_bubble' && m.propHp > 0;
    const slowMul = m.rootT > 0 ? 0 : ((m.slowT > 0 && !bubbleSlowImmune) ? (1 - m.slowV) : 1);
    const introMul = m.introSlowT > 0 ? 0.45 : 1;
    const dashMul = (m.sp.behavior === 'zdash' && m.previewing) ? 1.35 : 1;
    m.prevX = m.x;
    m.y += m.speed * slowMul * introMul * dashMul * dt;

    const targetX = pestCenterX(m.col, m.crossCols);
    m.baseX += (targetX - m.baseX) * Math.min(1, dt * 5);
    m.x = m.baseX + Math.sin(S.time * m.swaySpeed + m.phase) * (m.rootT > 0 ? 1.5 : m.amp);
    m.vx = dt > 0 ? (m.x - m.prevX) / dt : 0;
    if (m.vx > 10) m.facing = 1; else if (m.vx < -10) m.facing = -1;
    m.wingPhase += dt * Math.max(10, m.wingSpeed);

    if (m.trail) {
      m.trailT -= dt;
      if (m.trailT <= 0) {
        m.trailT = 0.05;
        m.trail.push({ x: m.x, y: m.y });
        if (m.trail.length > 5) m.trail.shift();
      }
    }

    if (m.y >= bloodY) handleBreach(m);
  }

  // ---------- 器具索敌、零碎裂休眠与超载决战技（RED-B1 / REQ-C1） ----------
  function rangeCols(it, overrideRange) {
    let lvl = overrideRange || it.def.range;
    if (!overrideRange) {
      if (it.plugin === 'spread') lvl = lvl === 'col' ? 'three' : 'all';
      else if (it.plugin === 'focus') lvl = lvl === 'all' ? 'three' : 'col';
    }
    const c = it.col;
    const base = lvl === 'col' ? [c] : lvl === 'three' ? [c - 1, c, c + 1] : [0, 1, 2, 3, 4];
    return base.filter(v => v >= 0 && v < COLS);
  }

  function targetable(m) {
    if (m.dead) return false;
    if (m.y < emergeY) return false; // 强制完整露头才允许被瞄准和打中!（RED-D4）
    if (m.sp.hidden && !m.revealed) return false;
    return true;
  }

  function bolt(from, m, color, width = 2.4) {
    S.effects.push({ kind: 'bolt', x1: from.x, y1: from.y, x2: m.x, y2: m.y, t: 0, dur: 0.16, color, width });
  }

  function triggerOvercharge(it) {
    it.sp = 0;
    it.star = Math.min(D.RULES.maxStar, (it.star || 0) + 1);
    it.jammed = false;
    it.overchargeT = D.RULES.overchargeDurSec;
    const oc = it.def.overcharge || { name: '高压超载', dmg: 50, range: 'all', stun: 1.2 };
    const cols = rangeCols(it, oc.range);
    const from = cellCenterOf(it);

    // T5 白昼净空：净化全盘异常格并秒杀非首领怪
    if (oc.executeNonBoss) {
      S.wet = {}; S.blocks = {};
      window.SY.allBoardTools().forEach(t => { t.jammed = false; });
    } else {
      window.SY.allBoardTools().forEach(t => { if (cols.includes(t.col)) t.jammed = false; });
    }

    S.mosquitos.forEach(m => {
      if (m.dead || !pestInCols(m, cols)) return;
      if (oc.executeNonBoss && !m.sp.isBoss) {
        bolt(from, m, '#FF66C4', 4);
        kill(m, 5);
      } else {
        bolt(from, m, '#7CF2FF', 3.6);
        hitMosquito(m, oc.dmg * (1 + it.star * D.RULES.starAtkBonus), {
          isDirectDmg: true, bypassArmor: true, ignoreCover: true, isHeavy: true,
          tier: it.tier, stunSec: oc.stun || 1.2, knockPct: oc.knock || 0, silentZap: true,
        });
      }
    });

    window.SY.addFx('wave', from.x, from.y, { color: it.tier === 5 ? '#FF66C4' : '#7CF2FF', dur: 0.65, cols });
    window.SY.addFx('shock', from.x, from.y, { color: '#FFE08A', dur: 0.6, r: 130 });
    S.combatShake = 7;
    window.SY.addFloat(from.x, from.y - 26, '★' + it.star + ' ' + oc.name + '!', '#7CF2FF');
    if (A()) A().playOvercharge();
  }

  function feedTower(it, spGain, bonusStars = 0) {
    if (!it || !it.permanent) return;
    if (bonusStars > 1) it.star = Math.min(D.RULES.maxStar, (it.star || 0) + (bonusStars - 1));
    it.sp = Math.min(it.spMax, (it.sp || 0) + spGain);
    const p = cellCenterOf(it);
    if (it.sp >= it.spMax) {
      triggerOvercharge(it);
    } else {
      window.SY.addFx('ring', p.x, p.y, { color: '#C9A6FF', dur: 0.4, r: 34 });
      window.SY.addFloat(p.x, p.y - 18, '充能 +' + spGain + ' (' + Math.floor(it.sp) + '/' + it.spMax + ')', '#C9A6FF');
      if (A()) A().playMerge(2);
    }
  }

  // 零碎裂消耗：T1~T2 归零进 dormant 留格不碎；T3~T5 常驻无限开火并攒 SP（RED-B1 / EVAL-05）
  function afterToolFired(it) {
    it.recoilT = 0.09;
    if (it.permanent) {
      it.sp = (it.sp || 0) + 1.0;
      if (it.sp >= it.spMax) triggerOvercharge(it);
      return;
    }
    if (it.noDrainT > 0) return; // 2/3阶快充/核能电池赋予期间免耗电!
    it.uses = Math.max(0, it.uses - 1);
    if (it.uses <= 0) {
      it.dormant = true;
      const p = cellCenterOf(it);
      window.SY.addFx('ring', p.x, p.y, { color: '#9AA8B8', dur: 0.4, r: 26 });
      window.SY.addFloat(p.x, p.y - 14, '空电休眠·可合并/装电池', '#C7D3E5');
    }
  }

  function effectiveToolAtk(it) {
    const pt = it.plugTier || 1;
    const plugMul = it.plugin === 'focus' ? (pt >= 2 ? D.AUX.plug_focus2.dmgMul : D.AUX.plug_focus.dmgMul)
      : it.plugin === 'spread' ? (pt >= 2 ? D.AUX.plug_spread2.dmgMul : D.AUX.plug_spread.dmgMul) : 1;
    const starMul = 1 + (it.star || 0) * D.RULES.starAtkBonus;
    const rainMul = S.rain.on ? 1.1 : 1;
    const overMul = it.overchargeT > 0 ? 1.25 : 1;
    return (it.def.dmg || 0) * plugMul * starMul * rainMul * overMul;
  }

  function spawnOrb(x, y, vx, vy, dmg, opts = {}) {
    S.bullets.push(Object.assign({
      kind: 'orb', x, y, vx, vy, dmg, r: opts.r || 7,
      tier: opts.tier || 1, bypassArmor: !!opts.bypassArmor, bypassPropHalf: !!opts.bypassPropHalf,
      isHeavy: !!opts.isHeavy, color: opts.color || '#FFE08A',
      slow: opts.slow || 0, slowT: opts.slowT || 0, vuln: opts.vuln || 1, vulnT: opts.vulnT || 0,
      poison: opts.poison || 0, poisonT: opts.poisonT || 0,
      pierce: opts.pierce || 1, hitIds: new Set(),
    }, opts));
  }

  function fireOutput(it, cols) {
    const cands = S.mosquitos.filter(m => !m.dead && pestInCols(m, cols) && targetable(m)).sort((a, b) => b.y - a.y);
    if (!cands.length) return null;
    const def = it.def;
    const atk = effectiveToolAtk(it);
    const scale = atk / Math.max(1, def.dmg || 1);
    const spd = def.bulletSpeed || 145;
    const mx = laneX(it.col), my = bloodY - 4;
    const pat = (it.surgeFanT > 0 && it.tier <= 2) ? 'fan3'
      : (it.plugin === 'spread' && it.tier <= 2) ? ((it.plugTier || 1) >= 2 ? 'fan5_burst' : 'fan3')
      : (def.pattern || 'single');
    const colMain = it.tier === 5 ? '#FF66C4' : (it.overchargeT > 0 ? '#7CF2FF' : (it.tier >= 3 ? '#7CF2FF' : '#FFE08A'));
    const common = {
      tier: it.tier, bypassArmor: !!def.high, bypassPropHalf: !!def.bypassPropHalf,
      isHeavy: it.tier >= 3, color: colMain,
      slow: def.slow || 0, slowT: def.slowT || 0, vuln: def.vuln || 1, vulnT: def.vulnT || 0,
      poison: def.poison || 0, poisonT: def.poisonT || 0,
    };

    if (pat === 'single') {
      spawnOrb(mx, my, 0, -spd, atk, Object.assign({ r: 7 }, common));
    } else if (pat === 'y_split') {
      spawnOrb(mx, my, 0, -spd, atk, Object.assign({ r: 8.5 }, common));
      const sub = (def.subDmg || 8) * scale;
      spawnOrb(mx - 6, my, -32, -spd * 0.96, sub, Object.assign({ r: 5.5, color: '#7CF2FF' }, common));
      spawnOrb(mx + 6, my, 32, -spd * 0.96, sub, Object.assign({ r: 5.5, color: '#7CF2FF' }, common));
    } else if (pat === 'fan3') {
      const side = (def.sideDmg || 13) * scale;
      [-1, 0, 1].forEach(dc => {
        const tc = it.col + dc;
        if (tc < 0 || tc >= COLS) return;
        const tx = laneX(tc), dy = Math.max(120, my - (cands[0] ? cands[0].y : 180));
        const dx = tx - mx;
        const len = Math.hypot(dx, dy);
        spawnOrb(mx, my, (dx / len) * spd, -(dy / len) * spd, dc === 0 ? atk : side, Object.assign({ r: dc === 0 ? 9.5 : 7.5 }, common));
      });
    } else {
      // fan5_burst (T4) & skynet5 (T5)：正前双连穿透弹 + 五道广角齐射!
      const side = (def.sideDmg || 18) * scale;
      const act = (S.level && S.level.activeCols) || [0, 1, 2, 3, 4];
      spawnOrb(mx - 7, my, 0, -spd, atk, Object.assign({ r: 9.5, pierce: 2 }, common));
      spawnOrb(mx + 7, my - 10, 0, -spd, atk, Object.assign({ r: 9.5, pierce: 2 }, common));
      act.forEach(tc => {
        if (tc === it.col) return;
        const tx = laneX(tc), dy = 185, dx = tx - mx, len = Math.hypot(dx, dy);
        spawnOrb(mx, my, (dx / len) * spd, -(dy / len) * spd, side, Object.assign({ r: 7.5 }, common));
      });
    }
    window.SY.addFx('ring', mx, my, { color: colMain, dur: 0.22, r: 14 });
    return def.cd || 1.5;
  }

  function fireControl(it, cols) {
    const cands = S.mosquitos.filter(m => !m.dead && pestInCols(m, cols) && targetable(m));
    if (!cands.length) return null;
    const def = it.def;
    const atk = effectiveToolAtk(it);
    const spd = def.bulletSpeed || 125;
    const mx = laneX(it.col), my = bloodY - 4;
    const pat = def.pattern || 'wave1';
    const baseWave = {
      kind: 'waveBullet', x: mx, y: my, vx: 0, vy: -spd, dmg: atk,
      tier: it.tier, bypassArmor: !!def.high, color: '#58D68D',
      slow: def.slow || 0.4, slowT: def.slowT || 2.5,
      vuln: def.vuln || 1, vulnT: def.vulnT || 0,
      poison: def.poison || 0, poisonT: def.poisonT || 0,
      knockPx: def.knockPx || 0, hitIds: new Set(),
    };

    if (pat === 'wave1') {
      S.bullets.push(Object.assign({}, baseWave, { w: 46, h: 16 }));
    } else if (pat === 'wave2') {
      S.bullets.push(Object.assign({}, baseWave, { vx: -26, w: 54, h: 18 }));
      S.bullets.push(Object.assign({}, baseWave, { vx: 26, w: 54, h: 18 }));
    } else if (pat === 'wave3') {
      S.bullets.push(Object.assign({}, baseWave, { w: 205, h: 22 }));
    } else {
      // wave5：全五通道环形声波横扫!
      S.bullets.push(Object.assign({}, baseWave, { x: L.combat.x + L.combat.w / 2, w: L.combat.w - 16, h: 26, color: '#34D399' }));
    }
    window.SY.addFx('ring', mx, my, { color: '#58D68D', dur: 0.25, r: 16 });
    return def.cd || 1.7;
  }

  function updateBullets(dt) {
    for (const b of S.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < L.combat.y + 4 || b.x < L.combat.x - 40 || b.x > L.combat.x + L.combat.w + 40) {
        b.dead = true;
        continue;
      }
      for (const m of S.mosquitos) {
        if (m.dead || b.hitIds.has(m.id)) continue;
        if (m.y < emergeY) continue; // 严禁在蚊子完整露头前命中!（RED-D4）
        if (m.sp.hidden && !m.revealed) continue;

        let hit = false;
        if (b.kind === 'waveBullet') {
          hit = Math.abs(m.x - b.x) <= (b.w / 2 + m.r * 0.7) && Math.abs(m.y - b.y) <= (b.h / 2 + m.r * 0.7);
        } else {
          hit = Math.hypot(m.x - b.x, m.y - b.y) <= (b.r + m.r * 0.85);
        }
        if (!hit) continue;

        b.hitIds.add(m.id);
        if (b.slow) { m.slowT = Math.max(m.slowT, b.slowT); m.slowV = Math.max(m.slowV, b.slow); }
        if (b.vuln && b.vuln > 1) { m.vulnT = Math.max(m.vulnT, b.vulnT); m.vulnV = Math.max(m.vulnV, b.vuln); }
        if (b.poison) { m.poisonT = Math.max(m.poisonT, b.poisonT); m.poisonDps = Math.max(m.poisonDps, b.poison); }
        if (b.knockPx && !m.sp.isBoss) m.y = Math.max(emergeY, m.y - b.knockPx);

        hitMosquito(m, b.dmg, {
          bypassArmor: b.bypassArmor || b.bypassPropHalf,
          isHeavy: b.isHeavy, tier: b.tier,
          silentZap: b.kind === 'waveBullet',
        });
        window.SY.addFx('ring', b.kind === 'waveBullet' ? m.x : b.x, b.kind === 'waveBullet' ? m.y : b.y, { color: b.color, dur: 0.22, r: 16 });

        if (b.kind === 'orb') {
          b.pierce -= 1;
          if (b.pierce <= 0) { b.dead = true; break; }
        }
      }
    }
    S.bullets = S.bullets.filter(b => !b.dead);
  }

  function fireDevice(it, cols) {
    const kind = it.def.kind;
    const cc = cellCenterOf(it);
    if (kind === 'vision') {
      const hid = S.mosquitos.filter(m => !m.dead && pestInCols(m, cols) && m.sp.hidden);
      if (!hid.length) return null;
      hid.forEach(m => { m.revealed = true; m.vulnT = Math.max(m.vulnT, 2.5); m.vulnV = Math.max(m.vulnV, 1.2); });
      window.SY.addFx('scan', cc.x, cc.y, { dur: 0.45, cols });
      return 3.2;
    }
    if (kind === 'dry') {
      let cleared = 0;
      for (const k in S.wet) { if (cols.includes((+k) % COLS)) { delete S.wet[k]; cleared++; } }
      if (cleared > 0) {
        window.SY.addFx('wave', cc.x, cc.y, { color: '#9FD8FF', dur: 0.4, cols });
        return it.def.cd || 2.0;
      }
    }
    if (kind === 'smash') {
      let bestIdx = -1, bestRow = -1;
      for (const k in S.obstacles) {
        const i = +k;
        if (!cols.includes(i % COLS)) continue;
        if (Math.floor(i / COLS) > bestRow) { bestRow = Math.floor(i / COLS); bestIdx = i; }
      }
      if (bestIdx >= 0) {
        const d = Math.round(it.def.dmg * (1 + (it.star || 0) * 0.15));
        S.obstacles[bestIdx] -= d;
        const p = cellCenterIdx(bestIdx);
        window.SY.addFx('burst', p.x, p.y, { color: '#FFB37A', dur: 0.35, r: 24 });
        window.SY.addFloat(p.x, p.y - 12, '-' + d, '#FFB37A');
        if (S.obstacles[bestIdx] <= 0) { delete S.obstacles[bestIdx]; window.SY.addFloat(p.x, p.y - 2, '破除!', '#FFE08A'); }
        S.combatShake = 3;
        return it.def.cd || 1.6;
      }
    }
    // 无湿格/障碍可处理时，自动支援重击射界内害虫（绝不闲置浪费!）
    const m = S.mosquitos.filter(x => !x.dead && pestInCols(x, cols) && targetable(x)).sort((a, b) => b.y - a.y)[0];
    if (!m) return null;
    hitMosquito(m, effectiveToolAtk(it), { bypassArmor: true, isHeavy: it.tier >= 2, tier: it.tier });
    bolt(cc, m, '#C9A6FF', 2.4);
    return it.def.cd || 1.8;
  }

  function tickTool(it, dt) {
    if (it.deployAnim > 0) it.deployAnim = Math.max(0, it.deployAnim - dt);
    if (it.recoilT > 0) it.recoilT = Math.max(0, it.recoilT - dt);
    if (it.hasteT > 0) it.hasteT = Math.max(0, it.hasteT - dt);
    if (it.noDrainT > 0) it.noDrainT = Math.max(0, it.noDrainT - dt);
    if (it.surgeFanT > 0) it.surgeFanT = Math.max(0, it.surgeFanT - dt);
    if (it.overchargeT > 0) it.overchargeT = Math.max(0, it.overchargeT - dt);

    if (it.jammed || it.dormant) return;

    // 持续型低阶夜视镜：额度耗尽进空电休眠留格，绝不销毁!（RED-B1）
    if (it.persistent && !it.permanent) {
      if (!window.SY.colHasCharger(it.col)) {
        it.quota -= dt;
        if (it.quota <= 0) {
          it.quota = 0;
          it.dormant = true;
          const p = cellCenterOf(it);
          window.SY.addFloat(p.x, p.y - 12, '夜视休眠·可合并/充电', '#C9A6FF');
          return;
        }
      }
    }

    const hasCharger = window.SY.colHasCharger(it.col);
    const speedMul = (it.hasteT > 0 ? 2.0 : 1.0)
      * (it.overchargeT > 0 ? 2.2 : 1.0)
      * (hasCharger && it.permanent ? (1 + D.RULES.chargerSpeedBonus) : 1.0);

    it.cd -= dt * speedMul;
    if (it.cd > 0) return;

    const cols = rangeCols(it);
    const nextCd = it.line === 'device' ? fireDevice(it, cols)
      : it.line === 'control' ? fireControl(it, cols)
      : fireOutput(it, cols);
    if (nextCd == null) return;

    afterToolFired(it);
    it.cd = nextCd;
  }

  // ∞ 永久稳压充电桩：定期唤醒同列休眠低阶件，并每 12s 给同列常驻塔赠 +6 SP（REQ-C2）
  function tickCharger(it, dt) {
    it.timer = (it.timer == null ? 4.0 : it.timer) - dt;
    if (it.timer > 0) return;
    it.timer = D.RULES.chargerAutoSpPeriod;
    const pc = cellCenterOf(it);
    for (let r = 0; r < ROWS; r++) {
      const g = window.SY.cellItem(r, it.col);
      if (!g || g.cat !== 'tool' || g.row !== r) continue;
      if (g.permanent) {
        feedTower(g, D.RULES.chargerAutoSpGain);
        bolt(pc, cellCenterOf(g), '#FFC857', 2.0);
      } else if (g.dormant) {
        g.dormant = false;
        if (g.persistent) g.quota = Math.min(g.maxQuota, 12);
        else g.uses = Math.min(g.maxUses, 4);
        bolt(pc, cellCenterOf(g), '#FFE08A', 1.8);
      }
    }
  }

  function shockLanes(cols, dmg) {
    S.mosquitos.forEach(m => {
      if (!m.dead && pestInCols(m, cols)) {
        hitMosquito(m, dmg, { isDirectDmg: true, bypassArmor: true, ignoreCover: true, tier: 2, silentZap: true });
      }
    });
  }

  function sprayLane(col, burstDmg) {
    S.mosquitos.forEach(m => {
      if (!m.dead && m.occupyCols.includes(col)) {
        hitMosquito(m, burstDmg, { isDirectDmg: true, bypassArmor: true, ignoreCover: true, isHeavy: true, tier: 3, silentZap: true });
      }
    });
  }

  function update(dt) {
    for (let i = 0; i < ROWS * COLS; i++) {
      const it = S.grid[i];
      if (!it || it.ref) continue;
      if (it.cat === 'tool') tickTool(it, dt);
      else if (it.cat === 'aux' && it.key === 'charger') tickCharger(it, dt);
    }

    // 跨屏蛛网弹道飞行
    for (const ws of S.webShots) {
      ws.t += dt;
      if (ws.t >= ws.dur && !ws.done) {
        ws.done = true;
        applyWebToTower(ws.target);
      }
    }
    S.webShots = S.webShots.filter(w => !w.done);

    updateBullets(dt);

    let dangerCount = 0;
    for (const m of S.mosquitos) {
      updateMosquito(m, dt);
      if (!m.dead && m.y >= bloodY - 75) dangerCount += (1 - (bloodY - m.y) / 75);
    }
    S.mosquitos = S.mosquitos.filter(m => !m.dead);
    if (A()) A().updateBuzz(dangerCount);
  }

  window.SY.combat = {
    spawn, update, hitMosquito, kill, feedTower, triggerOvercharge,
    applyWebToTower, shockLanes, sprayLane, rangeCols,
  };
})();
