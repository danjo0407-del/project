const $ = id => document.getElementById(id), cv = $('game'), g = cv.getContext('2d');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a), lerp = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const SIZES = [20, 26, 34, 45, 58, 76, 100, 132, 150];       // 크기 단계별 햄찌 반지름
const NEED = [10, 18, 21, 22, 20, 17, 14, Infinity];           // 다음 크기까지 먹을 양
const RANKS = ['꼬르륵 햄찌', '간식 햄찌', '도시락 햄찌', '브런치 햄찌', '디저트 햄찌', '대식가 햄찌', '뷔페 햄찌', '전설의 배불뚝이'];
const START_TIME = 60, LEVEL_TIME = 11;

// ── 저장 ──
let save = { best: 0, total: 0, foods: [], hat: 0, mute: false };
try { Object.assign(save, JSON.parse(localStorage.getItem('yumyum-hamzzi') || '{}')); } catch (_) {}
const store = () => { try { localStorage.setItem('yumyum-hamzzi', JSON.stringify(save)); } catch (_) {} };

// ── 소리 ──
let ac, master, noteAt = 0, noteI = 0;
function audio() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); master = ac.createGain(); master.connect(ac.destination); master.gain.value = save.mute ? 0 : .5; }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
}
function tone(f, to, len, type = 'sine', vol = .2, at = 0) {
  if (!ac || save.mute) return;
  const t = at || ac.currentTime, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(vol, t + .008); v.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(v).connect(master); o.start(t); o.stop(t + len + .02);
}
const PENTA = [0, 2, 4, 7, 9], pitch = n => 392 * 2 ** ((PENTA[n % 5] + 12 * Math.floor(n / 5)) / 12);
const sfx = {
  eat(n) { const f = pitch(Math.min(n, 13)); tone(f, f * 1.5, .11, 'triangle', .3); tone(160, 70, .06, 'square', .06); },
  bump() { tone(190, 120, .1, 'sine', .22); },
  up() { [0, 2, 4, 5, 7].forEach((n, i) => tone(pitch(n), pitch(n), .22, 'triangle', .25, ac && ac.currentTime + i * .07)); },
  suck() { tone(180, 900, .45, 'sawtooth', .06); tone(240, 1300, .45, 'sine', .15); },
  ouch() { tone(700, 200, .28, 'square', .09); },
  hot() { tone(300, 1200, .4, 'sawtooth', .08); },
  bite() { tone(rand(210, 270), 90, .06, 'square', .06); },
  swing() { tone(260, 520, .09, 'triangle', .14); },
  punch() { tone(150, 45, .16, 'square', .22); tone(620, 1500, .3, 'sine', .12); },
  star() { for (let i = 0; i < 7; i++) tone(pitch(i + 3), pitch(i + 3), .16, 'sine', .2, ac && ac.currentTime + i * .05); },
  tick() { tone(900, 900, .05, 'sine', .15); },
  end() { [7, 5, 4, 2, 0].forEach((n, i) => tone(pitch(n), pitch(n), .35, 'triangle', .2, ac && ac.currentTime + i * .16)); },
};
// 뚱땅뚱땅 배경 음악 (-1은 쉼표)
const TUNE = [4, -1, 5, 7, -1, 5, 4, -1, 2, -1, 4, 5, -1, 4, 2, -1, 3, -1, 5, 6, -1, 8, 6, -1, 5, 4, 2, -1, 4, -1, -1, -1], BASS = [196, 165, 220, 147];
function music() {
  if (!ac || save.mute || mode !== 'play') return;
  if (noteAt < ac.currentTime) noteAt = ac.currentTime + .05;
  while (noteAt < ac.currentTime + .15) {
    const n = TUNE[noteI % 32]; if (n >= 0) tone(pitch(n), pitch(n), .2, 'triangle', .07, noteAt);
    if (noteI % 4 === 0) tone(BASS[(noteI >> 3) % 4], BASS[(noteI >> 3) % 4], .2, 'sine', .15, noteAt);
    noteI++; noteAt += S.time < 10 ? .13 : .17;
  }
}

