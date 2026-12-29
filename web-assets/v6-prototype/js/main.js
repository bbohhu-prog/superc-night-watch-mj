// 守夜工作台 demo · 启动与主循环
window.SY = window.SY || {};
(function () {
  const W = 390, H = 844;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let scale = 1, dpr = 1, view = { x: 0, y: 0 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const s = Math.min(window.innerWidth / W, window.innerHeight / H);
    scale = Math.max(0.4, Math.min(s, 1.35));
    const cw = Math.round(W * scale), ch = Math.round(H * scale);
    canvas.style.width = cw + 'px';
    canvas.style.height = ch + 'px';
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    view.scale = scale * dpr;
    view.rect = canvas.getBoundingClientRect();
  }
  window.addEventListener('resize', resize);
  resize();

  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  }

  let pointerDown = false;
  function onDown(e) {
    e.preventDefault();
    pointerDown = true;
    const p = toLogical(e);
    window.SY.pointerDown(p.x, p.y);
    if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (err) { } }
  }
  function onMove(e) {
    const p = toLogical(e);
    window.SY.pointerMove(p.x, p.y);
  }
  function onUp(e) {
    if (!pointerDown) return;
    pointerDown = false;
    const p = toLogical(e);
    window.SY.pointerUp(p.x, p.y);
  }
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  let last = performance.now();
  // ?level=0..19 直接进入前 20 关指定关卡（调试/真机验证用）
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('level')) {
      const n = Math.max(0, Math.min(19, parseInt(q.get('level'), 10) || 0));
      window.SY.startLevel(n);
    }
    if (q.has('noguide') || q.has('t')) {
      window.SY.S.guideModal = null;
    }
    if (q.has('t')) {
      const secs = Math.min(120, parseFloat(q.get('t')) || 0);
      const S = window.SY.S;
      for (let f = 0; f < secs * 60; f++) {
        window.SY.update(1 / 60);
        if (S.drag) window.SY.pointerUp(-99, -99);
      }
      if (q.has('res')) window.SY.endLevel(q.get('res') !== 'lose');
    }
  } catch (err) { }
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.05) dt = 0.05;
    window.SY.update(dt);
    ctx.save();
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    window.SY.draw(ctx);
    ctx.restore();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
