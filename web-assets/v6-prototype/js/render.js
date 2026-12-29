// 守夜工作台 v6.0 阶段一 · 亮调高对比战斗渲染 / 三级拖拽高亮 / 阶梯永驻与应急电闸视觉
window.SY = window.SY || {};
(function () {
  const D = window.SY_DATA, A = window.SY_ART;
  const S = window.SY.S, L = window.SY.LAYOUT;
  const W = 390, H = 844, COLS = D.COLS, ROWS = D.ROWS;
  const bloodY = window.SY.bloodY;
  const FONT = '-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';

  function text(c, s, x, y, size, color, align = 'left', stroke = 0, weight = 800) {
    c.save();
    c.font = `${weight} ${size}px ${FONT}`;
    c.textAlign = align; c.textBaseline = 'middle';
    if (stroke) {
      c.lineJoin = 'round'; c.lineWidth = stroke;
      c.strokeStyle = 'rgba(10,16,28,.88)';
      c.strokeText(s, x, y);
    }
    c.fillStyle = color;
    c.fillText(s, x, y);
    c.restore();
  }
  function capsule(c, x, y, w, h, fill, stroke, lw = 1.5) {
    A.rr(c, x, y, w, h, Math.min(14, h / 2));
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  function vg(c, y, h, top, bot) { return A.vgrad(c, y, h, top, bot); }

  // 浅暖亮色台面底图（明度 L = 72~82，彻底告别黑底看不清黑蚊子，RED-D1 / EVAL-10）
  const SCENE_LIGHT_BG = {
    day: ['#D5E9F7', '#EADBC2', '#DEC9A6'],
    night: ['#BAC8DC', '#CED7E4', '#C2CCD9'],
    rain: ['#BDD1D8', '#D3E0DE', '#C3D3D1'],
    store: ['#E2D7C7', '#D6C7B2', '#C8B79E'],
  };

  function drawCombat(c) {
    const b = L.combat;
    const sc = S.level ? S.level.scene : 'day';
    const pal = SCENE_LIGHT_BG[sc] || SCENE_LIGHT_BG.day;

    c.save();
    if (S.combatShake > 0.2) {
      c.translate(Math.sin(S.time * 75) * S.combatShake * 0.5, Math.cos(S.time * 88) * S.combatShake * 0.5);
    }
    A.rr(c, b.x, b.y, b.w, b.h, 16);
    c.save();
    c.clip();

    // 亮调微缩台面与木纹/砖纹细节
    const g = c.createLinearGradient(0, b.y, 0, b.y + b.h);
    g.addColorStop(0, pal[0]); g.addColorStop(0.55, pal[1]); g.addColorStop(1, pal[2]);
    c.fillStyle = g; c.fillRect(b.x, b.y, b.w, b.h);

    c.strokeStyle = 'rgba(110,88,62,.10)'; c.lineWidth = 1;
    for (let y = b.y + 44; y < bloodY; y += 38) {
      c.beginPath(); c.moveTo(b.x, y); c.lineTo(b.x + b.w, y); c.stroke();
    }

    const lw = b.w / COLS;
    // 暗夜关柔和月影纱幕（保持底图 L>=65 可辨识，照亮列绽放暖白光柱）
    if (S.level && S.level.dark) {
      for (let col = 0; col < COLS; col++) {
        const lit = S.vision.cols.includes(col) || (S.lit.t > 0 && S.lit.cols.includes(col));
        c.fillStyle = lit ? 'rgba(255,248,225,.38)' : 'rgba(34,48,74,.20)';
        c.fillRect(b.x + col * lw, b.y, lw, b.h);
        if (lit) text(c, '夜视锁定', b.x + (col + 0.5) * lw, b.y + 28, 9.5, '#5B3CC4', 'center', 0, 800);
      }
    }

    // 拖拽射界列光轨高亮（REQ-B1）
    if (S.drag) {
      const cols = getPreviewCols();
      cols.forEach(col => {
        c.fillStyle = 'rgba(255,212,71,.22)';
        c.fillRect(b.x + col * lw + 2, b.y, lw - 4, bloodY - b.y);
      });
    }

    // 障碍掩体列斜纹提示 + 杀虫气雾烈焰列
    for (let col = 0; col < COLS; col++) {
      let hasObs = false;
      for (const k in S.obstacles) if ((+k) % COLS === col) hasObs = true;
      if (hasObs) {
        c.fillStyle = 'rgba(217,119,36,.13)';
        c.fillRect(b.x + col * lw + 2, b.y, lw - 4, bloodY - b.y);
        text(c, '掩体减伤', b.x + (col + 0.5) * lw, b.y + 15, 9, '#9A4D08', 'center', 0, 800);
      }
      if (S.sprayCols[col]) {
        const fg = c.createLinearGradient(0, b.y, 0, bloodY);
        fg.addColorStop(0, 'rgba(255,90,54,.15)');
        fg.addColorStop(1, 'rgba(255,140,66,.48)');
        c.fillStyle = fg;
        c.fillRect(b.x + col * lw + 3, b.y, lw - 6, bloodY - b.y);
      }
    }

    // 五列分隔线 + 未开放通道纱窗遮罩（第1关仅中道开启，随关逐道拉开）
    const actCols = (S.level && S.level.activeCols) || [0, 1, 2, 3, 4];
    for (let col = 0; col < COLS; col++) {
      if (!actCols.includes(col)) {
        const cx0 = b.x + col * lw;
        c.fillStyle = 'rgba(26,38,58,.46)';
        c.fillRect(cx0, b.y, lw, b.h);
        c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 1;
        for (let yy = b.y + 12; yy < b.y + b.h; yy += 18) {
          c.beginPath(); c.moveTo(cx0 + 4, yy); c.lineTo(cx0 + lw - 4, yy - 10); c.stroke();
        }
        text(c, '纱窗', cx0 + lw / 2, b.y + b.h * 0.46, 10, 'rgba(226,232,240,.55)', 'center', 0, 700);
        text(c, '未开道', cx0 + lw / 2, b.y + b.h * 0.53, 8.5, 'rgba(148,163,184,.55)', 'center', 0, 600);
      }
    }
    c.strokeStyle = 'rgba(55,68,88,.22)'; c.lineWidth = 1;
    for (let i = 1; i < COLS; i++) {
      const x = b.x + i * lw;
      c.beginPath(); c.moveTo(x, b.y + 6); c.lineTo(x, b.y + b.h - 6); c.stroke();
    }

    // 顶部露头开火线（蚊子完整飞过此线后才允许被瞄准和命中，RED-D4）
    const emY = window.SY.emergeY || (b.y + 48);
    c.save();
    c.strokeStyle = 'rgba(71,85,105,.25)'; c.lineWidth = 1.2; c.setLineDash([4, 5]);
    c.beginPath(); c.moveTo(b.x + 8, emY); c.lineTo(b.x + b.w - 8, emY); c.stroke();
    c.setLineDash([]);
    text(c, '露头开火线', b.x + b.w - 10, emY - 8, 8, 'rgba(71,85,105,.6)', 'right', 0, 700);
    c.restore();

    // 波次前 3.0s 红/黄双色动态流光路径预警线（地面红线 / 空降黄线，REQ-D1）
    drawPathPreviewLines(c, b);

    // 地面强力粘蚊板可视化
    for (const colStr in S.laneTraps) {
      const col = +colStr, trap = S.laneTraps[col];
      const tx = window.SY.laneX(col), ty = bloodY - 34;
      A.rr(c, tx - 26, ty - 11, 52, 22, 6);
      c.fillStyle = '#FFD447'; c.fill();
      c.strokeStyle = '#8C5808'; c.lineWidth = 1.6; c.stroke();
      text(c, '粘板×' + trap.left, tx, ty, 9.5, '#3A2200', 'center', 0, 800);
    }

    // 吸血防线红线 + 花露水清凉护盾
    const hpPct = Math.max(0, Math.min(1, S.life / S.lifeMax));
    const lx = b.x + 12, lineW = b.w - 24;
    c.strokeStyle = 'rgba(220,60,55,.28)'; c.lineWidth = 3; c.setLineDash([6, 5]);
    c.beginPath(); c.moveTo(lx, bloodY); c.lineTo(lx + lineW, bloodY); c.stroke();
    c.setLineDash([]);
    if (hpPct > 0) {
      c.strokeStyle = S.lineShield > 0 ? '#2BB673' : '#E84855';
      c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(lx, bloodY); c.lineTo(lx + lineW * hpPct, bloodY); c.stroke();
    }
    A.drawHeart(c, lx + 4, bloodY - 10, 6.5, true);
    text(c, Math.ceil(S.life) + (S.lineShield > 0 ? (' +盾×' + S.lineShield) : ''), lx + 16, bloodY - 10, 10.5, S.lineShield > 0 ? '#166534' : '#881337', 'left', 0, 800);

    // 五列底线「墙角应急高压电闸」（类 PvZ 小推车保底，REQ-D6）
    drawCornerBreakers(c);

    // 绘制可见飞行子弹（电球与绿色驱蚊气浪弹）+ 全部在场夏夜害虫 + 旋转弹飞护具
    drawBullets(c);
    S.mosquitos.forEach(m => drawPest(c, m));
    S.flyProps.forEach(fp => {
      A.drawFlyProp(c, fp.propId, fp.x, fp.y, fp.rot, fp.s, Math.max(0, 1 - fp.t / fp.dur));
    });
    S.webShots.forEach(ws => {
      const p = Math.min(1, ws.t / ws.dur);
      const wx = ws.sx + (ws.tx - ws.sx) * p, wy = ws.sy + (ws.ty - ws.sy) * p;
      c.strokeStyle = '#FFFFFF'; c.lineWidth = 2;
      c.beginPath(); c.arc(wx, wy, 9, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(wx - 8, wy); c.lineTo(wx + 8, wy); c.moveTo(wx, wy - 8); c.lineTo(wx, wy + 8); c.stroke();
    });

    // 右上角连杀徽章 + 新害虫 1.5s 半透明漫画通缉签
    if (S.combo >= 2 && S.comboT > 0) {
      const cx = b.x + b.w - 58, cy = b.y + 24;
      capsule(c, cx - 46, cy - 13, 92, 26, 'rgba(18,28,46,.88)', '#7CF2FF', 1.6);
      text(c, '⚡连电 x' + S.combo + '!', cx, cy, 12, '#FFE08A', 'center', 0, 800);
    }
    if (S.introCard) drawIntroWantedCard(c, b, S.introCard);

    c.restore();
    A.rr(c, b.x, b.y, b.w, b.h, 16);
    c.strokeStyle = 'rgba(20,32,52,.85)'; c.lineWidth = 2; c.stroke();
    c.restore();
  }

  function drawPathPreviewLines(c, b) {
    const upcoming = {};
    for (let i = S.spawnIdx; i < S.spawnPlan.length; i++) {
      const p = S.spawnPlan[i];
      const lead = p.t - S.clock;
      if (lead > 3.0) break;
      if (lead >= -0.2) {
        const sp = D.SPECIES[p.sp] || D.SPECIES.normal;
        const colColor = sp.laneColor === 'yellow' ? 'yellow' : 'red';
        if (!upcoming[p.col]) upcoming[p.col] = colColor;
        if (sp.crossCols > 1 && !upcoming[p.col + 1]) upcoming[p.col + 1] = colColor;
      }
    }
    for (const colStr in upcoming) {
      const col = +colStr, isAir = upcoming[col] === 'yellow';
      const x = window.SY.laneX(col);
      const colHex = isAir ? '#D97706' : '#E11D48';
      c.save();
      c.globalAlpha = 0.55 + 0.25 * Math.sin(S.time * 8);
      c.strokeStyle = colHex; c.lineWidth = 2.4;
      c.setLineDash([7, 6]);
      c.lineDashOffset = -S.time * 42;
      c.beginPath(); c.moveTo(x, b.y + 12); c.lineTo(x, bloodY - 24); c.stroke();
      c.setLineDash([]);
      capsule(c, x - 18, b.y + 6, 36, 15, colHex, '#FFF');
      text(c, isAir ? '空降' : '来袭', x, b.y + 13.5, 8.5, '#FFF', 'center', 0, 800);
      c.restore();
    }
  }

  function drawBullets(c) {
    (S.bullets || []).forEach(b => {
      c.save();
      if (b.kind === 'waveBullet') {
        // 防具绿色驱蚊气浪/声波弧墙
        const hw = b.w / 2;
        c.strokeStyle = b.color || '#34D399';
        c.lineWidth = b.tier >= 3 ? 5 : 3.5;
        c.lineCap = 'round';
        c.fillStyle = 'rgba(52,211,153,.22)';
        c.beginPath();
        c.moveTo(b.x - hw, b.y + 6);
        c.quadraticCurveTo(b.x, b.y - b.h * 0.75, b.x + hw, b.y + 6);
        c.stroke();
        c.quadraticCurveTo(b.x, b.y - b.h * 0.15, b.x - hw, b.y + 6);
        c.fill();
      } else {
        // 攻击高压电球（带明亮拖尾，清晰展示发射速度与扇形轨迹）
        const tx = b.x - b.vx * 0.09, ty = b.y - b.vy * 0.09;
        c.strokeStyle = b.color || '#FFE08A';
        c.lineWidth = Math.max(2.5, b.r * 0.7);
        c.lineCap = 'round';
        c.globalAlpha = 0.45;
        c.beginPath(); c.moveTo(tx, ty); c.lineTo(b.x, b.y); c.stroke();
        c.globalAlpha = 1;
        c.fillStyle = b.color || '#FFE08A';
        c.beginPath(); c.arc(b.x, b.y, b.r, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#FFFFFF';
        c.beginPath(); c.arc(b.x, b.y, b.r * 0.52, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(15,23,42,.55)'; c.lineWidth = 1.2;
        c.beginPath(); c.arc(b.x, b.y, b.r, 0, Math.PI * 2); c.stroke();
      }
      c.restore();
    });
  }

  function drawCornerBreakers(c) {
    for (let col = 0; col < COLS; col++) {
      const st = S.breakers[col];
      if (st === 'closed') continue;
      const armed = st === 'armed';
      const cx = window.SY.laneX(col), cy = bloodY + 20;
      c.save();
      A.rr(c, cx - 26, cy - 11, 52, 22, 7);
      c.fillStyle = armed ? '#162844' : '#3A3F4B'; c.fill();
      c.strokeStyle = armed ? '#38BDF8' : 'rgba(90,100,115,.5)';
      c.lineWidth = armed ? 1.8 : 1; c.stroke();
      if (armed) {
        c.fillStyle = '#38BDF8';
        c.beginPath(); c.arc(cx - 15, cy, 4, 0, Math.PI * 2); c.fill();
        text(c, '⚡电闸', cx + 4, cy + 0.5, 9.5, '#E0F2FE', 'center', 0, 800);
      } else {
        text(c, '已触发', cx, cy + 0.5, 8.5, '#9CA3AF', 'center', 0, 700);
      }
      c.restore();
    }
  }

  function drawIntroWantedCard(c, b, card) {
    const cx = b.x + b.w / 2, cy = b.y + 44;
    c.save();
    capsule(c, cx - 134, cy - 20, 268, 40, 'rgba(18,28,46,.92)', '#FFD447', 1.8);
    A.drawMosquito(c, cx - 102, cy + 1, 14, card.sp, { wing: 0.4 });
    text(c, '新出没 · ' + card.sp.name, cx - 74, cy - 7, 11, '#FFE08A', 'left', 0, 800);
    text(c, card.sp.introText || '', cx - 74, cy + 9, 9.5, '#DCE6F5', 'left', 0, 600);
    c.restore();
  }

  function drawPest(c, m) {
    const hiddenUnlit = m.sp.hidden && !m.revealed;
    const bob = Math.sin(S.time * 2.4 + m.phase) * m.bob;
    const wing = Math.sin(m.wingPhase);
    const roll = Math.max(-0.16, Math.min(0.16, m.vx * 0.001));

    // 换列 / Z 字冲锋预警虚线
    if (m.previewing) {
      const tx = window.SY.laneX(m.previewCol);
      c.save();
      c.strokeStyle = '#D97706'; c.lineWidth = 2; c.setLineDash([4, 4]);
      c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(tx, m.y + 28); c.stroke();
      c.setLineDash([]);
      c.restore();
    }

    // 地面浅投影
    c.save();
    c.fillStyle = 'rgba(20,30,45,.16)';
    c.beginPath(); c.ellipse(m.x, m.y + m.r * 0.95, m.r * 0.55, m.r * 0.18, 0, 0, Math.PI * 2); c.fill();
    c.restore();

    const drawR = m.r * 1.18 * (1 - Math.min(1, m.spawnPop) * 0.35);
    A.drawMosquito(c, m.x, m.y + bob, drawR, m.sp, {
      alpha: hiddenUnlit ? 0.34 : 1,
      whiteFlash: m.whiteFlashT > 0,
      squash: m.squashT > 0 ? (m.squashT / 0.14) : 0,
      propAlive: !m.sp.propHp || m.propHp > 0,
      wing, roll, face: m.facing >= 0 ? 1 : -1,
      spotted: m.sp.hidden && m.revealed,
    });

    if (hiddenUnlit) {
      text(c, '🔒隐身', m.x, m.y - m.r - 6, 9, '#5B3CC4', 'center', 0, 800);
      return;
    }

    // 血条与外挂护具独立护盾条（蓝条=外挂护具，绿/红条=虫体生命）
    const bw = Math.max(34, m.r * 1.65), bx = m.x - bw / 2;
    let by = m.y + bob - m.r * 1.18;
    if (m.propHp > 0 && m.maxPropHp > 0) {
      A.rr(c, bx, by - 6, bw, 4.5, 2); c.fillStyle = 'rgba(15,23,42,.75)'; c.fill();
      A.rr(c, bx, by - 6, bw * Math.max(0, m.propHp / m.maxPropHp), 4.5, 2);
      c.fillStyle = '#38BDF8'; c.fill();
    }
    if (m.hp < m.maxHp || m.sp.isBoss || m.propHp > 0) {
      A.rr(c, bx, by, bw, 4.5, 2); c.fillStyle = 'rgba(15,23,42,.78)'; c.fill();
      const pct = Math.max(0, m.hp / m.maxHp);
      A.rr(c, bx, by, bw * pct, 4.5, 2);
      c.fillStyle = m.sp.isBoss ? '#EF4444' : (pct > 0.5 ? '#22C55E' : '#F59E0B'); c.fill();
    }
    if (m.stunT > 0 || m.rootT > 0) {
      text(c, m.stunT > 0 ? '⚡麻痹' : '粘住', m.x, by - 12, 9, '#B45309', 'center', 0, 800);
    }
  }

  function getPreviewCols() {
    if (!S.drag) return [];
    const it = S.drag.item;
    if (S.hover && S.hover.type === 'combat' && it.cat === 'tactical') return [S.hover.col];
    if (S.hover && S.hover.type === 'cell') {
      if (it.cat === 'tactical') return [S.hover.c];
      if (it.cat === 'tool') {
        const fake = Object.assign({}, it, { col: S.hover.c });
        return window.SY.combat.rangeCols(fake);
      }
    }
    return [];
  }

  // ---------- 顶栏 HUD（全部按钮 >= 44x44px，EVAL-02） ----------
  function drawHud(c) {
    const ch = L.coinsHud;
    const popS = S.coinPop > 0 ? (1 + S.coinPop * 0.9) : 1;
    capsule(c, ch.x, ch.y, ch.w, ch.h, 'rgba(19,31,51,.94)', S.coins >= D.RUSH_COST ? '#FFC857' : 'rgba(255,255,255,.12)');
    c.save();
    c.translate(ch.x + 22, ch.y + 22); c.scale(popS, popS);
    A.drawCoin(c, 0, 0, 11);
    c.restore();
    text(c, String(S.coins), ch.x + 40, ch.y + 22, 18, '#FFF7E6', 'left', 3);

    const wh = L.waveHud;
    capsule(c, wh.x, wh.y, wh.w, wh.h, 'rgba(19,31,51,.94)', 'rgba(255,255,255,.12)');
    const wCur = Math.min(S.totalWaves, S.wave + 1);
    text(c, '波次 ' + wCur + '/' + S.totalWaves, wh.x + wh.w / 2, wh.y + 22, 13, '#FFF7E6', 'center', 2);

    const mb = L.muteBtn;
    const muted = window.SY_AUDIO && window.SY_AUDIO.isMuted();
    capsule(c, mb.x, mb.y, mb.w, mb.h, 'rgba(19,31,51,.9)', 'rgba(255,255,255,.14)');
    text(c, muted ? '🔇' : '🔊', mb.x + mb.w / 2, mb.y + mb.h / 2, 16, muted ? '#94A3B8' : '#FFE08A', 'center');

    const sb = L.speedBtn;
    capsule(c, sb.x, sb.y, sb.w, sb.h, S.speedMul > 1 ? 'rgba(255,200,87,.22)' : 'rgba(19,31,51,.9)', S.speedMul > 1 ? '#FFC857' : 'rgba(255,255,255,.14)');
    text(c, S.speedMul + 'x', sb.x + sb.w / 2, sb.y + sb.h / 2, 14, S.speedMul > 1 ? '#FFE08A' : '#DCE6F5', 'center', 2);

    const pb = L.pause;
    capsule(c, pb.x, pb.y, pb.w, pb.h, 'rgba(19,31,51,.9)', 'rgba(255,255,255,.14)');
    text(c, S.paused ? '▶' : '❚❚', pb.x + pb.w / 2, pb.y + pb.h / 2, 13, '#DCE6F5', 'center');
  }

  // ---------- 5x4 工作台与三级拖拽高亮虚化（REQ-B1 ~ REQ-B5） ----------
  function classifyDragRelation(dragItem, boardItem) {
    if (!dragItem || !boardItem) return 'none';
    if (window.SY.canToolsMerge(dragItem, boardItem) || window.SY.canAuxMerge(dragItem, boardItem)) return 'merge';
    if (window.SY.canFeedTower(dragItem, boardItem)) return 'feed';
    if (window.SY.canBatteryWake(dragItem, boardItem) || window.SY.canInstallPlugin(dragItem, boardItem)) return 'wake';
    return 'dim';
  }

  function drawGrid(c) {
    text(c, '守夜工作台', 22, 412, 11.5, '#FFD98A', 'left', 2.5);
    if (S.hint) text(c, S.hint, 368, 412, 9.5, '#9FB0C8', 'right', 0, 600);

    // 1. 棋盘格底座、边缘锁格、杂物障碍、积水导电格
    for (let r = 0; r < ROWS; r++) for (let cc = 0; cc < COLS; cc++) {
      const b = window.SY.cellRect(r, cc), idx = r * COLS + cc;
      A.rr(c, b.x, b.y, b.w, b.h, 12);
      c.fillStyle = vg(c, b.y, b.h, '#1A2A46', '#111C30'); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 1; c.stroke();

      if (S.metaLocked[idx]) {
        A.rr(c, b.x + 2, b.y + 2, b.w - 4, b.h - 4, 10);
        c.fillStyle = 'rgba(10,16,28,.75)'; c.fill();
        A.drawLock(c, b.x + b.w / 2, b.y + b.h / 2 - 4, 16, '#64748B');
        text(c, S.metaLocked[idx] + '解锁', b.x + b.w / 2, b.y + b.h - 11, 8.5, '#94A3B8', 'center', 0, 700);
      } else if (S.obstacles[idx]) {
        A.rr(c, b.x + 3, b.y + 3, b.w - 6, b.h - 6, 9);
        c.fillStyle = vg(c, b.y, b.h, '#7A5A3A', '#523922'); c.fill();
        text(c, '杂物 ' + Math.ceil(S.obstacles[idx]), b.x + b.w / 2, b.y + b.h / 2, 10, '#FFE3C2', 'center', 2);
      }
      if (S.wet[idx]) {
        A.rr(c, b.x, b.y, b.w, b.h, 12);
        c.fillStyle = 'rgba(56,189,248,.18)'; c.fill();
        c.strokeStyle = 'rgba(125,211,252,.65)'; c.setLineDash([4, 4]); c.stroke(); c.setLineDash([]);
      }
    }

    // 稳压充电桩同列免耗电光带
    for (let col = 0; col < COLS; col++) {
      if (!window.SY.colHasCharger(col)) continue;
      const b0 = window.SY.cellRect(0, col), b3 = window.SY.cellRect(ROWS - 1, col);
      c.save();
      A.rr(c, b0.x, b0.y, b0.w, b3.y + b3.h - b0.y, 12);
      c.fillStyle = 'rgba(255,196,107,.09)'; c.fill();
      c.strokeStyle = 'rgba(255,196,107,.38)'; c.setLineDash([4, 4]); c.stroke(); c.setLineDash([]);
      c.restore();
    }

    // 拖拽原格 40% 半透明残影（REQ-B1）
    if (S.drag && S.drag.from === 'grid') {
      const d = S.drag, b = window.SY.cellRect(d.r, d.c);
      c.save(); c.globalAlpha = 0.40;
      drawItemTile(c, d.item, b.x, b.y, b.w, { big: d.item.span > 1 ? b.h * 2 + L.grid.gap : 0 });
      c.restore();
    }

    // 2. 在场器具绘制（含三级明暗对比、绿金呼吸放大、紫金充能角标）
    const dragIt = S.drag ? S.drag.item : null;
    for (let r = 0; r < ROWS; r++) for (let cc = 0; cc < COLS; cc++) {
      const idx = r * COLS + cc, it = S.grid[idx];
      if (!it || it.ref || S.obstacles[idx]) continue;
      const b = window.SY.cellRect(r, cc);
      const totalH = it.span > 1 ? b.h * 2 + L.grid.gap : b.h;
      const rel = dragIt ? classifyDragRelation(dragIt, it) : 'none';

      c.save();
      if (rel === 'dim') c.globalAlpha = 0.45; // 不可交互异类棋子降为 45% 虚化
      if (rel === 'merge') {
        const sc = 1.06 + 0.025 * Math.sin(S.time * 9);
        const cx = b.x + b.w / 2, cy = b.y + totalH / 2;
        c.translate(cx, cy); c.scale(sc, sc); c.translate(-cx, -cy);
      }
      drawItemTile(c, it, b.x, b.y, b.w, { big: it.span > 1 ? totalH : 0, rel });
      c.restore();
    }

    // 拖拽落点边框
    if (S.drag && S.hover && S.hover.type === 'cell') {
      const it = S.drag.item, two = it.span > 1;
      const rr = two ? Math.min(S.hover.r, ROWS - 2) : S.hover.r;
      const b = window.SY.cellRect(rr, S.hover.c);
      const hh = two ? b.h * 2 + L.grid.gap : b.h;
      A.rr(c, b.x, b.y, b.w, hh, 12);
      c.strokeStyle = '#7CF29C'; c.lineWidth = 2.4; c.stroke();
    }
  }

  function drawItemTile(c, it, x, y, s, opt = {}) {
    const famDef = D.FAMILY[it.family] || D.FAMILY.aux;
    const span2 = !opt.inTray && (it.span || 1) > 1;
    const w = s, h = span2 ? (opt.big || s * 2 + L.grid.gap) : s;
    const recoilY = it.recoilT ? Math.sin((it.recoilT / 0.09) * Math.PI) * 3.5 : 0;

    c.save();
    c.translate(0, recoilY);
    A.rr(c, x, y, w, h, span2 ? 13 : 10);
    c.fillStyle = it.dormant ? vg(c, y, h, '#2B3344', '#1B2230') : vg(c, y, h, famDef.grad[0], famDef.grad[1]);
    c.fill();

    // 边框：超载电蓝 > 可二合绿金 > 剩1发橙红呼吸预警 > 常态阶数色
    let borderCol = it.cat === 'tool' ? (D.TIER_COLOR[it.tier] || '#FFB347') : (it.cat === 'tactical' ? '#FF6B6B' : '#FF9F4A');
    let lw = 2;
    if (it.overchargeT > 0) { borderCol = '#7CF2FF'; lw = 3; }
    else if (opt.rel === 'merge' || (S.mergeHintPulse > 0)) { borderCol = '#7CF29C'; lw = 2.8; }
    else if (opt.rel === 'feed' || opt.rel === 'wake') { borderCol = '#C084FC'; lw = 2.8; }
    else if (it.cat === 'tool' && !it.permanent && !it.dormant && (it.uses === 1 || (it.persistent && it.quota <= 4))) {
      borderCol = `rgba(255,107,74,${0.65 + 0.35 * Math.sin(S.time * 10)})`; lw = 2.6; // 剩1次 2px 橙红呼吸框（REQ-B2）
    } else if (it.dormant) { borderCol = '#64748B'; lw = 1.5; }
    c.strokeStyle = borderCol; c.lineWidth = lw; c.stroke();

    // T3+ 常驻塔底座 1.2Hz 呼吸电弧（REQ-B5）
    if (it.permanent && !it.jammed) {
      c.save();
      c.globalAlpha = 0.28 + 0.18 * Math.sin(S.time * Math.PI * 2.4);
      c.strokeStyle = it.overchargeT > 0 ? '#7CF2FF' : '#FFE08A'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(x + w / 2, y + h * 0.56, w * 0.36, w * 0.14, 0, 0, Math.PI * 2); c.stroke();
      c.restore();
    }

    const cx = x + w / 2, iconCy = y + h * (span2 ? 0.38 : 0.36);
    c.save();
    if (it.dormant) c.globalAlpha = 0.48;
    A.drawTool(c, cx, iconCy, span2 ? Math.min(w, h) * 0.68 : s * 0.50, it);
    c.restore();

    text(c, it.name || '', cx, y + h - (span2 ? 19 : 14), span2 ? 10.5 : 8.8, it.dormant ? '#94A3B8' : '#F1F5F9', 'center', 2.2, 700);

    // 左上阶数与右上星级 ★1~★3（能源电池与组合配件也标阶数，规则一目了然）
    const badgeTier = it.cat === 'tool' ? it.tier : (it.cat === 'aux' && it.def && it.def.tier ? it.def.tier : 0);
    if (badgeTier > 0) {
      c.fillStyle = D.TIER_COLOR[badgeTier] || '#FFB347';
      c.beginPath(); c.arc(x + 10, y + 10, 7.5, 0, Math.PI * 2); c.fill();
      text(c, String(badgeTier), x + 10, y + 10.5, 9.5, '#0B1220', 'center', 0, 800);
      if (it.star > 0) {
        text(c, '★'.repeat(it.star), x + w - 6, y + 11, 10, '#FFD447', 'right', 2, 800);
      } else if (opt.inTray && (it.span || 1) > 1) {
        text(c, '双格', x + w - 4, y + 10, 7.5, '#7CF2FF', 'right', 1.5, 800);
      }
    }

    // 底部状态条：T3+ 为金色 ∞ 常驻 + 紫金 SP 超载槽；T1~T2 为 6px 胶囊电量条；休眠为 ⚡待充标签
    if (it.cat === 'tool') {
      if (it.permanent) {
        const bx = x + 7, bw = w - 14, by = y + h - 9;
        A.rr(c, bx, by, bw, 5.5, 3); c.fillStyle = 'rgba(8,12,22,.82)'; c.fill();
        const spPct = it.overchargeT > 0 ? (it.overchargeT / D.RULES.overchargeDurSec) : Math.min(1, (it.sp || 0) / it.spMax);
        if (spPct > 0) {
          A.rr(c, bx, by, bw * spPct, 5.5, 3);
          c.fillStyle = it.overchargeT > 0 ? '#7CF2FF' : '#C084FC'; c.fill();
        }
        text(c, it.overchargeT > 0 ? '⚡超载霸体' : '∞常驻', cx, y + 11, 8.5, it.overchargeT > 0 ? '#7CF2FF' : '#FFE08A', 'center', 2, 800);
      } else if (it.dormant) {
        capsule(c, x + 6, y + h - 24, w - 12, 14, 'rgba(15,23,42,.88)', '#F59E0B', 1);
        text(c, '⚡空电可合', cx, y + h - 17, 8, '#FCD34D', 'center', 0, 800);
      } else {
        const pct = it.persistent ? (it.quota / it.maxQuota) : (it.uses / it.maxUses);
        const bx = x + 7, bw = w - 14, by = y + h - 7;
        A.rr(c, bx, by, bw, 4.5, 2.2); c.fillStyle = 'rgba(8,12,22,.8)'; c.fill();
        A.rr(c, bx, by, bw * Math.max(0, Math.min(1, pct)), 4.5, 2.2);
        c.fillStyle = window.SY.colHasCharger(it.col) ? '#7CF2FF' : (pct <= 0.2 ? '#FB7185' : '#FFE08A'); c.fill();
      }
    } else if (it.cat === 'aux' && it.key === 'charger') {
      text(c, '∞免耗电', cx, y + 11, 8, '#FFE08A', 'center', 2, 800);
    }

    if (it.plugin) {
      const lb = (it.plugin === 'focus' ? '聚' : '散') + ((it.plugTier || 1) >= 2 ? '+' : '');
      c.fillStyle = '#FFB37A'; c.beginPath(); c.arc(x + w - 10, y + 24, 7.5, 0, Math.PI * 2); c.fill();
      text(c, lb, x + w - 10, y + 24.5, 7.5, '#2A1600', 'center', 0, 800);
    }

    // 蛛网跨屏软控整塔遮罩（绝不截断双格塔，RED-D2 / EVAL-09）
    if (it.jammed) {
      A.rr(c, x, y, w, h, span2 ? 13 : 10);
      c.fillStyle = 'rgba(226,232,240,.28)'; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.78)'; c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x + 6, y + 6); c.lineTo(x + w - 6, y + h - 6);
      c.moveTo(x + w - 6, y + 6); c.lineTo(x + 6, y + h - 6);
      c.moveTo(cx, y + 4); c.lineTo(cx, y + h - 4);
      c.stroke();
      capsule(c, x + 4, y + h / 2 - 9, w - 8, 18, 'rgba(15,23,42,.9)', '#E2E8F0', 1);
      text(c, '蛛网·3金破', cx, y + h / 2, 8.5, '#F8FAFC', 'center', 0, 800);
    }

    // 拖拽交互角标提示
    if (opt.rel === 'merge') {
      capsule(c, cx - 18, y - 6, 36, 15, '#16A34A', '#DCFCE7', 1.2);
      text(c, '可二合', cx, y + 1.5, 8.5, '#FFF', 'center', 0, 800);
    } else if (opt.rel === 'feed') {
      capsule(c, cx - 22, y - 6, 44, 15, '#7E22CE', '#F3E8FF', 1.2);
      text(c, '⚡喂超载', cx, y + 1.5, 8.5, '#FFF', 'center', 0, 800);
    } else if (opt.rel === 'wake') {
      capsule(c, cx - 18, y - 6, 36, 15, '#D97706', '#FEF3C7', 1.2);
      text(c, '⚡激活', cx, y + 1.5, 8.5, '#FFF', 'center', 0, 800);
    }
    c.restore();
  }

  // ---------- 底栏（物理分离：上排 2格独立能源舱 + 双进度条 + 4金加急；下排 4格武器道具台 + 1格暂存 + 回收槽） ----------
  function drawBar(c) {
    const b = L.bar;
    A.rr(c, -2, b.y, W + 4, b.h + 6, 20);
    c.fillStyle = vg(c, b.y, b.h, '#182741', '#0E1728'); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 1; c.stroke();

    // 1. 独立能源专用舱（2格 48x48px，专放/专合 1~3 阶电池，绝不抢武器位!）
    const enActive = !!(S.level && S.level.allowBattery);
    for (let i = 0; i < (window.SY.ENERGY_MAX || 2); i++) {
      const r = window.SY.energyRect(i);
      A.rr(c, r.x, r.y, r.w, r.h, 10);
      c.fillStyle = enActive ? '#1C2233' : '#101826'; c.fill();
      c.strokeStyle = enActive ? 'rgba(255,159,74,.55)' : 'rgba(148,163,184,.18)'; c.lineWidth = 1.4; c.stroke();
      const it = S.energy[i];
      if (it) {
        c.save();
        if (S.drag && S.drag.from === 'energy' && S.drag.slot === i) c.globalAlpha = 0.4;
        drawItemTile(c, it, r.x, r.y, r.w, { inTray: true, rel: S.drag ? classifyDragRelation(S.drag.item, it) : 'none' });
        c.restore();
      } else {
        text(c, enActive ? '⚡能源' : '4关开', r.x + r.w / 2, r.y + r.h / 2, 9, enActive ? 'rgba(255,196,107,.55)' : 'rgba(148,163,184,.35)', 'center', 0, 700);
      }
    }

    // 2. 双独立进度条（上：能源充能条；下：武器产料条）
    const eb = L.energyBar;
    A.rr(c, eb.x, eb.y, eb.w, eb.h, 6); c.fillStyle = 'rgba(8,14,26,.85)'; c.fill();
    if (enActive) {
      const eFull = !window.SY.energyHasRoom();
      const eFrac = eFull ? 1 : Math.max(0, 1 - S.energyTimer / (D.ENERGY_INTERVAL || 6.2));
      if (eFrac > 0) { A.rr(c, eb.x, eb.y, eb.w * eFrac, eb.h, 6); c.fillStyle = eFull ? '#854D0E' : '#F59E0B'; c.fill(); }
      text(c, eFull ? '⚡能源满·可二合' : ('⚡能源 ' + S.energyTimer.toFixed(1) + 's'), eb.x + 8, eb.y + eb.h / 2, 8.8, '#FEF3C7', 'left', 1.2, 700);
    } else {
      text(c, '⚡能源舱（第4关开启）', eb.x + 8, eb.y + eb.h / 2, 8.5, '#64748B', 'left', 0, 700);
    }

    const pb = L.prodBar, full = !window.SY.supplyHasRoom();
    A.rr(c, pb.x, pb.y, pb.w, pb.h, 6); c.fillStyle = 'rgba(8,14,26,.85)'; c.fill();
    const frac = full ? 1 : Math.max(0, 1 - S.prodTimer / D.PRODUCE_INTERVAL);
    if (frac > 0) { A.rr(c, pb.x, pb.y, pb.w * frac, pb.h, 6); c.fillStyle = full ? '#785A28' : '#38BDF8'; c.fill(); }
    text(c, full ? '🔧武器满·双击合/弹' : ('🔧武器 ' + S.prodTimer.toFixed(1) + 's'), pb.x + 8, pb.y + pb.h / 2, 8.8, '#E2E8F0', 'left', 1.2, 700);

    // 3. 金币加急按钮（76x48px）
    const pr = L.rush, canRush = S.coins >= D.RUSH_COST;
    c.save();
    A.rr(c, pr.x, pr.y, pr.w, pr.h, 12);
    c.fillStyle = canRush ? vg(c, pr.y, pr.h, '#FFD447', '#F59E0B') : '#293548'; c.fill();
    if (canRush) {
      c.strokeStyle = '#FFF7E6'; c.lineWidth = 2;
      c.setLineDash([8, 5]); c.lineDashOffset = -S.time * 36; c.stroke(); c.setLineDash([]);
    }
    text(c, '⚡加急', pr.x + pr.w / 2, pr.y + 16, 13, canRush ? '#3A2200' : '#94A3B8', 'center', 0, 800);
    A.drawCoin(c, pr.x + 24, pr.y + 34, 6.5);
    text(c, String(D.RUSH_COST), pr.x + 35, pr.y + 34, 12.5, canRush ? '#3A2200' : '#94A3B8', 'left', 0, 800);
    c.restore();

    // 4. 4 格武器/道具产料槽（52x52px，支持 1->2/2->3/3->4 全阶二合与双击）
    for (let i = 0; i < window.SY.SUPPLY_MAX; i++) {
      const r = window.SY.supplyRect(i);
      A.rr(c, r.x, r.y, r.w, r.h, 10);
      c.fillStyle = '#132036'; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 1; c.stroke();
      const it = S.supply[i];
      if (it) {
        c.save();
        if (S.drag && S.drag.from === 'supply' && S.drag.slot === i) c.globalAlpha = 0.4;
        drawItemTile(c, it, r.x, r.y, r.w, { inTray: true, rel: S.drag ? classifyDragRelation(S.drag.item, it) : 'none' });
        c.restore();
      } else {
        text(c, '+', r.x + r.w / 2, r.y + r.h / 2, 16, 'rgba(120,140,175,.32)', 'center');
      }
    }

    // 5. 1 格暂存槽（52x52px）
    for (let i = 0; i < window.SY.STASH_MAX; i++) {
      const r = window.SY.stashRect(i);
      A.rr(c, r.x, r.y, r.w, r.h, 10);
      c.fillStyle = '#121E33'; c.fill();
      c.strokeStyle = 'rgba(159,216,255,.32)'; c.lineWidth = 1.2; c.stroke();
      const it = S.stash[i];
      if (it) {
        c.save();
        if (S.drag && S.drag.from === 'stash' && S.drag.slot === i) c.globalAlpha = 0.4;
        drawItemTile(c, it, r.x, r.y, r.w, { inTray: true, rel: S.drag ? classifyDragRelation(S.drag.item, it) : 'none' });
        c.restore();
      } else {
        text(c, '暂存', r.x + r.w / 2, r.y + r.h / 2, 9.5, 'rgba(148,163,184,.5)', 'center', 0, 700);
      }
    }

    // 6. 右下角回收换金槽（76x52px）
    const rc = L.recycle;
    const overRecycle = S.drag && S.hover && S.hover.type === 'recycle';
    const shakeX = S.recycleShake > 0 ? Math.sin(S.time * 55) * 4 : 0;
    c.save();
    c.translate(shakeX, 0);
    A.rr(c, rc.x, rc.y, rc.w, rc.h, 12);
    c.fillStyle = overRecycle ? 'rgba(234,179,8,.32)' : (S.recycleShake > 0 ? 'rgba(239,68,68,.28)' : '#1B283E');
    c.fill();
    c.strokeStyle = (overRecycle || S.drag || S.recycleShake > 0) ? '#FFC857' : 'rgba(255,200,87,.35)';
    c.lineWidth = overRecycle ? 2.6 : 1.6; c.stroke();
    const val = S.drag ? (S.drag.item.cat === 'tool' ? (D.REFUND[S.drag.item.tier] || 1) : 1) : null;
    text(c, val ? ('回收 +' + val + '金') : '♻ 回收槽', rc.x + rc.w / 2, rc.y + 20, 11, '#FFE08A', 'center', 0, 800);
    text(c, '拖入换金', rc.x + rc.w / 2, rc.y + 37, 9, '#9FB0C8', 'center', 0, 600);
    c.restore();
  }

  // ---------- 粒子特效、电火花与贝塞尔飞金币 ----------
  function drawEffects(c) {
    S.effects.forEach(e => {
      const p = Math.min(1, e.t / e.dur);
      c.save();
      if (e.kind === 'ring' || e.kind === 'shock') {
        c.globalAlpha = 1 - p;
        c.strokeStyle = e.color || '#FFE08A';
        c.lineWidth = e.kind === 'shock' ? 3.2 : 2.2;
        c.beginPath(); c.arc(e.x, e.y, 6 + (e.r || 32) * p, 0, Math.PI * 2); c.stroke();
      } else if (e.kind === 'burst' || e.kind === 'sparks') {
        const cnt = e.kind === 'sparks' ? 10 : 6;
        const r = 6 + (e.r || 24) * p;
        c.globalAlpha = 1 - p;
        for (let i = 0; i < cnt; i++) {
          const a = (i / cnt) * Math.PI * 2 + (e.x % 3);
          const drop = e.kind === 'sparks' ? p * p * 18 : 0;
          c.strokeStyle = i % 2 === 0 ? (e.color || '#FFE08A') : (e.accent || '#FFF');
          c.lineWidth = 2.2;
          c.beginPath();
          c.moveTo(e.x + Math.cos(a) * r * 0.35, e.y + Math.sin(a) * r * 0.35 + drop);
          c.lineTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r + drop);
          c.stroke();
        }
      } else if (e.kind === 'bolt') {
        c.globalAlpha = 1 - p;
        c.strokeStyle = e.color || '#FFE08A';
        c.lineWidth = e.width || 2.4;
        c.beginPath(); c.moveTo(e.x1, e.y1);
        for (let i = 1; i <= 2; i++) {
          const t = i / 3;
          c.lineTo(e.x1 + (e.x2 - e.x1) * t + Math.sin(S.time * 90 + i * 3) * 8, e.y1 + (e.y2 - e.y1) * t);
        }
        c.lineTo(e.x2, e.y2); c.stroke();
      } else if (e.kind === 'wave' || e.kind === 'scan') {
        c.globalAlpha = (1 - p) * 0.36;
        c.fillStyle = e.color || '#A77BF3';
        const lw = L.combat.w / COLS;
        (e.cols || []).forEach(col => c.fillRect(L.combat.x + col * lw + 2, L.combat.y, lw - 4, bloodY - L.combat.y));
      } else if (e.kind === 'breakerBeam') {
        const lw = L.combat.w / COLS, x = L.combat.x + e.col * lw;
        c.globalAlpha = (1 - p) * 0.85;
        const g = c.createLinearGradient(x, L.combat.y, x + lw, L.combat.y);
        g.addColorStop(0, 'rgba(56,189,248,0)'); g.addColorStop(0.5, '#E0F2FE'); g.addColorStop(1, 'rgba(56,189,248,0)');
        c.fillStyle = g;
        c.fillRect(x, L.combat.y, lw, bloodY - L.combat.y + 18);
      }
      c.restore();
    });

    // 贝塞尔抛物线飞金币
    S.flyCoins.forEach(fc => {
      if (fc.t < 0) return;
      const p = Math.min(1, fc.t / fc.dur), ip = 1 - p;
      const x = ip * ip * fc.sx + 2 * ip * p * fc.cx + p * p * fc.tx;
      const y = ip * ip * fc.sy + 2 * ip * p * fc.cy + p * p * fc.ty;
      A.drawCoin(c, x, y, 7.5);
    });

    S.floats.forEach(f => {
      const p = Math.min(1, f.t / f.dur);
      c.save(); c.globalAlpha = 1 - p * p;
      text(c, f.text, f.x, f.y, 12.5, f.color || '#FFE08A', 'center', 3);
      c.restore();
    });
  }

  function drawDrag(c) {
    const d = S.drag;
    if (!d || !d.moved) return;
    const it = d.item, two = (it.span || 1) > 1;
    const s = two ? L.grid.cell : 54, th = two ? s * 2 + L.grid.gap : s;
    c.save();
    A.softShadow(c, 18, 'rgba(0,0,0,.5)', 8);
    drawItemTile(c, it, d.x - s / 2, d.y - th / 2, s, { big: two ? th : 0 });
    c.restore();
  }

  function drawPauseOverlay(c) {
    c.save();
    c.fillStyle = 'rgba(4,8,15,.76)'; c.fillRect(0, 0, W, H);
    text(c, '守夜暂停', 195, 256, 26, '#FFF3D8', 'center', 5);
    window.SY.pauseButtons().forEach(b => {
      capsule(c, b.x, b.y, b.w, b.h, b.primary ? '#FFC857' : 'rgba(255,255,255,.08)', b.primary ? '#FF9F43' : 'rgba(255,255,255,.18)');
      text(c, b.label, b.x + b.w / 2, b.y + b.h / 2, 15, b.primary ? '#3A2200' : '#E2E8F0', 'center', 0, 800);
    });
    c.restore();
  }

  function drawAdOverlay(c) {
    const ad = S.ad, p = Math.min(1, ad.t / ad.dur);
    c.save();
    c.fillStyle = 'rgba(3,6,12,.92)'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#FFC857'; c.lineWidth = 4;
    c.beginPath(); c.arc(195, 390, 44, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); c.stroke();
    text(c, '模拟激励视频 · 紧急备用电源', 195, 310, 15, '#FFE08A', 'center', 3);
    text(c, Math.max(0, Math.ceil(ad.dur - ad.t)) + 's', 195, 390, 26, '#FFF3D8', 'center', 3);
    text(c, '播完立即恢复60%防线并空投永久T3电塔', 195, 466, 11.5, '#9FB0C8', 'center', 0, 600);
    c.restore();
  }

  // 新道具阻塞式玩法说明弹窗（用户点击【确认】后才能继续游戏）
  function wrapLines(str, maxChars) {
    const out = [];
    for (let i = 0; i < str.length; i += maxChars) out.push(str.slice(i, i + maxChars));
    return out;
  }

  function drawGuideModal(c) {
    const g = S.guideModal;
    if (!g) return;
    c.save();
    c.fillStyle = 'rgba(4,8,15,.82)'; c.fillRect(0, 0, W, H);
    A.softShadow(c, 24, 'rgba(0,0,0,.6)', 10);
    A.rr(c, 28, 178, 334, 482, 22);
    c.fillStyle = vg(c, 178, 482, '#1E304D', '#101A2C'); c.fill();
    A.noShadow(c);
    c.strokeStyle = '#FFD447'; c.lineWidth = 2.2; c.stroke();

    capsule(c, 128, 198, 134, 24, 'rgba(255,200,87,.18)', '#FFD447', 1.2);
    text(c, '📖 新道具玩法说明', 195, 210, 11, '#FFE08A', 'center', 0, 800);
    text(c, g.title || '', 195, 246, 15.5, '#FFF7E6', 'center', 2.5, 800);

    // 图标展示槽
    A.rr(c, 52, 270, 286, 76, 14); c.fillStyle = 'rgba(15,23,42,.72)'; c.fill();
    if (g.icon2) {
      A.drawTool(c, 142, 308, 48, g.icon);
      text(c, '+', 195, 308, 18, '#FFE08A', 'center', 0, 800);
      A.drawTool(c, 248, 308, 48, g.icon2);
    } else if (g.icon) {
      A.drawTool(c, 195, 308, 54, g.icon);
    }

    // 逐条大白话说明
    let yy = 368;
    (g.lines || []).forEach((line, idx) => {
      const wrapped = wrapLines((idx + 1) + '. ' + line, 23);
      wrapped.forEach(seg => {
        text(c, seg, 48, yy, 11.5, idx === 0 ? '#FFE3A6' : '#DCE6F5', 'left', 0, 700);
        yy += 20;
      });
      yy += 6;
    });

    const btn = L.guideBtn;
    A.rr(c, btn.x, btn.y, btn.w, btn.h, 14);
    c.fillStyle = vg(c, btn.y, btn.h, '#FFD447', '#F59E0B'); c.fill();
    c.strokeStyle = '#3A2200'; c.lineWidth = 1.4; c.stroke();
    text(c, '确认 · 开始守夜', btn.x + btn.w / 2, btn.y + btn.h / 2, 16, '#3A2200', 'center', 0, 800);
    c.restore();
  }

  function drawPlay(c) {
    c.fillStyle = vg(c, 0, H, '#16233A', '#070D18');
    c.fillRect(0, 0, W, H);
    drawCombat(c);
    drawGrid(c);
    drawBar(c);
    drawEffects(c);
    drawHud(c);
    drawDrag(c);

    if (S.prep > 0 && !S.paused && !S.guideModal && !S.result) {
      capsule(c, 95, 178, 200, 56, 'rgba(18,28,46,.9)', '#FFC857', 2);
      text(c, '接敌准备 ' + Math.ceil(S.prep) + 's', 195, 206, 18, '#FFE08A', 'center', 3);
    }
    if (S.toast) {
      capsule(c, 35, 686, 320, 26, 'rgba(15,23,42,.92)', 'rgba(255,200,87,.5)', 1.2);
      text(c, S.toast.text, 195, 699, 11, '#FFE3A6', 'center', 0, 700);
    }
    if (S.guideModal) drawGuideModal(c);
    if (S.paused) drawPauseOverlay(c);
    if (S.result) window.SY.drawResult(c);
    if (S.ad) drawAdOverlay(c);
  }

  window.SY.drawPlay = drawPlay;
})();