// ── 화면 ──
let W = 0, H = 0, dpr = 1, base = 1;
function resize() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; base = clamp(Math.min(W, H) / 700, .8, 1.35); }
addEventListener('resize', resize); resize();

// ── 상태 ──
let mode = 'title', S;
const radius = () => { const i = S.lv - 1; return lerp(SIZES[i], SIZES[i + 1], i === 7 ? Math.min(1, S.xp / 40) : S.xp / NEED[i] * .7); };
const targetZoom = () => (mode === 'title' ? 92 : lerp(36, 62, (S.lv - 1) / 7)) * base / S.r;
const viewR = () => Math.hypot(W, H) / 2 / S.zoom;
function reset(lv = 1) {
  S = { lv, xp: 0, x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 0, r: SIZES[lv - 1], zoom: 1, time: START_TIME, score: 0, count: 0, combo: 0, comboT: 0, bestCombo: 0, cool: 0, suck: 0, star: 0, hot: 0, safe: 0, chew: 0, punch: 0, aim: 0, beeWait: 0, puff: 0, mouth: 0, sq: 0, walk: 0, t: 0, shake: 0, foods: [], bees: [], bits: [], texts: [], fresh: [] };
  S.r = radius(); S.zoom = targetZoom();
  for (let i = 0; i < 150; i++) spawn(true);
}
function pick() {
  const L = S.lv, roll = Math.random();
  if (mode !== 'title') { if (roll < .008) return STAR; if (L > 1 && roll < .06) return CHILI; }
  const w = FOODS.map(f => { const d = f.t - L; return d === 0 ? 4.5 : d === -1 ? 1.5 : d === -2 ? .5 : d === 1 ? 1 : d === 2 ? .3 : 0; });
  let k = Math.random() * w.reduce((a, b) => a + b); return FOODS.find((f, i) => (k -= w[i]) < 0) || FOODS[0];
}
function spawn(first) {
  const f = pick(), r = f.t ? f.r : S.r * .8, R = viewR();
  for (let i = 0; i < 8; i++) {
    const a = rand(0, TAU), d = first ? Math.sqrt(Math.random()) * R * 1.7 : R * rand(1, 1.7) + r;
    const x = S.x + Math.cos(a) * d, y = S.y + Math.sin(a) * d;
    if (first && d < S.r * 2.2 + r) continue;
    if (S.foods.some(o => Math.hypot(o.x - x, o.y - y) < (o.r + r) * 1.12)) continue;
    S.foods.push({ f, x, y, r, p: rand(0, TAU), wob: 0, eat: 0 }); return;
  }
}
function text(s, x, y, color = '#fff', size = 24) { S.texts.push({ s, x, y, color, size, t: 0 }); }
function crumbs(x, y, color, n, power = 1) { for (let i = 0; i < (calm ? 3 : n); i++) { const a = rand(0, TAU), v = rand(1, 4) * S.r * power; S.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color, r: S.r * rand(.05, .13), t: 0 }); } }

