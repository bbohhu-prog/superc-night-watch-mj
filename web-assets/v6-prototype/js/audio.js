// 守夜工作台 v6.0 阶段一 · 纯原生 WebAudio 四层防疲劳声学合成器（0 外部音频体积）
window.SY_AUDIO = (() => {
  let ctx = null, muted = false, noiseBuf = null, buzzNode = null, buzzGain = null, lastZapAt = 0;

  function ensure() {
    if (muted) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try {
        ctx = new AC();
        const len = Math.floor(ctx.sampleRate * 0.16);
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
      } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { } }
    return ctx;
  }

  function unlock() { ensure(); }
  function setMuted(v) {
    muted = !!v;
    if (muted && buzzGain && ctx) { try { buzzGain.gain.setTargetAtTime(0, ctx.currentTime, 0.02); } catch (e) { } }
  }
  function isMuted() { return muted; }
  function toggleMute() { setMuted(!muted); if (!muted) playClick(); return muted; }
  function randPitch(span = 0.08) { return 1 + (Math.random() * 2 - 1) * span; }
  function comboRate(n) { return Math.pow(1.0595, Math.min(Math.max(1, n) - 1, 12)); }

  function tone(freq0, freq1, dur, type = 'triangle', vol = 0.14, delay = 0) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq0, t0);
    if (freq1 && freq1 !== freq0) o.frequency.exponentialRampToValueAtTime(freq1, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.01);
  }

  function playZap(tier = 1, isKill = false) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    if (now - lastZapAt < 0.026) return;
    lastZapAt = now;
    const p = randPitch(0.08);
    const vol = Math.min(0.30, (0.13 + tier * 0.03) * (isKill ? 1.2 : 0.85));
    tone(126 * p, 46, 0.068, 'triangle', vol);
    if (noiseBuf) {
      const src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
      src.buffer = noiseBuf; src.playbackRate.value = p * (isKill ? 1.12 : 1.0);
      bp.type = 'bandpass'; bp.frequency.setValueAtTime(2450 * p, now); bp.Q.value = 2.2;
      g.gain.setValueAtTime(vol * 1.15, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (isKill ? 0.11 : 0.065));
      src.connect(bp); bp.connect(g); g.connect(c.destination);
      src.start(now); src.stop(now + 0.12);
    }
  }

  function playCombo(comboN = 1) {
    const base = 523.25 * comboRate(comboN);
    const notes = (comboN >= 5 && comboN % 5 === 0) ? [base, base * 1.2599, base * 1.4983] : [base];
    notes.forEach((f, i) => tone(f, f, 0.16 + i * 0.03, i === 0 ? 'sine' : 'triangle', 0.11 / (i * 0.5 + 1), i * 0.018));
  }

  function playMerge(newTier = 2) {
    tone(920, 320, 0.024, 'square', 0.11, 0);
    tone(280, 760 + newTier * 95, 0.21, 'triangle', 0.16, 0.015);
    if (newTier >= 3) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, f, 0.28, 'triangle', 0.09, 0.08 + i * 0.045));
    }
  }

  function playArmorClink() { tone(1920 * randPitch(0.05), 1180, 0.062, 'sine', 0.12); }
  function playPropBreak(propId) {
    const bubble = propId === 'soap_bubble';
    tone(bubble ? 720 : 540, bubble ? 1480 : 190, 0.11, bubble ? 'sine' : 'sawtooth', 0.17);
  }
  function playOvercharge() {
    [220, 440, 660, 880].forEach((f, i) => tone(f, f * 1.5, 0.36, 'sawtooth', 0.08 / (i * 0.4 + 1)));
    playZap(4, true);
  }
  function playBreaker(stepIdx = 0) {
    const m = Math.pow(1.0595, stepIdx * 2);
    tone(180 * m, 720 * m, 0.20, 'sawtooth', 0.19);
    playZap(3, true);
  }
  function playClick() { tone(640, 640, 0.038, 'sine', 0.08); }

  function updateBuzz(dangerIntensity = 0) {
    if (muted || !ctx || ctx.state !== 'running') return;
    const target = Math.max(0, Math.min(0.05, dangerIntensity * 0.04));
    if (target > 0.002 && !buzzNode) {
      try {
        buzzNode = ctx.createOscillator();
        const bp = ctx.createBiquadFilter();
        buzzGain = ctx.createGain();
        buzzNode.type = 'sawtooth'; buzzNode.frequency.value = 435;
        bp.type = 'bandpass'; bp.frequency.value = 920; bp.Q.value = 4.5;
        buzzGain.gain.value = 0;
        buzzNode.connect(bp); bp.connect(buzzGain); buzzGain.connect(ctx.destination);
        buzzNode.start();
      } catch (e) { buzzNode = null; }
    }
    if (buzzGain && ctx) buzzGain.gain.setTargetAtTime(target, ctx.currentTime, target <= 0.001 ? 0.015 : 0.08);
  }

  return {
    unlock, setMuted, isMuted, toggleMute, comboRate,
    playZap, playCombo, playMerge, playArmorClink, playPropBreak, playOvercharge, playBreaker, playClick, updateBuzz,
  };
})();
