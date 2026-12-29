// 守夜工作台 v6.0 阶段一 · 矢量器具 / 外挂大道具夏夜害虫 / 亮调场景插画（零颜色反推硬编码）
window.SY_ART = (() => {
  const TAU = Math.PI * 2;

  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function hexPath(c, cx, cy, r, rot = 0) {
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = rot + (Math.PI / 3) * i;
      const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath();
  }
  function softShadow(c, blur, color = 'rgba(0,0,0,.45)', oy = 4) {
    c.shadowColor = color; c.shadowBlur = blur; c.shadowOffsetY = oy;
  }
  function noShadow(c) { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0; }
  function vgrad(c, y, h, top, bottom) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, top); g.addColorStop(1, bottom);
    return g;
  }
  function hexA(hex, a) {
    if (!hex || hex[0] !== '#') return `rgba(140,150,170,${a})`;
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  // ---------- 器具与战术耗材图标 ----------
  function drawTool(c, cx, cy, s, tool) {
    c.save();
    c.translate(cx, cy);
    const line = tool.family === 'output' ? (tool.tier === 5 ? '#FF66C4' : '#FFD447')
      : tool.family === 'control' ? '#58D68D'
      : tool.family === 'device' ? '#A77BF3'
      : tool.family === 'tactical' ? '#FF6B6B'
      : '#FF9F4A';
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.strokeStyle = line; c.fillStyle = line;
    c.lineWidth = Math.max(2, s * 0.055);
    const name = (tool.def && tool.def.visualId) || tool.kind || '';

    if (name === 'racket' || name === 'racket2') {
      c.save();
      c.rotate(-0.55);
      softShadow(c, s * 0.12, 'rgba(255,212,71,.38)', 0);
      c.lineWidth = s * 0.09;
      c.beginPath(); c.moveTo(0, s * 0.44); c.lineTo(0, s * 0.05); c.stroke();
      c.beginPath(); c.ellipse(0, -s * 0.2, s * 0.3, s * 0.38, 0, 0, TAU); c.stroke();
      noShadow(c);
      c.lineWidth = s * 0.035; c.strokeStyle = 'rgba(255,247,230,.88)';
      for (let i = -2; i <= 2; i++) {
        c.beginPath(); c.moveTo(i * s * 0.11, -s * 0.48); c.lineTo(i * s * 0.11, s * 0.08); c.stroke();
        c.beginPath(); c.moveTo(-s * 0.23, -s * 0.2 + i * s * 0.12); c.lineTo(s * 0.23, -s * 0.2 + i * s * 0.12); c.stroke();
      }
      if (name === 'racket2') {
        c.strokeStyle = '#7CF2FF'; c.lineWidth = s * 0.065;
        c.beginPath(); c.ellipse(0, -s * 0.2, s * 0.37, s * 0.45, 0, 0, TAU); c.stroke();
      }
      c.restore();
      if (name === 'racket2') {
        c.fillStyle = '#FFE88A';
        c.beginPath();
        c.moveTo(s * 0.15, -s * 0.45); c.lineTo(s * 0.02, -s * 0.2);
        c.lineTo(s * 0.13, -s * 0.2); c.lineTo(s * 0.04, s * 0.03);
        c.lineTo(s * 0.28, -s * 0.25); c.lineTo(s * 0.16, -s * 0.25); c.closePath(); c.fill();
      }
    } else if (name === 'skynet') {
      // T5 等离子灭蚊天网（电塔 + 声波阵跨系超武）
      softShadow(c, s * 0.2, 'rgba(255,102,196,.65)', 0);
      c.strokeStyle = '#FF66C4'; c.lineWidth = s * 0.065;
      hexPath(c, 0, -s * 0.08, s * 0.42, Math.PI / 6); c.stroke();
      c.strokeStyle = '#7CF2FF'; c.lineWidth = s * 0.05;
      c.beginPath(); c.arc(0, -s * 0.08, s * 0.24, 0, TAU); c.stroke();
      c.fillStyle = '#FFF2A6';
      c.beginPath();
      c.moveTo(s * 0.04, -s * 0.52); c.lineTo(-s * 0.14, -s * 0.12);
      c.lineTo(-s * 0.01, -s * 0.12); c.lineTo(-s * 0.1, s * 0.24);
      c.lineTo(s * 0.18, -s * 0.16); c.lineTo(s * 0.04, -s * 0.16); c.closePath(); c.fill();
      noShadow(c);
    } else if (name === 'tower' || name === 'storm' || name === 'coiltower' || name === 'visionTower' || name === 'crusher' || name === 'warmblow') {
      // 插电常驻大塔：带机械侧翼与插电底座
      const wingPop = tool.deployAnim ? (1 + tool.deployAnim * 0.6) : 1;
      c.fillStyle = 'rgba(255,247,230,.14)';
      c.strokeStyle = line; c.lineWidth = s * 0.06;
      // 左右展开侧翼
      c.beginPath();
      c.moveTo(-s * 0.18, -s * 0.05); c.lineTo(-s * 0.36 * wingPop, -s * 0.18); c.lineTo(-s * 0.28 * wingPop, s * 0.18); c.closePath();
      c.moveTo(s * 0.18, -s * 0.05); c.lineTo(s * 0.36 * wingPop, -s * 0.18); c.lineTo(s * 0.28 * wingPop, s * 0.18); c.closePath();
      c.fill(); c.stroke();
      // 主塔身
      c.beginPath();
      c.moveTo(-s * 0.2, s * 0.42); c.lineTo(-s * 0.13, -s * 0.16);
      c.lineTo(s * 0.13, -s * 0.16); c.lineTo(s * 0.2, s * 0.42);
      c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-s * 0.28, s * 0.42); c.lineTo(s * 0.28, s * 0.42); c.stroke();
      if (name === 'tower' || name === 'storm') {
        softShadow(c, s * 0.16, 'rgba(255,212,71,.6)', 0);
        c.fillStyle = '#FFE88A';
        c.beginPath();
        c.moveTo(s * 0.02, -s * 0.56); c.lineTo(-s * 0.14, -s * 0.2);
        c.lineTo(-s * 0.02, -s * 0.2); c.lineTo(-s * 0.1, s * 0.08);
        c.lineTo(s * 0.16, -s * 0.26); c.lineTo(s * 0.03, -s * 0.26); c.closePath(); c.fill();
        if (name === 'storm') {
          c.strokeStyle = '#7CF2FF'; c.lineWidth = s * 0.04;
          c.beginPath(); c.arc(0, -s * 0.18, s * 0.42, -2.3, 0.5); c.stroke();
          c.beginPath(); c.arc(0, -s * 0.18, s * 0.48, 1.1, 2.8); c.stroke();
        }
        noShadow(c);
      } else if (name === 'coiltower') {
        c.strokeStyle = line; c.lineWidth = s * 0.05;
        c.beginPath();
        for (let a = 0; a < TAU * 2.4; a += 0.3) {
          const rad = s * 0.035 + s * 0.05 * (a / 2.4);
          const px = Math.cos(a) * rad, py = -s * 0.26 + Math.sin(a) * rad;
          a ? c.lineTo(px, py) : c.moveTo(px, py);
        }
        c.stroke();
      } else if (name === 'visionTower') {
        c.fillStyle = 'rgba(167,123,243,.3)';
        c.beginPath(); c.ellipse(0, -s * 0.28, s * 0.22, s * 0.14, 0, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = '#FFF7E6';
        c.beginPath(); c.arc(0, -s * 0.28, s * 0.07, 0, TAU); c.fill();
      } else if (name === 'warmblow') {
        c.beginPath(); c.arc(0, -s * 0.26, s * 0.16, 0, TAU); c.stroke();
        c.fillStyle = '#9FD8FF';
        c.beginPath(); c.arc(0, -s * 0.26, s * 0.07, 0, TAU); c.fill();
      } else {
        c.fillStyle = line;
        rr(c, -s * 0.26, -s * 0.38, s * 0.52, s * 0.18, s * 0.04); c.fill();
      }
    } else if (name === 'coil' || name === 'e_coil') {
      c.strokeStyle = line; c.lineWidth = s * 0.065;
      softShadow(c, s * 0.12, 'rgba(88,214,141,.4)', 0);
      if (name === 'e_coil') {
        c.fillStyle = 'rgba(88,214,141,.22)';
        rr(c, -s * 0.28, -s * 0.16, s * 0.56, s * 0.52, s * 0.12); c.fill(); c.stroke();
        c.fillStyle = '#FFE08A';
        c.beginPath(); c.arc(0, s * 0.12, s * 0.08, 0, TAU); c.fill();
        c.strokeStyle = '#98F5C4'; c.lineWidth = s * 0.05;
        for (let i = -1; i <= 1; i++) {
          c.beginPath(); c.moveTo(i * s * 0.12, -s * 0.22); c.quadraticCurveTo(i * s * 0.16, -s * 0.36, i * s * 0.1, -s * 0.46); c.stroke();
        }
      } else {
        c.beginPath();
        for (let a = 0; a < TAU * 3; a += 0.18) {
          const rad = Math.min(s * 0.04 + s * 0.045 * a, s * 0.36);
          const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
          a ? c.lineTo(px, py) : c.moveTo(px, py);
        }
        c.stroke();
      }
      noShadow(c);
    } else if (name === 'array') {
      c.strokeStyle = line; c.lineWidth = s * 0.055;
      softShadow(c, s * 0.14, 'rgba(88,214,141,.45)', 0);
      c.beginPath(); c.arc(0, 0, s * 0.32, 0, TAU); c.stroke();
      noShadow(c);
      c.beginPath(); c.arc(0, 0, s * 0.14, 0, TAU); c.stroke();
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + Math.PI / 4;
        c.beginPath(); c.arc(Math.cos(a) * s * 0.32, Math.sin(a) * s * 0.32, s * 0.06, 0, TAU); c.fill();
      }
    } else if (name === 'goggles' || name === 'binocular') {
      c.strokeStyle = line; c.lineWidth = s * 0.065;
      c.fillStyle = 'rgba(167,123,243,.24)';
      if (name === 'goggles') {
        c.beginPath(); c.arc(-s * 0.16, 0, s * 0.16, 0, TAU); c.fill(); c.stroke();
        c.beginPath(); c.arc(s * 0.16, 0, s * 0.16, 0, TAU); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(-s * 0.02, 0); c.lineTo(s * 0.02, 0); c.stroke();
      } else {
        rr(c, -s * 0.28, -s * 0.16, s * 0.23, s * 0.34, s * 0.05); c.fill(); c.stroke();
        rr(c, s * 0.05, -s * 0.16, s * 0.23, s * 0.34, s * 0.05); c.fill(); c.stroke();
      }
    } else if (name === 'heater' || name === 'dehumid') {
      c.strokeStyle = line; c.lineWidth = s * 0.06;
      c.fillStyle = 'rgba(167,123,243,.18)';
      rr(c, -s * 0.26, -s * 0.18, s * 0.52, s * 0.5, s * 0.07); c.fill(); c.stroke();
      c.beginPath(); c.arc(0, s * 0.07, s * 0.13, 0, TAU); c.stroke();
    } else if (name === 'hammer' || name === 'pincer') {
      c.strokeStyle = line; c.lineWidth = s * 0.08;
      if (name === 'hammer') {
        c.save(); c.rotate(-0.45);
        c.beginPath(); c.moveTo(0, s * 0.4); c.lineTo(0, -s * 0.02); c.stroke();
        rr(c, -s * 0.24, -s * 0.24, s * 0.48, s * 0.22, s * 0.05); c.fill();
        c.restore();
      } else {
        c.beginPath(); c.moveTo(-s * 0.26, -s * 0.24); c.quadraticCurveTo(0, -s * 0.36, -s * 0.05, 0); c.stroke();
        c.beginPath(); c.moveTo(s * 0.26, -s * 0.24); c.quadraticCurveTo(0, -s * 0.36, s * 0.05, 0); c.stroke();
        c.beginPath(); c.moveTo(-s * 0.08, 0); c.lineTo(-s * 0.16, s * 0.34); c.moveTo(s * 0.08, 0); c.lineTo(s * 0.16, s * 0.34); c.stroke();
      }
    } else if (name === 'battery' || name === 'battery2' || name === 'battery3') {
      const col = name === 'battery3' ? '#FF66C4' : name === 'battery2' ? '#38BDF8' : '#FF9F4A';
      c.strokeStyle = col; c.lineWidth = s * 0.06;
      c.fillStyle = name === 'battery3' ? 'rgba(255,102,196,.28)' : name === 'battery2' ? 'rgba(56,189,248,.26)' : 'rgba(255,159,74,.24)';
      if (name === 'battery2') {
        // 双芯快充电池（双联电芯）
        rr(c, -s * 0.32, -s * 0.26, s * 0.28, s * 0.56, s * 0.06); c.fill(); c.stroke();
        rr(c, s * 0.04, -s * 0.26, s * 0.28, s * 0.56, s * 0.06); c.fill(); c.stroke();
        c.fillStyle = col;
        rr(c, -s * 0.24, -s * 0.36, s * 0.12, s * 0.09, s * 0.02); c.fill();
        rr(c, s * 0.12, -s * 0.36, s * 0.12, s * 0.09, s * 0.02); c.fill();
      } else {
        rr(c, -s * 0.24, -s * 0.28, s * 0.48, s * 0.60, s * 0.08); c.fill(); c.stroke();
        c.fillStyle = col;
        rr(c, -s * 0.10, -s * 0.38, s * 0.20, s * 0.10, s * 0.02); c.fill();
        if (name === 'battery3') {
          c.strokeStyle = '#FFE08A'; c.lineWidth = s * 0.04;
          c.beginPath(); c.arc(0, s * 0.02, s * 0.38, 0, TAU); c.stroke();
        }
      }
      c.fillStyle = '#FFE88A';
      c.beginPath();
      c.moveTo(s * 0.04, -s * 0.18); c.lineTo(-s * 0.11, s * 0.05);
      c.lineTo(-s * 0.01, s * 0.05); c.lineTo(-s * 0.08, s * 0.24);
      c.lineTo(s * 0.13, -s * 0.02); c.lineTo(s * 0.02, -s * 0.02); c.closePath(); c.fill();
    } else if (name === 'charger') {
      c.strokeStyle = '#FF9F4A'; c.lineWidth = s * 0.06;
      c.fillStyle = 'rgba(255,159,74,.26)';
      rr(c, -s * 0.3, 0, s * 0.6, s * 0.34, s * 0.08); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-s * 0.12, 0); c.lineTo(-s * 0.12, -s * 0.2); c.stroke();
      c.beginPath(); c.moveTo(s * 0.12, 0); c.lineTo(s * 0.12, -s * 0.2); c.stroke();
      c.fillStyle = '#7CF2FF';
      c.beginPath(); c.arc(0, -s * 0.3, s * 0.11, 0, TAU); c.fill();
    } else if (name === 'ring') {
      c.strokeStyle = '#FFE88A'; c.lineWidth = s * 0.065;
      c.beginPath(); c.arc(0, 0, s * 0.32, 0, TAU); c.stroke();
      c.beginPath(); c.arc(0, 0, s * 0.14, 0, TAU); c.stroke();
    } else if (name === 'spread') {
      c.strokeStyle = '#FFE88A'; c.lineWidth = s * 0.06;
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + Math.PI / 4;
        c.beginPath(); c.moveTo(Math.cos(a) * s * 0.12, Math.sin(a) * s * 0.12); c.lineTo(Math.cos(a) * s * 0.36, Math.sin(a) * s * 0.36); c.stroke();
      }
    } else if (name === 'extend') {
      c.strokeStyle = '#7CF29C'; c.lineWidth = s * 0.06;
      c.beginPath(); c.arc(0, 0, s * 0.34, 0, TAU); c.stroke();
      c.lineWidth = s * 0.08;
      c.beginPath(); c.moveTo(-s * 0.14, 0); c.lineTo(s * 0.14, 0); c.moveTo(0, -s * 0.14); c.lineTo(0, s * 0.14); c.stroke();
    } else if (name === 'spray_can') {
      // 红色杀虫气雾罐
      c.fillStyle = '#E84855'; c.strokeStyle = '#FFF3D8'; c.lineWidth = s * 0.05;
      rr(c, -s * 0.18, -s * 0.14, s * 0.36, s * 0.54, s * 0.07); c.fill(); c.stroke();
      c.fillStyle = '#FFD447';
      rr(c, -s * 0.09, -s * 0.30, s * 0.18, s * 0.16, s * 0.04); c.fill();
      c.strokeStyle = '#FF9F4A'; c.lineWidth = s * 0.05;
      c.beginPath(); c.moveTo(s * 0.12, -s * 0.24); c.lineTo(s * 0.34, -s * 0.38); c.moveTo(s * 0.12, -s * 0.22); c.lineTo(s * 0.36, -s * 0.18); c.stroke();
    } else if (name === 'sticky_pad') {
      // 强力黄胶粘蚊板
      c.fillStyle = '#FFD447'; c.strokeStyle = '#7A4E08'; c.lineWidth = s * 0.055;
      rr(c, -s * 0.32, -s * 0.22, s * 0.64, s * 0.46, s * 0.08); c.fill(); c.stroke();
      c.fillStyle = '#FFF5C0';
      rr(c, -s * 0.23, -s * 0.13, s * 0.46, s * 0.28, s * 0.04); c.fill();
      c.fillStyle = '#3A2A1A';
      c.beginPath(); c.arc(-s * 0.08, 0, s * 0.05, 0, TAU); c.arc(s * 0.1, s * 0.03, s * 0.04, 0, TAU); c.fill();
    } else if (name === 'floral_shield') {
      // 经典绿玻璃花露水护盾瓶
      c.fillStyle = '#38B87C'; c.strokeStyle = '#CFFCE6'; c.lineWidth = s * 0.05;
      rr(c, -s * 0.18, -s * 0.12, s * 0.36, s * 0.52, s * 0.12); c.fill(); c.stroke();
      c.fillStyle = '#FFD447';
      rr(c, -s * 0.08, -s * 0.32, s * 0.16, s * 0.20, s * 0.04); c.fill();
      c.fillStyle = '#FFF7E6';
      c.beginPath(); c.arc(0, s * 0.14, s * 0.08, 0, TAU); c.fill();
    } else {
      c.beginPath(); c.arc(0, 0, s * 0.28, 0, TAU); c.stroke();
    }
    c.restore();
  }

  // ---------- 微缩居家外挂大道具（占虫体视觉面积 55%~75%，PvZ 隐喻原则） ----------
  function drawHouseholdProp(c, propId, s, whiteFlash) {
    if (!propId || propId === 'none') return;
    if (whiteFlash) {
      c.fillStyle = '#FFFFFF';
      c.beginPath(); c.arc(s * 0.12, -s * 0.08, s * 0.58, 0, TAU); c.fill();
      return;
    }
    if (propId === 'bottle_cap') {
      // 巨型锯齿啤酒铁瓶盖护盾（顶在胸前，占比 ~65%）
      c.save();
      c.translate(s * 0.24, -s * 0.02);
      const R = s * 0.62;
      c.fillStyle = '#D94E34';
      c.strokeStyle = '#F5FAFF';
      c.lineWidth = 2;
      c.beginPath();
      const teeth = 14;
      for (let i = 0; i < teeth * 2; i++) {
        const rad = i % 2 === 0 ? R : R * 0.86;
        const a = (i / (teeth * 2)) * TAU;
        const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
        i ? c.lineTo(px, py) : c.moveTo(px, py);
      }
      c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#F2795E';
      c.beginPath(); c.arc(0, 0, R * 0.66, 0, TAU); c.fill();
      c.strokeStyle = '#FFE599'; c.lineWidth = 1.6;
      c.beginPath(); c.arc(0, 0, R * 0.45, -2.4, -0.5); c.stroke();
      c.restore();
    } else if (propId === 'straw') {
      // 红白斜纹弯头塑料吸管长枪
      c.save();
      c.translate(s * 0.05, s * 0.18);
      c.rotate(0.08);
      c.strokeStyle = '#FFFFFF'; c.lineWidth = s * 0.24; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-s * 0.65, 0); c.lineTo(s * 0.55, 0); c.lineTo(s * 0.82, s * 0.24); c.stroke();
      c.strokeStyle = '#E84855'; c.lineWidth = s * 0.22;
      c.setLineDash([s * 0.18, s * 0.18]);
      c.beginPath(); c.moveTo(-s * 0.62, 0); c.lineTo(s * 0.55, 0); c.lineTo(s * 0.80, s * 0.23); c.stroke();
      c.setLineDash([]);
      c.restore();
    } else if (propId === 'tin_foil') {
      // 银亮折痕烧烤锡纸背甲
      c.save();
      c.fillStyle = '#CFD8E3'; c.strokeStyle = '#536273'; c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(-s * 0.62, s * 0.16); c.lineTo(-s * 0.34, -s * 0.48);
      c.lineTo(s * 0.24, -s * 0.52); c.lineTo(s * 0.58, -s * 0.05);
      c.lineTo(s * 0.28, s * 0.34); c.lineTo(-s * 0.35, s * 0.32); c.closePath();
      c.fill(); c.stroke();
      c.strokeStyle = '#FFFFFF'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(-s * 0.28, -s * 0.36); c.lineTo(s * 0.02, s * 0.22); c.lineTo(s * 0.32, -s * 0.28); c.stroke();
      c.restore();
    } else if (propId === 'coin_battery') {
      // 蓝光 CR2032 纽扣电池背包
      c.save();
      c.translate(-s * 0.12, -s * 0.32);
      softShadow(c, 8, 'rgba(0,225,255,.75)', 0);
      c.fillStyle = '#00E1FF'; c.strokeStyle = '#FFFFFF'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(0, 0, s * 0.46, s * 0.30, -0.2, 0, TAU); c.fill(); c.stroke();
      noShadow(c);
      c.strokeStyle = '#083344'; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(-s * 0.14, 0); c.lineTo(s * 0.14, 0); c.moveTo(0, -s * 0.12); c.lineTo(0, s * 0.12); c.stroke();
      c.restore();
    } else if (propId === 'soap_bubble') {
      // 彩虹高光透明肥皂泡（包裹全身）
      c.save();
      const R = s * 0.92;
      const g = c.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R);
      g.addColorStop(0, 'rgba(255,255,255,.45)');
      g.addColorStop(0.65, 'rgba(110,215,255,.22)');
      g.addColorStop(0.88, 'rgba(255,140,220,.38)');
      g.addColorStop(1, 'rgba(140,255,210,.55)');
      c.fillStyle = g;
      c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
      c.strokeStyle = '#FFFFFF'; c.lineWidth = 2;
      c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.85)';
      c.beginPath(); c.ellipse(-R * 0.36, -R * 0.38, R * 0.22, R * 0.11, -0.6, 0, TAU); c.fill();
      c.restore();
    }
  }

  // 破盾瞬间旋转高抛弹飞的外挂物（350ms 动效）
  function drawFlyProp(c, propId, x, y, rot, s, alpha = 1) {
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y);
    c.rotate(rot);
    drawHouseholdProp(c, propId, s, false);
    c.restore();
  }

  // ---------- 夏夜害虫多物种绘制（深色虫体 + 2px 冷白轮廓亮边 Rim Light + 外挂大道具） ----------
  function drawMosquito(c, cx, cy, s, sp, st = {}) {
    const species = sp || {};
    const vid = species.visualId || 'mosquito';
    const alpha = st.alpha == null ? 1 : st.alpha;
    const wf = !!st.whiteFlash;
    const sqX = st.squash ? 1 + st.squash * 0.22 : 1;
    const sqY = st.squash ? 1 - st.squash * 0.18 : 1;
    const wingPh = st.wing || 0;
    const flap = 0.5 + Math.abs(wingPh) * 0.5;
    const face = st.face || 1;
    const roll = st.roll || 0;
    const bodyCol = wf ? '#FFFFFF' : (species.tone || '#221E22');
    const accCol = wf ? '#FFFFFF' : (species.accent || '#E05A47');
    const rimCol = '#F5FAFF';

    c.save();
    c.translate(cx, cy);
    c.globalAlpha = alpha;
    c.rotate(roll * 0.45);
    c.scale((face >= 0 ? 1 : -1) * sqX, sqY);

    if (vid === 'fruitfly') {
      // 3 只紧凑盘旋的果蝇微群（总包围盒 >= 38px）
      const offsets = [[-s * 0.34, -s * 0.18], [s * 0.32, -s * 0.08], [-s * 0.02, s * 0.30]];
      offsets.forEach(([ox, oy], idx) => {
        c.save();
        c.translate(ox, oy + Math.sin(wingPh * 1.5 + idx * 2) * 2.2);
        const fs = s * 0.42;
        if (!wf) {
          c.fillStyle = 'rgba(245,252,255,.78)';
          c.beginPath(); c.ellipse(-fs * 0.1, -fs * 0.48, fs * 0.55 * flap, fs * 0.24, -0.3, 0, TAU); c.fill();
        }
        c.fillStyle = bodyCol; c.strokeStyle = rimCol; c.lineWidth = 1.8;
        c.beginPath(); c.ellipse(0, 0, fs * 0.62, fs * 0.42, 0, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = wf ? '#FFFFFF' : '#FF5E3A';
        c.beginPath(); c.arc(fs * 0.42, -fs * 0.06, fs * 0.22, 0, TAU); c.fill();
        c.restore();
      });
      c.restore();
      return;
    }

    if (vid === 'cockroach') {
      // 油亮飞天大蟑螂（跨物种 2x 精英：宽扁红褐油亮背甲 + 6 条刺腿 + 超长双触须）
      c.strokeStyle = wf ? '#FFFFFF' : '#2D1006'; c.lineWidth = 2.2;
      for (let i = -1; i <= 1; i++) {
        c.beginPath(); c.moveTo(i * s * 0.24, -s * 0.2); c.lineTo(i * s * 0.34 - s * 0.1, -s * 0.62); c.stroke();
        c.beginPath(); c.moveTo(i * s * 0.24, s * 0.2); c.lineTo(i * s * 0.34 - s * 0.1, s * 0.62); c.stroke();
      }
      // 展开透明飞翅
      if (!wf) {
        c.fillStyle = 'rgba(255,235,205,.55)';
        c.beginPath(); c.ellipse(-s * 0.12, -s * 0.42 * flap, s * 0.62, s * 0.22, -0.25, 0, TAU); c.fill();
        c.beginPath(); c.ellipse(-s * 0.12, s * 0.42 * flap, s * 0.62, s * 0.22, 0.25, 0, TAU); c.fill();
      }
      // 油亮背甲 + 2px 冷白轮廓亮边
      c.fillStyle = bodyCol; c.strokeStyle = rimCol; c.lineWidth = 2.2;
      c.beginPath(); c.ellipse(-s * 0.05, 0, s * 0.72, s * 0.42, 0, 0, TAU); c.fill(); c.stroke();
      if (!wf) {
        c.fillStyle = accCol;
        c.beginPath(); c.ellipse(-s * 0.08, -s * 0.06, s * 0.52, s * 0.20, 0, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,.35)';
        c.beginPath(); c.ellipse(-s * 0.12, -s * 0.14, s * 0.36, s * 0.08, 0, 0, TAU); c.fill();
      }
      // 长触须
      c.strokeStyle = wf ? '#FFFFFF' : '#3B1406'; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(s * 0.62, -s * 0.08); c.quadraticCurveTo(s * 0.95, -s * 0.45, s * 1.15, -s * 0.25); c.stroke();
      c.beginPath(); c.moveTo(s * 0.62, s * 0.08); c.quadraticCurveTo(s * 0.95, s * 0.45, s * 1.15, s * 0.25); c.stroke();
      c.restore();
      return;
    }

    if (vid === 'spider') {
      // 织网游猎巨蛛（8 足 + 紫黑纺锤腹 + 吐丝尾标）
      c.strokeStyle = wf ? '#FFFFFF' : '#1B1124'; c.lineWidth = 2.4;
      for (let i = 0; i < 4; i++) {
        const ax = -s * 0.2 + i * s * 0.18;
        const wob = Math.sin(wingPh + i) * s * 0.06;
        c.beginPath(); c.moveTo(ax, -s * 0.15); c.lineTo(ax - s * 0.12, -s * 0.62 + wob); c.lineTo(ax + s * 0.08, -s * 0.78); c.stroke();
        c.beginPath(); c.moveTo(ax, s * 0.15); c.lineTo(ax - s * 0.12, s * 0.62 - wob); c.lineTo(ax + s * 0.08, s * 0.78); c.stroke();
      }
      c.fillStyle = bodyCol; c.strokeStyle = rimCol; c.lineWidth = 2.2;
      c.beginPath(); c.ellipse(-s * 0.22, 0, s * 0.50, s * 0.42, 0, 0, TAU); c.fill(); c.stroke();
      c.beginPath(); c.arc(s * 0.34, 0, s * 0.26, 0, TAU); c.fill(); c.stroke();
      if (!wf) {
        c.fillStyle = '#E066FF';
        c.beginPath(); c.arc(-s * 0.24, 0, s * 0.16, 0, TAU); c.fill();
        c.fillStyle = '#FF3B30';
        c.beginPath(); c.arc(s * 0.46, -s * 0.09, s * 0.06, 0, TAU); c.arc(s * 0.46, s * 0.09, s * 0.06, 0, TAU); c.fill();
      }
      c.restore();
      return;
    }

    // 标准道具蚊 / 隐身蛾 / 大水牛蚊王（Boss）
    const isBoss = vid === 'boss_king';
    // 亮白半透双翅
    if (!wf) {
      c.fillStyle = vid === 'hidden_moth' ? 'rgba(196,172,255,.78)' : 'rgba(245,250,255,.88)';
      c.strokeStyle = 'rgba(40,55,80,.45)'; c.lineWidth = 1.2;
      c.beginPath();
      c.ellipse(-s * 0.08, -s * 0.36 - wingPh * s * 0.1, s * 0.58 * flap, s * (vid === 'hidden_moth' ? 0.32 : 0.20), -0.32, 0, TAU);
      c.fill(); c.stroke();
    }
    // 三对弯折细腿
    c.strokeStyle = wf ? '#FFFFFF' : '#1A181B'; c.lineWidth = isBoss ? 2.8 : 1.8;
    for (let i = 0; i < 3; i++) {
      const bx = s * (0.16 - i * 0.22);
      c.beginPath(); c.moveTo(bx, s * 0.16); c.quadraticCurveTo(bx - s * 0.06, s * 0.48, bx - s * 0.18, s * 0.62); c.stroke();
    }
    // 腹部 + 胸部 + 头部（统一包裹 2px 冷白轮廓亮边 Rim Light）
    c.fillStyle = bodyCol; c.strokeStyle = rimCol; c.lineWidth = isBoss ? 2.8 : 2.0;
    c.beginPath(); c.ellipse(-s * 0.28, s * 0.05, s * 0.48, s * 0.26, 0.06, 0, TAU); c.fill(); c.stroke();
    if (!wf) {
      c.fillStyle = accCol;
      for (let i = -1; i <= 1; i++) {
        c.fillRect(-s * 0.32 + i * s * 0.16, -s * 0.12, s * 0.07, s * 0.32);
      }
    }
    c.fillStyle = bodyCol;
    c.beginPath(); c.ellipse(s * 0.18, 0, s * 0.25, s * 0.22, 0, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.arc(s * 0.44, -s * 0.03, s * 0.17, 0, TAU); c.fill(); c.stroke();
    // 醒目怒目与长喙
    if (!wf) {
      c.fillStyle = isBoss ? '#FFD447' : '#FFFFFF';
      c.beginPath(); c.arc(s * 0.49, -s * 0.07, s * 0.07, 0, TAU); c.fill();
    }
    c.strokeStyle = wf ? '#FFFFFF' : bodyCol; c.lineWidth = isBoss ? 3.2 : 2.0;
    c.beginPath(); c.moveTo(s * 0.56, 0); c.lineTo(s * 0.92, s * 0.10); c.stroke();

    // 大水牛蚊王专属王冠双角
    if (isBoss && !wf) {
      c.fillStyle = '#FFD447'; c.strokeStyle = '#6B2000'; c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(s * 0.28, -s * 0.18); c.lineTo(s * 0.44, -s * 0.62); c.lineTo(s * 0.52, -s * 0.20); c.closePath();
      c.fill(); c.stroke();
    }

    // 绘制外挂生活大道具（若护盾尚未被击飞，或属于非护盾常驻道具）
    if (st.propAlive !== false) {
      drawHouseholdProp(c, species.propId, s, wf);
    }

    c.restore();

    if (st.spotted) {
      c.save();
      c.strokeStyle = '#A77BF3'; c.lineWidth = 2;
      c.setLineDash([5, 4]);
      c.beginPath(); c.arc(cx, cy, s * 1.05, 0, TAU); c.stroke();
      c.setLineDash([]);
      c.restore();
    }
  }

  // ---------- 基础 UI 图标 ----------
  function drawCoin(c, cx, cy, r) {
    c.save();
    softShadow(c, r * 0.45, 'rgba(255,159,67,.5)', r * 0.1);
    const g = c.createLinearGradient(cx, cy - r, cx, cy + r);
    g.addColorStop(0, '#FFE08A'); g.addColorStop(0.5, '#FFC857'); g.addColorStop(1, '#F09B2E');
    c.fillStyle = g;
    c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
    noShadow(c);
    c.strokeStyle = 'rgba(120,70,10,.65)'; c.lineWidth = Math.max(1, r * 0.12);
    c.beginPath(); c.arc(cx, cy, r * 0.8, 0, TAU); c.stroke();
    c.restore();
  }
  function drawHeart(c, cx, cy, r, full = true) {
    c.save();
    c.translate(cx, cy);
    c.beginPath();
    c.moveTo(0, r * 0.75);
    c.bezierCurveTo(-r * 1.25, -r * 0.15, -r * 0.7, -r * 0.95, 0, -r * 0.35);
    c.bezierCurveTo(r * 0.7, -r * 0.95, r * 1.25, -r * 0.15, 0, r * 0.75);
    c.closePath();
    c.fillStyle = full ? '#FF6B6B' : '#3a4761'; c.fill();
    c.restore();
  }
  function drawLock(c, cx, cy, s, color = '#FFC857') {
    c.save();
    c.strokeStyle = color; c.lineWidth = s * 0.18;
    c.beginPath(); c.arc(cx, cy - s * 0.18, s * 0.26, Math.PI, TAU); c.stroke();
    c.fillStyle = color;
    rr(c, cx - s * 0.34, cy - s * 0.1, s * 0.68, s * 0.52, s * 0.12); c.fill();
    c.restore();
  }

  // 选关卡片亮调微缩场景缩略图
  function drawSceneArt(c, x, y, w, h, scene, t = 0) {
    c.save();
    rr(c, x, y, w, h, 12); c.clip();
    const palettes = {
      day: ['#BFE0F5', '#EDE0C8'],
      night: ['#A9BCD4', '#CBD6E4'],
      rain: ['#B3CBD2', '#CFE0DD'],
      store: ['#DFD3C3', '#C9B9A3'],
    };
    const pal = palettes[scene] || palettes.day;
    c.fillStyle = vgrad(c, y, h, pal[0], pal[1]);
    c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(130,98,64,.35)';
    c.fillRect(x, y + h * 0.68, w, h * 0.32);
    const demoSp = scene === 'night' ? { visualId: 'hidden_moth', tone: '#261C38', accent: '#9B7EDE' }
      : scene === 'rain' ? { visualId: 'cockroach', tone: '#4A1E0C', accent: '#C85A17' }
      : scene === 'store' ? { visualId: 'boss_king', propId: 'bottle_cap', tone: '#2B1414', accent: '#FF4B3E' }
      : { visualId: 'mosquito', propId: 'bottle_cap', tone: '#202630', accent: '#D94E34' };
    drawMosquito(c, x + w * 0.55, y + h * 0.48, 16, demoSp, { wing: Math.sin(t * 8) });
    c.restore();
  }

  return {
    rr, hexPath, softShadow, noShadow, vgrad, hexA,
    drawTool, drawMosquito, drawFlyProp, drawCoin, drawHeart, drawLock, drawSceneArt,
  };
})();