function eat(o) {
  const f = o.f; S.puff = 1; S.chew = .6; S.sq = .14; crumbs(S.x, S.y + S.r * .2, f.crumb, 7);
  if (mode === 'title') return;
  if (f === CHILI) { S.hot = 2.4; S.time -= 3; S.combo = 0; sfx.hot(); text('앗 매워! -3초', S.x, S.y - S.r * 1.7, '#ff7a55', 28); return; }
  S.combo++; S.comboT = 1.7; S.bestCombo = Math.max(S.bestCombo, S.combo); S.count++; save.total++;
  if (f === STAR) { S.star = 6; S.score += 300; sfx.star(); text('별사탕! 뭐든지 냠냠', S.x, S.y - S.r * 1.7, '#ffe066', 30); return; }
  if (f === HONEY) { S.time += 2; S.score += 200; sfx.eat(S.combo - 1); text('달콤한 꿀! +2초', S.x, S.y - S.r * 1.7, '#ffd95c', 28); return; }
  const id = FOODS.indexOf(f);
  if (!save.foods.includes(id)) { save.foods.push(id); S.fresh.push(f.name); text('처음 먹어 본 ' + f.name + '!', S.x, S.y - S.r * 2.2, '#fff3a8', 26); }
  const pts = Math.round(f.t * f.t * 10 * (1 + Math.min(S.combo, 40) / 20)); S.score += pts;
  text('+' + pts, o.x, o.y - o.r * .6, '#fff', 20); sfx.eat(S.combo - 1);
  if (S.combo % 10 === 0) text(S.combo + '연속 냠냠!', S.x, S.y - S.r * 1.7, '#ffd95c', 32);
  S.xp += f.t >= S.lv ? 1 : .5 ** (S.lv - f.t);
  if (S.xp >= NEED[S.lv - 1]) {
    S.xp = 0; S.lv++; S.time += LEVEL_TIME; S.safe = 1.5; sfx.up(); crumbs(S.x, S.y, '#ffe066', 22, 1.7);
    text(S.lv === 8 ? '케이크도 한입에!' : '쑥쑥! +' + LEVEL_TIME + '초', S.x, S.y - S.r * 1.8, '#fff', 38);
  }
}
function suck() {
  if (mode !== 'play' || S.cool > 0) return;
  S.cool = 6; S.suck = .7; sfx.suck();
  for (const b of S.bees) if (Math.hypot(b.x - S.x, b.y - S.y) < S.r * 6) { b.dizzy = 3; b.chase = 0; }
}

// 퍽! 가까운 벌을 알아서 겨누고, 없으면 보는 쪽으로 주먹을 뻗는다
function punch() {
  if (mode !== 'play' || S.punch) return;
  let near, nd = S.r * 3.6; for (const b of S.bees) if (!b.ko) { const d = Math.hypot(b.x - S.x, b.y - S.y); if (d < nd) { nd = d; near = b; } }
  S.punch = .28; S.aim = near ? Math.atan2(near.y - S.y, near.x - S.x) : Math.hypot(S.vx, S.vy) > 1 ? Math.atan2(S.vy, S.vx) : S.fx < 0 ? Math.PI : 0;
  if (!near) { sfx.swing(); return; }
  sfx.punch(); S.shake = .18; S.score += 100; S.beeWait = 5;
  Object.assign(near, { ko: .9, a: S.aim, dizzy: 1, chase: 0 });
  S.bits.push({ x: near.x, y: near.y, vx: 0, vy: 0, r: S.r, t: 0, pow: 1 }); crumbs(near.x, near.y, '#ffd24d', 12, 1.4); text('퍽! +100', near.x, near.y - S.r, '#ffe066', 34);
  S.foods.push({ f: HONEY, x: near.x + Math.cos(S.aim) * S.r, y: near.y + Math.sin(S.aim) * S.r, r: S.r * .6, p: 0, wob: 1, eat: 0 });
}

// ── 입력 ──
const keys = {}; let mouse = null, stick = null;
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code.startsWith('Arrow')) mouse = null;
  if (mode === 'play') { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) suck(); } if (e.code === 'KeyX' && !e.repeat) punch(); if (e.code === 'Escape' || e.code === 'KeyP') pause(); }
  else if (mode === 'pause' && e.code === 'Escape') resume();
});
addEventListener('keyup', e => keys[e.code] = false);
cv.addEventListener('pointerdown', e => {
  audio(); if (e.pointerType === 'mouse') { mouse = { x: e.clientX, y: e.clientY }; punch(); }
  else if (!stick) { stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} }
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') mouse = { x: e.clientX, y: e.clientY };
  else if (stick && stick.id === e.pointerId) {
    stick.x = e.clientX; stick.y = e.clientY;
    const dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy); // 손잡이가 손가락을 따라온다
    if (d > 60) { stick.x0 = stick.x - dx / d * 60; stick.y0 = stick.y - dy / d * 60; }
  }
});
const lift = e => { if (stick && stick.id === e.pointerId) stick = null; };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
for (const [id, act] of [['suck', suck], ['punch', punch]]) {
  $(id).addEventListener('pointerdown', e => { e.preventDefault(); audio(); act(); });
  $(id).addEventListener('click', e => { if (e.detail === 0) act(); });
}
function steer() {
  if (mode === 'title') { // 첫 화면에서는 햄찌가 혼자 먹으러 다닌다
    let best, bd = 1e9; for (const o of S.foods) if (!o.eat && o.f.t <= S.lv) { const d = Math.hypot(o.x - S.x, o.y - S.y) - o.r; if (d < bd) { bd = d; best = o; } }
    if (!best) return [1, 0]; const a = Math.atan2(best.y - S.y, best.x - S.x); return [Math.cos(a) * .45, Math.sin(a) * .45];
  }
  let x = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), y = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  let full = 1;
  if (!x && !y) {
    if (stick) { x = stick.x - stick.x0; y = stick.y - stick.y0; full = clamp(Math.hypot(x, y) / 36, 0, 1); if (full < .15) return [0, 0]; }
    else if (mouse) { x = mouse.x - W / 2; y = mouse.y - H / 2; const d = Math.hypot(x, y), own = S.r * S.zoom * .5; if (d < own) return [0, 0]; full = clamp((d - own) / 60, 0, 1); }
  }
  const d = Math.hypot(x, y); return d ? [x / d * full, y / d * full] : [0, 0];
}

