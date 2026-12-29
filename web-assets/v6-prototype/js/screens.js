// 守夜工作台 v6.1 · 前 20 关四篇章选关页与过关新武器解锁结算页
window.SY = window.SY || {};
(function () {
  const D = window.SY_DATA, A = window.SY_ART;
  const S = window.SY.S;
  const W = 390, H = 844;
  const FONT = '-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';

  function text(c, s, x, y, size, color, align = 'left', stroke = 0, weight = 800) {
    c.save();
    c.font = `${weight} ${size}px ${FONT}`;
    c.textAlign = align; c.textBaseline = 'middle';
    if (stroke) {
      c.lineJoin = 'round'; c.lineWidth = stroke;
      c.strokeStyle = 'rgba(4,8,15,.92)';
      c.strokeText(s, x, y);
    }
    c.fillStyle = color;
    c.fillText(s, x, y);
    c.restore();
  }
  function vg(c, y, h, top, bot) { return A.vgrad(c, y, h, top, bot); }

  const TAG_COLORS = ['#FFC857', '#7CF2FF', '#A77BF3', '#58D68D', '#FF6B6B'];

  function uniqueSpeciesOf(lv) {
    const out = [];
    (lv.waves || []).forEach(w => (w.seq || []).forEach(k => { if (!out.includes(k)) out.push(k); }));
    return out.slice(0, 4);
  }

  function drawSelect(c) {
    c.fillStyle = vg(c, 0, H, '#1B2C48', '#080E1C');
    c.fillRect(0, 0, W, H);
    text(c, '灭蚊事务所 · 守夜工作台', 195, 36, 23, '#FFF3D8', 'center', 5);
    text(c, 'v6.1 前20关波浪渐进版（露头慢弹道 · 5蚊种封顶）', 195, 62, 10.5, '#9FB0C8', 'center', 0, 600);

    // 四个 5 关波浪循环章节标签（均 >= 86x44px 触控安全区）
    window.SY.chapterTabs().forEach(tb => {
      const active = (S.chapterTab || 0) === tb.id;
      A.rr(c, tb.x, tb.y, tb.w, tb.h, 11);
      c.fillStyle = active ? vg(c, tb.y, tb.h, '#FFD447', '#F59E0B') : '#16253E'; c.fill();
      c.strokeStyle = active ? '#FFF7E6' : 'rgba(255,255,255,.12)'; c.lineWidth = active ? 1.8 : 1; c.stroke();
      text(c, tb.title, tb.x + tb.w / 2, tb.y + tb.h / 2, 11, active ? '#3A2200' : '#CBD5E1', 'center', 0, 800);
    });

    window.SY.selectCards().forEach((cd, i) => {
      const lv = D.LEVELS[cd.idx];
      if (!lv) return;
      const tCol = TAG_COLORS[i % TAG_COLORS.length];
      const hover = S.hoverCard === cd.idx;

      c.save();
      A.softShadow(c, 12, 'rgba(0,0,0,.38)', 4);
      A.rr(c, cd.x, cd.y, cd.w, cd.h, 15);
      c.fillStyle = vg(c, cd.y, cd.h, '#1E304D', '#132035'); c.fill();
      A.noShadow(c);
      c.strokeStyle = hover ? '#FFC857' : 'rgba(255,255,255,.10)';
      c.lineWidth = hover ? 2.2 : 1.3; c.stroke();
      c.restore();

      A.drawSceneArt(c, cd.x + 10, cd.y + 10, 96, cd.h - 20, lv.scene, S.time);
      // 开放通道数角标
      A.rr(c, cd.x + 14, cd.y + 14, 46, 17, 8);
      c.fillStyle = 'rgba(15,23,42,.82)'; c.fill();
      text(c, (lv.activeCols || [0, 1, 2, 3, 4]).length + '通道', cd.x + 37, cd.y + 22.5, 9, '#FFE08A', 'center', 0, 800);

      const x0 = cd.x + 116;
      A.rr(c, x0, cd.y + 11, 58, 18, 9);
      c.fillStyle = A.hexA(tCol, 0.18); c.fill();
      text(c, lv.tag || '', x0 + 29, cd.y + 20, 9, tCol, 'center', 0, 800);

      text(c, '第' + (lv.id + 1) + '关 · ' + lv.name, x0 + 64, cd.y + 20, 14.5, '#FFF7E6', 'left', 2.5);
      text(c, lv.sub || '', x0, cd.y + 44, 10, '#AFC0D6', 'left', 0, 600);

      // 本关实际登场蚊种缩略预览
      uniqueSpeciesOf(lv).forEach((k, si) => {
        const sp = D.SPECIES[k];
        if (sp) A.drawMosquito(c, x0 + 16 + si * 38, cd.y + 84, 12, sp, { wing: 0.3 });
      });

      if (lv.unlockPopup) {
        A.rr(c, cd.x + cd.w - 114, cd.y + cd.h - 32, 102, 22, 10);
        c.fillStyle = 'rgba(255,200,87,.16)'; c.fill();
        c.strokeStyle = 'rgba(255,200,87,.5)'; c.lineWidth = 1; c.stroke();
        text(c, '🎁 过关解锁新武', cd.x + cd.w - 63, cd.y + cd.h - 21, 9, '#FFE08A', 'center', 0, 800);
      } else {
        A.rr(c, cd.x + cd.w - 62, cd.y + cd.h - 32, 50, 22, 10);
        c.fillStyle = hover ? '#FFC857' : 'rgba(255,200,87,.18)'; c.fill();
        text(c, '出击', cd.x + cd.w - 37, cd.y + cd.h - 21, 10.5, hover ? '#3A2200' : '#FFE08A', 'center', 0, 800);
      }

      const stars = S.stars[cd.idx] || 0;
      if (stars > 0) text(c, '★'.repeat(stars) + '☆'.repeat(3 - stars), cd.x + cd.w - 12, cd.y + 20, 12, '#FFD447', 'right', 2);
    });

    text(c, '切换上方篇章可直达前 20 关任意关卡体验波浪节奏', 195, 818, 10.5, '#7E8DA6', 'center', 0, 600);
  }

  function drawResult(c) {
    const res = S.result, win = res.win;
    c.save();
    c.fillStyle = 'rgba(4,8,15,.80)'; c.fillRect(0, 0, W, H);

    A.softShadow(c, 26, 'rgba(0,0,0,.6)', 10);
    A.rr(c, 30, 172, 330, 566, 22);
    c.fillStyle = vg(c, 172, 566, '#1E304D', '#101A2C'); c.fill();
    A.noShadow(c);
    c.strokeStyle = win ? '#FFC857' : '#F25F5C'; c.lineWidth = 2; c.stroke();

    if (win) {
      text(c, '★'.repeat(res.starCount) + '☆'.repeat(3 - res.starCount), 195, 214, 28, '#FFD447', 'center', 4);
      text(c, '第 ' + (S.levelIdx + 1) + ' 关肃清完成!', 195, 248, 19, '#FFF3D8', 'center', 3);

      // ① 完好应急电闸奖励
      A.rr(c, 50, 274, 290, 58, 12); c.fillStyle = 'rgba(15,23,42,.74)'; c.fill();
      text(c, '⚡ 完好墙角电闸 ×' + res.intactBreakers + '/' + (res.totalArmed || 1), 64, 293, 12, '#7CF2FF', 'left', 0, 800);
      text(c, '夜班工资 +' + res.totalWage + '（含电闸完好奖 +' + res.breakerBonus + '）', 64, 315, 10.5, '#FFE08A', 'left', 0, 700);

      // ② 夏夜害虫图鉴盖章
      A.rr(c, 50, 342, 290, 76, 12); c.fillStyle = 'rgba(15,23,42,.74)'; c.fill();
      text(c, '📕 害虫图鉴记录 · 最高连电 x' + Math.max(1, S.maxCombo), 64, 360, 11, '#DCE6F5', 'left', 0, 800);
      const stamps = (S.newSpeciesInRun.length ? S.newSpeciesInRun : uniqueSpeciesOf(S.level)).slice(0, 4);
      stamps.forEach((k, i) => {
        const sp = D.SPECIES[k];
        if (!sp) return;
        const sx = 86 + i * 68, sy = 394;
        A.drawMosquito(c, sx, sy, 12, sp, {});
        text(c, '已肃清', sx + 12, sy + 12, 8.5, '#4ADE80', 'center', 2, 800);
      });

      // ③ 过关获得/开启新武器专属弹窗高亮卡（REQ-E5）
      if (res.unlockPopup) {
        const up = res.unlockPopup;
        A.rr(c, 50, 430, 290, 134, 14);
        c.fillStyle = vg(c, 430, 134, '#3B2C12', '#1F1A12'); c.fill();
        c.strokeStyle = '#FFD447'; c.lineWidth = 2.2; c.stroke();
        text(c, '🎉 ' + up.title, 195, 452, 13, '#FFE08A', 'center', 2, 800);
        A.drawTool(c, 92, 504, 42, { family: up.family, tier: up.tier, kind: up.visualId });
        text(c, up.name, 128, 486, 14.5, '#FFF7E6', 'left', 2, 800);
        // 拆两行展示描述避免超宽
        const d1 = (up.desc || '').slice(0, 18), d2 = (up.desc || '').slice(18);
        text(c, d1, 128, 510, 10, '#7CF2FF', 'left', 0, 700);
        if (d2) text(c, d2, 128, 528, 10, '#7CF2FF', 'left', 0, 700);
        text(c, '下一关即可在工作台合成/使用!', 195, 550, 9.5, '#FCD34D', 'center', 0, 700);
      } else {
        A.rr(c, 50, 438, 290, 92, 12); c.fillStyle = 'rgba(15,23,42,.74)'; c.fill();
        text(c, '🔧 下一把新武器蓝图充能：' + res.blueprintPct + '%', 64, 464, 12, '#FFD447', 'left', 0, 800);
        A.rr(c, 64, 484, 262, 11, 5); c.fillStyle = '#1E293B'; c.fill();
        A.rr(c, 64, 484, 262 * (res.blueprintPct / 100), 11, 5); c.fillStyle = '#38BDF8'; c.fill();
        text(c, '继续推进关卡即可解锁更高阶扇形弹幕武器!', 64, 512, 10, '#9FB0C8', 'left', 0, 600);
      }
    } else {
      text(c, '防线失守 · 战败复盘', 195, 224, 22, '#FFC7C5', 'center', 4);
      text(c, '击落 ' + S.kills + ' 只 · 最高连电 x' + Math.max(1, S.maxCombo) + ' · 保底工资 +' + res.totalWage, 195, 256, 11, '#FFE08A', 'center', 0, 700);
      const culprit = (S.lastBreach && S.lastBreach.sp) || D.SPECIES.normal;
      A.rr(c, 50, 286, 290, 152, 14); c.fillStyle = 'rgba(15,23,42,.78)'; c.fill();
      c.strokeStyle = 'rgba(242,95,92,.45)'; c.lineWidth = 1.4; c.stroke();
      text(c, '🔍 压垮防线的元凶特写', 195, 310, 12.5, '#FF8B8B', 'center', 0, 800);
      A.drawMosquito(c, 102, 368, 24, culprit, { wing: 0.3 });
      text(c, culprit.name, 148, 352, 15.5, '#FFF7E6', 'left', 2);
      text(c, (culprit.introText || '').slice(0, 16), 148, 378, 10, '#7CF2FF', 'left', 0, 700);
      text(c, (culprit.introText || '').slice(16), 148, 396, 10, '#7CF2FF', 'left', 0, 700);
      text(c, '提示：低阶武器空电不碎，继续二合回满并提速扩射界!', 195, 424, 9.5, '#9FB0C8', 'center', 0, 600);
    }

    window.SY.resultButtons().forEach(b => {
      A.rr(c, b.x, b.y, b.w, b.h, 13);
      c.fillStyle = b.primary ? vg(c, b.y, b.h, '#FFD447', '#F59E0B') : 'rgba(255,255,255,.07)'; c.fill();
      c.strokeStyle = b.primary ? '#3A2200' : 'rgba(255,255,255,.16)'; c.lineWidth = 1.3; c.stroke();
      text(c, b.label, b.x + b.w / 2, b.y + b.h / 2, b.primary ? 15 : 13.5, b.primary ? '#3A2200' : '#DCE6F5', 'center', 0, 800);
    });
    c.restore();
  }

  window.SY.drawSelect = drawSelect;
  window.SY.drawResult = drawResult;
  window.SY.draw = function (c) {
    c.clearRect(0, 0, W, H);
    if (S.screen === 'select') drawSelect(c);
    else window.SY.drawPlay(c);
  };

  const origMove = window.SY.pointerMove;
  window.SY.pointerMove = function (x, y) {
    if (S.screen === 'select') {
      S.hoverCard = -1;
      for (const cd of window.SY.selectCards()) if (window.SY.inRect(x, y, cd)) S.hoverCard = cd.idx;
    }
    origMove(x, y);
  };
})();
