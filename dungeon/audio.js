'use strict';
// 모든 소리는 실행 중에 합성합니다(음원 파일 없음). 음악은 음계 안에서 즉흥으로 만들어집니다.
const Sound = (() => {
  let ctx, out, music, noise, timer, step = 0, next = 0, theme = THEMES[0], tense = 0, note = 5;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    out = ctx.createGain(); out.gain.value = save.mute ? 0 : 0.5;
    const comp = ctx.createDynamicsCompressor(); out.connect(comp); comp.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = 0.32; music.connect(out);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    next = ctx.currentTime + 0.1;
    timer = setInterval(schedule, 120);
  }
  function tone(f0, f1, dur, type = 'sine', vol = 0.2, at = 0, dest = out) {
    if (!ctx) return;
    const t = at || ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
  }
  function hiss(dur, freq, vol = 0.2, at = 0, dest = out) {
    if (!ctx) return;
    const t = at || ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 0.5, dur + 0.02);
  }
  const pitch = (n) => { const s = theme.scale, o = Math.floor(n / s.length); return theme.root * Math.pow(2, o + s[n - o * s.length] / 12); };
  function schedule() {
    if (!ctx || document.hidden) { if (ctx) next = ctx.currentTime + 0.1; return; }
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
    const len = tense ? 0.2 : 0.3;
    while (next < ctx.currentTime + 0.35) {
      const s = step % 16;
      if (s === 0) tone(pitch(pick([0, 0, 3, 2]) - 5), pitch(-5), len * 14, 'triangle', 0.22, next, music);
      if (Math.random() < (tense ? 0.75 : s % 2 ? 0.25 : 0.6)) {
        note = clamp(note + rint(-2, 2), 2, 12);
        tone(pitch(note), pitch(note), tense ? 0.35 : 0.9, 'triangle', 0.13, next, music);
        if (!tense) tone(pitch(note) * 2, pitch(note) * 2, 0.5, 'sine', 0.05, next + len, music);
      }
      if (tense) {
        if (s % 4 === 0) tone(110, 45, 0.18, 'sine', 0.5, next, music);
        if (s % 4 === 2) hiss(0.08, 1800, 0.22, next, music);
        if (tense > 1 && s % 2) hiss(0.04, 6000, 0.12, next, music);
      }
      next += len; step++;
    }
  }
  const fx = {
    swing: () => hiss(0.13, rnd(900, 1500), 0.22), hit: () => { tone(rnd(190, 240), 70, 0.11, 'square', 0.13); hiss(0.07, 2200, 0.2); },
    crit: () => { tone(500, 120, 0.16, 'square', 0.14); hiss(0.1, 3500, 0.25); }, shoot: () => { tone(700, 260, 0.12, 'triangle', 0.18); hiss(0.08, 3000, 0.1); },
    hurt: () => { tone(160, 60, 0.25, 'sawtooth', 0.22); hiss(0.15, 500, 0.3); }, roll: () => hiss(0.22, 500, 0.25),
    die: () => { tone(300, 50, 0.25, 'triangle', 0.2); hiss(0.2, 900, 0.16); }, coin: () => { tone(900, 900, 0.07, 'sine', 0.12); tone(1350, 1350, 0.12, 'sine', 0.1, ctx && ctx.currentTime + 0.05); },
    item: () => [0, 2, 4, 7].forEach((n, i) => tone(pitch(n + 5), pitch(n + 5), 0.3, 'triangle', 0.15, ctx && ctx.currentTime + i * 0.07)),
    level: () => [0, 2, 4, 5, 7, 9].forEach((n, i) => tone(pitch(n + 5), pitch(n + 5), 0.5, 'triangle', 0.16, ctx && ctx.currentTime + i * 0.09)),
    boom: () => { tone(120, 30, 0.45, 'sine', 0.5); hiss(0.4, 300, 0.45); }, heal: () => { tone(400, 800, 0.35, 'sine', 0.18); tone(600, 1200, 0.4, 'sine', 0.1); },
    zap: () => { tone(1600, 200, 0.16, 'sawtooth', 0.1); hiss(0.12, 5000, 0.2); }, bell: () => { tone(330, 326, 1.4, 'sine', 0.3); tone(885, 880, 0.9, 'sine', 0.12); },
    gate: () => { tone(80, 50, 0.4, 'square', 0.15); hiss(0.35, 250, 0.35); }, tap: () => tone(520, 620, 0.06, 'triangle', 0.12),
  };
  const last = {};
  return {
    init, play(n) { if (!ctx || save.mute) return; const t = ctx.currentTime; if (last[n] && t - last[n] < 0.04) return; last[n] = t; fx[n](); },
    setTheme(t) { theme = t; }, setTense(v) { tense = v; },
    toggle() { save.mute = !save.mute; if (out) out.gain.value = save.mute ? 0 : 0.5; persist(); return save.mute; },
  };
})();