// ── 매 순간 ──
const biteOf = o => Math.min(2, Math.floor(o.eat * 3));
function update(dt) {
  S.t += dt; for (const k of ['cool', 'suck', 'star', 'hot', 'safe', 'comboT', 'shake', 'chew', 'punch', 'beeWait']) S[k] = Math.max(0, S[k] - dt);
  if (!S.comboT) S.combo = 0;
  S.puff = Math.max(0, S.puff - dt * 1.1); S.sq = Math.max(0, S.sq - dt * .8);
  S.r = lerp(S.r, radius(), 1 - Math.exp(-dt * 5)); S.zoom = lerp(S.zoom, targetZoom(), 1 - Math.exp(-dt * 2));
  const [ix, iy] = steer(), speed = 300 * base / S.zoom * (S.hot ? 1.4 : S.star ? 1.2 : 1), k = 1 - Math.exp(-dt * 9);
  S.vx = lerp(S.vx, ix * speed, k); S.vy = lerp(S.vy, iy * speed, k); S.x += S.vx * dt; S.y += S.vy * dt;
  const go = Math.hypot(S.vx, S.vy) / speed; S.walk = go > .08 ? S.walk + dt * 15 * (.4 + go) : lerp(S.walk, Math.round(S.walk / Math.PI) * Math.PI, k);
  S.fx = lerp(S.fx, clamp(S.vx / speed, -1, 1), k); S.fy = lerp(S.fy, clamp(S.vy / speed, -1, 1), k);

  const can = S.lv + (S.star ? 1 : 0), pull = S.suck ? 6 : S.star ? 3 : 0, far = viewR() * 2.3; let open = 0;
  S.foods = S.foods.filter(o => {
    o.wob = Math.max(0, o.wob - dt * 2.5);
    const dx = S.x - o.x, dy = S.y - o.y, d = Math.hypot(dx, dy) || 1, edible = !o.f.t || o.f.t <= can;
    if (o.eat) { // 입으로 날아와서 세 번 베어 먹힌다
      const was = biteOf(o); o.eat += dt / .4; const q = 1 - Math.exp(-dt * 24);
      o.x += (S.x + S.r * S.fx * .12 - o.x) * q + S.vx * dt; o.y += (S.y - S.r * .08 - o.y) * q + S.vy * dt; S.chew = Math.max(S.chew, .15);
      if (biteOf(o) !== was) { crumbs(o.x, o.y, o.f.crumb, 4, .8); if (mode === 'play') sfx.bite(); }
      if (o.eat >= 1) { eat(o); return false; } return true;
    }
    if (d > far + o.r) return false;
    if (edible) {
      if (pull && o.f !== CHILI && d < S.r * pull) { const v = Math.min(d, S.r * 13 * dt); o.x += dx / d * v; o.y += dy / d * v; }
      if (d < S.r * 2 + o.r && o.f !== CHILI) open = 1;
      if (d < S.r * .85 + o.r * .55) o.eat = .001;
    } else {
      const min = S.r * .8 + o.r * .85;
      if (d < min) { S.x = o.x + dx / d * min; S.y = o.y + dy / d * min; if (!o.wob) { o.wob = 1; if (mode === 'play') { sfx.bump(); text('더 커져서 오세요!', o.x, o.y - o.r, '#fff', 20); } } }
    }
    return true;
  });
  S.mouth = lerp(S.mouth, S.suck ? 1.25 : S.chew ? .1 + .85 * Math.abs(Math.sin(S.t * 15)) : open * .9, 1 - Math.exp(-dt * 28));
  for (let i = S.foods.length; i < 150; i++) spawn(false);
  for (const b of S.bits) { b.t += dt * 1.8; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= .94; b.vy *= .94; } S.bits = S.bits.filter(b => b.t < 1);
  for (const t of S.texts) t.t += dt; S.texts = S.texts.filter(t => t.t < 1.1);
  if (mode !== 'play') return;

  // 꿀벌: 가까이 오면 잠깐 쫓아오다가 지친다
  const want = Math.min(4, Math.ceil((S.lv - 1) * .6));
  if (S.bees.length < want && !S.beeWait) { const a = rand(0, TAU), R = viewR() * 1.3; S.bees.push({ x: S.x + Math.cos(a) * R, y: S.y + Math.sin(a) * R, a: rand(0, TAU), chase: 0, rest: 2, dizzy: 0, flip: 1 }); }
  S.bees = S.bees.filter(b => {
    const dx = S.x - b.x, dy = S.y - b.y, d = Math.hypot(dx, dy) || 1; if (d > far) return false;
    if (b.ko) { b.ko -= dt; b.x += Math.cos(b.a) * S.r * 16 * dt; b.y += Math.sin(b.a) * S.r * 16 * dt; return b.ko > 0; }
    b.dizzy = Math.max(0, b.dizzy - dt); if (b.dizzy) return true;
    b.rest = Math.max(0, b.rest - dt);
    if (b.chase) { b.chase = Math.max(0, b.chase - dt); b.a = Math.atan2(dy, dx); if (!b.chase) { b.rest = 3; b.a += Math.PI; } }
    else { b.a += rand(-2, 2) * dt; if (!b.rest && !S.safe && d < S.r * 6.5) { b.chase = 4; text('!', b.x, b.y - S.r * .8, '#ff6b57', 40); } }
    const v = speed * (b.chase ? .66 : .3); b.x += Math.cos(b.a) * v * dt; b.y += Math.sin(b.a) * v * dt; b.flip = Math.cos(b.a) < 0 ? -1 : 1;
    if (!S.safe && !S.star && d < S.r * 1.25) {
      S.safe = 2; S.shake = .3; S.combo = 0; S.xp = Math.max(0, S.xp - 3); b.chase = 0; b.rest = 4; b.a = Math.atan2(-dy, -dx);
      sfx.ouch(); crumbs(S.x, S.y, '#fff3c4', 14, 1.4); text('따끔! 볼에서 쏟았어요', S.x, S.y - S.r * 1.7, '#ff8f7a', 26);
    }
    return true;
  });
  const before = Math.ceil(S.time); S.time -= dt; if (S.time < 10 && Math.ceil(S.time) !== before) sfx.tick();
  if (S.time <= 0) finish();
}

// ── 그리기 ──
const hash = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
function shadow(x, y, rx) { g.fillStyle = '#2f6b5c33'; g.beginPath(); g.ellipse(x, y, rx, rx * .32, 0, 0, TAU); g.fill(); }
function draw() {
  const z = S.zoom, sh = S.shake && !calm ? Math.sin(S.t * 70) * 7 * S.shake : 0;
  const cy = mode === 'title' ? H * .5 : H / 2;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#e8faf3'; g.fillRect(0, 0, W, H);
  g.setTransform(dpr * z, 0, 0, dpr * z, (W / 2 - S.x * z + sh) * dpr, (cy - S.y * z) * dpr);
  // 체크무늬 피크닉 매트: 햄찌가 커지면 무늬도 작아 보인다
  const cell = S.lv > 5 ? 220 : 110, x0 = S.x - W / 2 / z - 10, x1 = S.x + W / 2 / z + 10, y0 = S.y - cy / z - 10, y1 = S.y + (H - cy) / z + 10;
  g.fillStyle = '#9fdfcc80';
  for (let i = Math.floor(x0 / cell); i * cell < x1; i++) if (i & 1) g.fillRect(i * cell, y0, cell, y1 - y0);
  for (let j = Math.floor(y0 / cell); j * cell < y1; j++) if (j & 1) g.fillRect(x0, j * cell, x1 - x0, cell);
  for (let i = Math.floor(x0 / cell) - 1; i * cell < x1; i++) for (let j = Math.floor(y0 / cell) - 1; j * cell < y1; j++) if (!(i & 1) && !(j & 1) && hash(i, j) < .35) {
    const x = (i + .5) * cell, y = (j + .5) * cell, r = cell * .1; g.fillStyle = hash(j, i) < .5 ? '#ffc2cd' : '#ffe59a';
    for (let a = 0; a < 5; a++) { g.beginPath(); g.arc(x + Math.cos(a * TAU / 5) * r, y + Math.sin(a * TAU / 5) * r, r * .7, 0, TAU); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * .6, 0, TAU); g.fill();
  }
  if (S.star || S.suck) {
    const R = S.r * (S.suck ? 6 : 3); g.lineWidth = S.r * .09; g.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + S.t * 3, k = 1 - (S.t * 1.8 + i * .37) % 1; g.strokeStyle = S.star ? `hsla(${i * 30 + S.t * 200},95%,70%,.8)` : '#ffffffd0'; g.beginPath(); g.arc(S.x, S.y, S.r + (R - S.r) * k, a, a + .35); g.stroke(); }
  }
  const items = S.foods.filter(o => o.x + o.r * 1.3 > x0 && o.x - o.r * 1.3 < x1 && o.y + o.r * 1.3 > y0 && o.y - o.r * 1.4 < y1).map(o => ({ y: o.eat ? S.y + S.r * 1.5 : o.y + o.r * .8, o }));
  items.push({ y: S.y + S.r * .95, me: 1 }); for (const b of S.bees) items.push({ y: b.y + S.r * 1.6, b }); items.sort((a, b) => a.y - b.y);
  for (const { o, b } of items) {
    if (o) {
      const s = o.eat ? lerp(1, Math.min(1, S.r * .5 / o.r), Math.min(1, o.eat * 4)) * (1 - Math.max(0, o.eat - .8) * 3) : 1, bob = calm ? 0 : Math.sin(S.t * 3 + o.p), w = o.wob * Math.sin(o.wob * 22) * .1;
      if (!o.eat) shadow(o.x, o.y + o.r * .86, o.r * .85);
      g.save(); g.translate(o.x, o.y + o.r * .8 * s); g.rotate(w); g.scale(s * (1 - bob * .02 + w), s * (1 + bob * .03 - w)); drawFood(g, o.f, 0, -o.r * .8, o.r, o.eat ? biteOf(o) : 0); g.restore();
    } else if (b) { const y = b.y + Math.sin(S.t * 5) * S.r * .15; if (b.ko) { g.save(); g.translate(b.x, y); g.rotate(b.ko * 16); g.globalAlpha = Math.min(1, b.ko * 3); drawBee(g, 0, 0, S.r * .52, S.t, b.flip, 1); g.restore(); } else { shadow(b.x, b.y + S.r * 1.1, S.r * .4); drawBee(g, b.x, y, S.r * .52, S.t, b.flip, b.dizzy); } }
    else {
      const hop = Math.abs(Math.sin(S.walk)) * S.r * .12; shadow(S.x, S.y + S.r * .95, S.r * .95);
      if (S.safe && mode === 'play' && Math.floor(S.t * 12) % 2 && !calm) g.globalAlpha = .55;
      drawHamster(g, S.x, S.y - hop, S.r, { fx: S.fx, fy: S.fy, walk: S.walk, mouth: S.mouth, puff: S.puff, chew: S.chew ? Math.sin(S.t * 15) : 0, sq: S.sq + (S.chew && !calm ? Math.sin(S.t * 30) * .035 : 0), hot: S.hot > 0, happy: S.star > 0, blink: S.t % 3.4 < .13, fat: mode === 'title' ? .5 : (S.lv - 1) / 7, hat: save.hat });
      g.globalAlpha = 1; if (S.punch) drawPunch(g, S.x, S.y, S.r, S.aim, Math.sin(S.punch / .28 * Math.PI));
      if (S.hot) for (let i = 0; i < 5; i++) { const k = (S.t * 2.4 + i / 5) % 1, d = S.fx < 0 ? -1 : 1; g.fillStyle = ['#ff6b3d', '#ffb13d', '#ffe066'][i % 3]; g.globalAlpha = 1 - k; g.beginPath(); g.arc(S.x + d * S.r * (.7 + k * 1.5), S.y + S.r * .2 + Math.sin(i * 5 + S.t * 9) * S.r * .2 * k, S.r * (.14 + k * .25), 0, TAU); g.fill(); g.globalAlpha = 1; }
    }
  }
  for (const b of S.bits) { g.globalAlpha = 1 - b.t; g.fillStyle = b.color; if (b.pow) { const R = b.r * (.7 + b.t); shape(g, '#fff3a8', c => { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, q = i % 2 ? R * .6 : R; c.lineTo(b.x + Math.cos(a) * q, b.y + Math.sin(a) * q); } c.closePath(); }, S.r * .07); } else { g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill(); } }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textAlign = 'center'; g.lineJoin = 'round';
  for (const t of S.texts) {
    const p = Math.min(1, t.t * 9), size = t.size * p * (W < 500 ? .85 : 1), y = (t.y - S.y) * z + cy - t.t * 42; g.globalAlpha = clamp((1.1 - t.t) * 4, 0, 1);
    g.font = `${size}px Jua, sans-serif`; const half = g.measureText(t.s).width / 2 + 10, x = half * 2 > W ? W / 2 : clamp((t.x - S.x) * z + W / 2, half, W - half);
    g.lineWidth = size * .28; g.strokeStyle = INK; g.strokeText(t.s, x, y); g.fillStyle = t.color; g.fillText(t.s, x, y);
  }
  g.globalAlpha = 1;
  if (stick && mode === 'play') { g.fillStyle = '#ffffff70'; g.beginPath(); g.arc(stick.x0, stick.y0, 52, 0, TAU); g.fill(); g.fillStyle = '#ffffffd0'; g.beginPath(); g.arc(stick.x, stick.y, 24, 0, TAU); g.fill(); }
}

// ── 화면 전환 ──
let shown = {};
function put(id, v) { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } }
function hud() {
  put('lvl', '크기 ' + S.lv); put('time', Math.max(0, Math.ceil(S.time))); put('score', S.score.toLocaleString('ko') + '점');
  $('time').classList.toggle('low', S.time < 10);
  $('xp').style.transform = `scaleX(${S.lv === 8 ? 1 : S.xp / NEED[S.lv - 1]})`; $('cool').style.transform = `scaleY(${S.cool / 6})`;
  if (shown.next !== S.lv) { shown.next = S.lv; const c = $('next').getContext('2d'); c.clearRect(0, 0, 92, 92); drawFood(c, FOODS.filter(f => f.t === Math.min(8, S.lv + 1)).pop(), 46, 47, 38); }
}
function show(name) { for (const id of ['title', 'paused', 'over', 'book']) $(id).hidden = id !== name; $('hud').hidden = $('punch').hidden = $('suck').hidden = mode !== 'play'; }
function play() { audio(); mode = 'play'; mouse = stick = null; shown = {}; reset(); show(); hud(); text('냠냠 시작!', 0, -S.r * 1.8, '#fff', 38); document.activeElement?.blur(); }
function pause() { if (mode !== 'play') return; mode = 'pause'; stick = null; show('paused'); $('resume').focus(); }
function resume() { mode = 'play'; show(); document.activeElement?.blur(); }
function title() { mode = 'title'; reset(4); show('title'); }
function finish() {
  mode = 'over'; stick = null; S.time = 0; sfx.end(); const record = S.score > save.best, old = save.total - S.count; save.best = Math.max(save.best, S.score); store();
  const hat = HATS.find(h => h.need > old && h.need <= save.total);
  $('rank').textContent = RANKS[S.lv - 1]; $('total').textContent = S.score.toLocaleString('ko') + '점';
  $('detail').textContent = [`음식 ${S.count}개를 먹고 최고 ${S.bestCombo}연속 냠냠!`, record ? '새 최고 기록이에요.' : `최고 기록은 ${save.best.toLocaleString('ko')}점이에요.`, S.fresh.length ? `새로 먹어 본 음식 ${S.fresh.length}가지.` : '', hat ? `새 모자를 얻었어요: ${hat.name}!` : ''].filter(Boolean).join(' ');
  const c = $('nap').getContext('2d'); c.clearRect(0, 0, 640, 400); c.fillStyle = '#c4ece0'; c.beginPath(); c.ellipse(320, 330, 300, 62, 0, 0, TAU); c.fill();
  const ate = FOODS.filter(f => f.t <= S.lv).slice(-4); ate.forEach((f, i) => drawFood(c, f, [66, 588, 118, 540][i], [270, 275, 345, 348][i], 52));
  drawHamster(c, 320, 210, 122, { sleep: true, puff: .7, fat: 1.4, hat: save.hat });
  c.fillStyle = INK; c.font = '44px Jua, sans-serif'; c.fillText('Z', 468, 110); c.font = '30px Jua, sans-serif'; c.fillText('z', 508, 74);
  // 끝나는 순간 누르고 있던 손가락이 버튼을 건드리지 않게 잠깐 뒤에 연다
  show(); setTimeout(() => { if (mode === 'over') show('over'); }, 700);
}
function icon(paint) { const k = document.createElement('canvas'); k.width = k.height = 124; paint(k.getContext('2d')); return k; }
function book() {
  $('eaten').textContent = `지금까지 ${save.total.toLocaleString('ko')}개 냠냠, 최고 ${save.best.toLocaleString('ko')}점`;
  $('foods').replaceChildren(...FOODS.map((f, i) => { const d = document.createElement('div'), has = save.foods.includes(i); if (!has) d.className = 'no'; d.append(icon(c => drawFood(c, f, 62, 64, 51)), has ? f.name : '아직 몰라요'); return d; }));
  $('hats').replaceChildren(...HATS.map((h, i) => { const b = document.createElement('button'), has = save.total >= h.need; b.id = 'hat' + i; b.disabled = !has; b.className = has ? (save.hat === i ? 'on' : '') : 'no'; b.setAttribute('aria-pressed', save.hat === i); b.append(icon(c => drawHamster(c, 62, 76, 38, { hat: i })), has ? h.name : h.need + '개 먹기'); b.onclick = () => { save.hat = i; store(); book(); $('hat' + i).focus(); }; return b; }));
  show('book');
}
$('start').onclick = $('again').onclick = play; $('resume').onclick = resume; $('pause').onclick = pause; $('home').onclick = title; $('quit').onclick = () => { store(); title(); };
$('bookBtn').onclick = book; $('close').onclick = () => show('title');
function muteIcon() { $('waves').setAttribute('d', save.mute ? 'M17 9l5 6M22 9l-5 6' : 'M17 9q2 3 0 6M20 6.5q4 5.5 0 11'); }
$('mute').onclick = () => { save.mute = !save.mute; store(); muteIcon(); audio(); if (master) master.gain.value = save.mute ? 0 : .5; document.activeElement?.blur(); }; muteIcon();
const away = () => { for (const k in keys) keys[k] = false; pause(); if (ac && document.hidden) ac.suspend(); };
document.addEventListener('visibilitychange', () => document.hidden ? away() : ac?.resume().catch(() => {})); addEventListener('blur', away);

let last = performance.now();
function frame(now) {
  const dt = Math.min(.04, Math.max(0, (now - last) / 1000)); last = now;
  if (mode === 'play' || mode === 'title') update(dt);
  music(); draw(); if (mode === 'play') hud();
  requestAnimationFrame(frame);
}
title(); requestAnimationFrame(frame);
