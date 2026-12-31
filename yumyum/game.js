const $ = id => document.getElementById(id), cv = $('game'), g = cv.getContext('2d');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a), lerp = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── 저장 ──
let save = { best: 0, total: 0, foods: [], len: 0, hat: 0, mute: false };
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
    noteI++; noteAt += .17;
  }
}

// ── 화면 ──
let W = 0, H = 0, dpr = 1, base = 1;
function resize() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; base = clamp(Math.min(W, H) / 700, .7, 1.35); }
addEventListener('resize', resize); resize();

// ── 쿠키 지렁이 ──
const ARENA = 2600, FOOD_COUNT = 950, STEP = 6, SPEED = 190;
const VALUE = [1, 1, 2, 2, 3, 3, 4, 4, 6, 6, 9, 9, 13, 20];            // 음식마다 늘어나는 길이
const FOOD_R = [12, 15, 17, 18, 21, 21, 26, 27, 31, 32, 38, 40, 48, 62];
const RIVALS = [
  ['딸기공주', '#ff94b3', '#b8486c'], ['민트초코', '#86d9b8', '#3b8a70'], ['코코아', '#96603f', '#4b2718'], ['레몬톡톡', '#ffdc66', '#b07f12'], ['블루베리군', '#939bf0', '#4a4fa8'], ['말차대장', '#a9c860', '#5f7a28'],
  ['우유식빵', '#fff0d6', '#b5895c'], ['레드벨벳', '#e05a50', '#8a1f1d'], ['포도젤리', '#c792ec', '#7a3fa8'], ['꿀떡이', '#ffb7a0', '#c0644a'], ['흑임자', '#a3a0a8', '#514d58'], ['소다맛', '#7fd0f2', '#2f7fa6'],
];
let mode = 'title', S;
function beads(dough, edge) { // 몸통 한 마디 그림 두 가지: 설탕 줄무늬와 단추
  return [0, 1].map(kind => { const k = document.createElement('canvas'); k.width = k.height = 128; const c = k.getContext('2d'); c.translate(64, 64);
    shape(c, edge, oval(0, 0, 62), 0); shape(c, dough, oval(0, 0, 49), 0); shape(c, '#ffffff38', oval(-14, -20, 22, 13, -.5), 0);
    if (kind) shape(c, '#df5cf5', oval(0, 2, 13, 11, -.4), 0); else curve(c, '#f7f3ea', 8, c => { c.moveTo(-32, 4); c.quadraticCurveTo(-16, -12, 0, 4); c.quadraticCurveTo(16, 20, 32, 4); });
    return k; });
}
const SKINS = [['나', '#d07008', '#7d4300'], ...RIVALS].map(([name, dough, edge]) => ({ name, dough, edge, beads: beads(dough, edge) }));
const thick = m => 21 + 25 * (1 - Math.exp(-m / 260));
function makeSnake(skin, m, x, y) {
  const s = { ...skin, m, x, y, a: rand(0, TAU), r: thick(m), trail: [], rem: 0, segs: [], gulps: [], hat: 0, mood: Math.random(), wantA: 0, think: 0, go: false, stun: 0, guard: 0, safe: 2.5, star: 0, hot: 0, chew: 0, puff: 0, mouth: 0, sq: 0, walk: rand(0, 6), fx: 0, fy: 0, drip: 0 };
  s.wantA = s.a; for (let i = 60; i >= 0; i--) s.trail.push([x - Math.cos(s.a) * i * STEP, y - Math.sin(s.a) * i * STEP]);
  layout(s); return s;
}
function layout(s) { // 머리가 지나온 길 위에 마디를 놓는다
  const n = 5 + Math.min(230, Math.floor(s.m * .24)), gap = s.r * 1.2, L = s.trail.length; s.segs.length = n;
  for (let i = 0; i < n; i++) {
    const k = Math.max(0, L - 1 - Math.max(0, (i + 1) * gap - s.rem) / STEP), j = Math.floor(k), A = s.trail[j], B = s.trail[Math.min(L - 1, j + 1)];
    s.segs[i] = [lerp(A[0], B[0], k - j), lerp(A[1], B[1], k - j)];
  }
  const keep = Math.ceil((n + 12) * gap / STEP); if (L > keep + 200) s.trail.splice(0, L - keep);
}
function spot(far) { // 다른 쿠키와 떨어진 자리
  let best, bd = -1; for (let i = 0; i < 12; i++) { const a = rand(0, TAU), d = Math.sqrt(Math.random()) * (ARENA - 300), x = Math.cos(a) * d, y = Math.sin(a) * d; let near = 1e9; for (const s of S.snakes) near = Math.min(near, Math.hypot(s.x - x, s.y - y) - (s === S.me ? far : 0)); if (near > bd) { bd = near; best = [x, y]; } } return best;
}
function addRival(m) {
  const free = SKINS.slice(1).filter(k => !S.snakes.some(s => s.name === k.name)); if (!free.length) return;
  const s = makeSnake(free[Math.floor(Math.random() * free.length)], m, ...spot(500)); s.ai = true; s.hat = Math.random() < .5 ? Math.floor(rand(1, HATS.length)) : 0; S.snakes.push(s);
}
function reset() {
  S = { t: 0, zoom: 1, cx: 0, cy: 0, count: 0, combo: 0, comboT: 0, bestCombo: 0, kills: 0, cool: 0, suck: 0, punch: 0, aim: 0, beeWait: 3, shake: 0, foods: [], bees: [], bits: [], texts: [], fresh: [], snakes: [], wait: [], top: 1 };
  S.me = makeSnake(SKINS[0], mode === 'title' ? 60 : 10, 0, 0); S.me.hat = save.hat; S.me.ai = mode === 'title'; S.snakes.push(S.me); S.zoom = targetZoom();
  for (let i = 0; i < RIVALS.length; i++) addRival(i < 7 ? rand(8, 30) : rand(40, 150));
  for (let i = 0; i < FOOD_COUNT; i++) spawn(true);
}
const targetZoom = () => base * (mode === 'title' ? 1.7 : lerp(1.3, .8, (S.me.r - 21) / 25));
const WEIGHT = FOODS.map((f, i) => [30, 30, 16, 16, 9, 9, 5, 5, 2.6, 2.6, 1.3, 1.3, .6, .25][i]), WSUM = WEIGHT.reduce((a, b) => a + b);
function spawn(first) {
  const roll = Math.random(); let f, r;
  if (roll < .008) f = STAR; else if (roll < .035) f = CHILI; else { let k = Math.random() * WSUM; f = FOODS.find((_, i) => (k -= WEIGHT[i]) < 0) || FOODS[0]; }
  r = f === STAR || f === CHILI ? 24 : FOOD_R[FOODS.indexOf(f)];
  const seen = Math.hypot(W, H) / 2 / S.zoom + r;
  for (let i = 0; i < 8; i++) {
    const a = rand(0, TAU), d = Math.sqrt(Math.random()) * (ARENA - 90), x = Math.cos(a) * d, y = Math.sin(a) * d;
    if (!first && Math.hypot(x - S.cx, y - S.cy) < seen) continue;
    if (S.foods.some(o => Math.abs(o.x - x) < 130 && Math.hypot(o.x - x, o.y - y) < (o.r + r) * 1.1)) continue;
    S.foods.push(food(f, x, y, r)); return;
  }
}
const food = (f, x, y, r) => ({ f, x, y, r, p: rand(0, TAU), wob: 0, eat: 0, by: null });
function drop(x, y, value) { let i = 0; for (let k = 0; k < VALUE.length; k++) if (VALUE[k] <= value && (VALUE[k] > VALUE[i] || Math.random() < .5)) i = k; const o = food(FOODS[i], x, y, FOOD_R[i]); o.wob = 1; S.foods.push(o); }
function text(s, x, y, color = '#fff', size = 24) { S.texts.push({ s, x, y, color, size, t: 0 }); }
const say = (s, color, size, up = 2.4) => text(s, S.me.x, S.me.y - S.me.r * up, color, size);
function crumbs(x, y, color, n, r = 24) { if (!seen(x, y, 60)) return; for (let i = 0; i < (calm ? 3 : n); i++) { const a = rand(0, TAU), v = rand(1.5, 5) * r; S.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color, r: r * rand(.08, .18), t: 0 }); } }
const seen = (x, y, pad) => Math.abs(x - S.cx) < W / 2 / S.zoom + pad && Math.abs(y - S.cy) < H / 2 / S.zoom + pad;
const lose = (s, n) => { s.m = Math.max(6, s.m - n); };

function eat(s, o) {
  const f = o.f, me = s === S.me && mode === 'play'; s.puff = 1; s.sq = .12; s.chew = .5; s.gulps.push(0); crumbs(s.x, s.y, f.crumb, 6);
  if (f === CHILI) { s.hot = 2.4; lose(s, 3); if (me) { S.combo = 0; sfx.hot(); say('앗 매워! 후다닥', '#ff7a55', 28); } return; }
  const id = FOODS.indexOf(f), gain = f === STAR ? 5 : f === HONEY ? 8 : VALUE[id]; s.m += gain;
  if (f === STAR) s.star = 6;
  if (!me) return;
  S.combo++; S.comboT = 1.7; S.bestCombo = Math.max(S.bestCombo, S.combo); S.count++; save.total++;
  if (f === STAR) { sfx.star(); say('별사탕! 부딪혀도 괜찮아요', '#ffe066', 28); return; }
  sfx.eat(S.combo - 1); text('+' + gain, s.x + s.r, s.y - s.r * 1.5, '#fff', 20);
  if (id >= 0 && !save.foods.includes(id)) { save.foods.push(id); S.fresh.push(f.name); say('처음 먹어 본 ' + f.name + '!', '#fff3a8', 24, 3); }
  if (S.combo % 10 === 0) say(S.combo + '연속 냠냠!', '#ffd95c', 30);
}
function suck() {
  if (mode !== 'play' || S.cool > 0) return;
  S.cool = 6; S.suck = .8; sfx.suck(); for (const b of S.bees) if (Math.hypot(b.x - S.me.x, b.y - S.me.y) < 260) { b.dizzy = 3; b.chase = 0; }
}
// 퍽! 가까운 벌이나 다른 쿠키의 머리를 알아서 겨눈다
function punch() {
  if (mode !== 'play' || S.punch) return;
  const p = S.me; let near, nd = p.r * 3 + 60; for (const b of [...S.bees, ...S.snakes]) if (b !== p && !b.ko && !b.guard) { const d = Math.hypot(b.x - p.x, b.y - p.y); if (d < nd) { nd = d; near = b; } }
  S.punch = .28; S.aim = near ? Math.atan2(near.y - p.y, near.x - p.x) : p.a; if (!near) { sfx.swing(); return; }
  sfx.punch(); S.shake = .18; S.bits.push({ x: near.x, y: near.y, vx: 0, vy: 0, r: 34, t: 0, pow: 1 }); crumbs(near.x, near.y, near.dough || '#ffd24d', 12, 30); text('퍽!', near.x, near.y - 40, '#ffe066', 34);
  const fx = near.x + Math.cos(S.aim) * 40, fy = near.y + Math.sin(S.aim) * 40;
  if (near.segs) { near.stun = 1.1; near.guard = 2.5; const k = Math.min(9, near.m * .15); lose(near, k); for (let i = 0; i < 3; i++) drop(fx + rand(-50, 50), fy + rand(-50, 50), k / 3); }
  else { S.beeWait = 5; Object.assign(near, { ko: .9, a: S.aim, dizzy: 1, chase: 0 }); const o = food(HONEY, fx, fy, 22); o.wob = 1; S.foods.push(o); }
}
function die(s, by) {
  if (s.dead) return; s.dead = true; const all = [[s.x, s.y], ...s.segs], n = Math.min(45, 4 + Math.round(s.m * .22)); // 몸이 음식으로 흩어진다
  for (let i = 0; i < n; i++) { const p = all[Math.floor(i / n * all.length)]; const d = Math.hypot(...p), k = Math.min(1, (ARENA - 60) / (d || 1)); drop(p[0] * k + rand(-16, 16), p[1] * k + rand(-16, 16), s.m * .6 / n); }
  for (let i = 0; i < all.length; i += 3) crumbs(...all[i], s.dough, 4, s.r);
  if (s === S.me) { finish(by); return; }
  S.wait.push(S.t + rand(2, 5)); if (by === S.me && mode === 'play') { S.kills++; sfx.up(); text(s.name + ' 바사삭!', s.x, s.y - 40, '#ffe066', 32); }
}

// ── 입력 ──
const keys = {}; let mouse = null, stick = null, held = false;
addEventListener('keydown', e => {
  keys[e.code] = true; if (e.code.startsWith('Arrow')) mouse = null;
  if (mode === 'play') { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) suck(); } if (e.code === 'KeyX' && !e.repeat) punch(); if (e.code === 'Escape' || e.code === 'KeyP') pause(); }
  else if (mode === 'pause' && e.code === 'Escape') resume();
});
addEventListener('keyup', e => keys[e.code] = false);
cv.addEventListener('pointerdown', e => {
  audio(); if (e.pointerType === 'mouse') { mouse = { x: e.clientX, y: e.clientY }; held = true; punch(); }
  else if (!stick) { stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} }
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') mouse = { x: e.clientX, y: e.clientY };
  else if (stick && stick.id === e.pointerId) {
    stick.x = e.clientX; stick.y = e.clientY; const dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy); // 손잡이가 손가락을 따라온다
    if (d > 60) { stick.x0 = stick.x - dx / d * 60; stick.y0 = stick.y - dy / d * 60; }
  }
});
const lift = e => { if (e.pointerType === 'mouse') held = false; if (stick && stick.id === e.pointerId) stick = null; if (dash === e.pointerId) dash = null; };
let dash = null; addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
for (const [id, act] of [['suck', suck], ['punch', punch]]) {
  $(id).addEventListener('pointerdown', e => { e.preventDefault(); audio(); act(); });
  $(id).addEventListener('click', e => { if (e.detail === 0) act(); });
}
$('dash').addEventListener('pointerdown', e => { e.preventDefault(); audio(); dash = e.pointerId; });
document.addEventListener('contextmenu', e => e.preventDefault());
function steer(s) {
  s.go = !!(held || dash !== null || keys.ShiftLeft || keys.ShiftRight);
  const x = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), y = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  if (x || y) s.wantA = Math.atan2(y, x);
  else if (stick) { const dx = stick.x - stick.x0, dy = stick.y - stick.y0; if (Math.hypot(dx, dy) > 8) s.wantA = Math.atan2(dy, dx); }
  else if (mouse) { const dx = mouse.x - W / 2 - (s.x - S.cx) * S.zoom, dy = mouse.y - H / 2 - (s.y - S.cy) * S.zoom; if (Math.hypot(dx, dy) > 14) s.wantA = Math.atan2(dy, dx); }
}

// ── AI: 먹이를 찾고, 앞이 막히면 피하고, 용감한 쿠키는 앞을 가로막는다 ──
function brain(s) {
  s.think = rand(.1, .22); s.go = false; const near = [];
  for (const o of S.snakes) if (o !== s && !o.dead) { if (Math.hypot(o.x - s.x, o.y - s.y) > o.segs.length * o.r * 1.2 + 340) continue; near.push([o.x, o.y, o.r]); for (const g of o.segs) if (Math.abs(g[0] - s.x) < 300 && Math.abs(g[1] - s.y) < 300) near.push([g[0], g[1], o.r]); }
  let want = s.a + rand(-.4, .4), prey, pd = 380;
  if (s.mood < .3 && s.m > 20) for (const o of S.snakes) if (o !== s && !o.dead && !o.safe) { const d = Math.hypot(o.x - s.x, o.y - s.y); if (d < pd) { pd = d; prey = o; } }
  if (prey) { want = Math.atan2(prey.y + Math.sin(prey.a) * 190 - s.y, prey.x + Math.cos(prey.a) * 190 - s.x); s.go = s.m > 30 && pd < 260; }
  else { let best = 0; for (const o of S.foods) if (!o.eat && o.f !== CHILI) { const dx = o.x - s.x, dy = o.y - s.y; if (Math.abs(dx) > 480 || Math.abs(dy) > 480) continue; const d = Math.hypot(dx, dy), i = FOODS.indexOf(o.f), v = (i < 0 ? 10 : VALUE[i] + 1) / (d + 60) * (Math.cos(Math.atan2(dy, dx) - s.a) + 1.5); if (v > best) { best = v; want = Math.atan2(dy, dx); } } }
  if (Math.hypot(s.x, s.y) > ARENA - 170) want = Math.atan2(-s.y, -s.x);
  const room = a => { for (const k of [45, 95, 150, 215]) { const x = s.x + Math.cos(a) * k, y = s.y + Math.sin(a) * k; for (const n of near) if (Math.hypot(n[0] - x, n[1] - y) < n[2] + s.r + 8) return k; } return 999; };
  if (near.length && Math.random() > .04) { let bd = -1, ba = want; for (const o of [0, .4, -.4, .8, -.8, 1.3, -1.3, 1.9, -1.9, 2.7]) { const d = room(want + o); if (d > bd) { bd = d; ba = want + o; } if (d === 999) break; } want = ba; }
  s.wantA = want;
}

// ── 매 순간 ──
const biteOf = o => Math.min(2, Math.floor(o.eat * 3));
function move(s, dt) {
  for (const k of ['stun', 'guard', 'safe', 'star', 'hot', 'chew']) s[k] = Math.max(0, s[k] - dt);
  s.puff = Math.max(0, s.puff - dt * 1.1); s.sq = Math.max(0, s.sq - dt * .8); s.r = lerp(s.r, thick(s.m), 1 - Math.exp(-dt * 4));
  if (s.ai) { if ((s.think -= dt) <= 0) brain(s); } else steer(s);
  const fast = s.go && s.m > 8 && !s.stun; if (fast) { lose(s, dt * 2.2); if ((s.drip += dt) > .45) { s.drip = 0; const t = s.segs[s.segs.length - 1]; drop(t[0], t[1], 1); } }
  s.fast = fast; const v = SPEED * (s.stun ? .3 : 1) * (s.hot ? 1.5 : 1) * (fast ? 1.7 : 1);
  const da = Math.atan2(Math.sin(s.wantA - s.a), Math.cos(s.wantA - s.a)), turn = (fast ? 4.6 : 4) * 21 / (s.r * .4 + 12.6) * dt; s.a += clamp(da, -turn, turn);
  const ox = s.x, oy = s.y; s.x += Math.cos(s.a) * v * dt; s.y += Math.sin(s.a) * v * dt;
  const d = Math.hypot(s.x, s.y), lim = ARENA - s.r * 1.2; if (d > lim) { s.x *= lim / d; s.y *= lim / d; } // 울타리는 따라 미끄러진다
  const mv = Math.hypot(s.x - ox, s.y - oy); s.rem += mv;
  while (s.rem >= STEP) { s.rem -= STEP; const k = mv ? clamp(1 - s.rem / mv, 0, 1) : 1; s.trail.push([lerp(ox, s.x, k), lerp(oy, s.y, k)]); }
  s.walk += dt * (fast ? 17 : 11); const q = 1 - Math.exp(-dt * 9); s.fx = lerp(s.fx, Math.cos(s.a), q); s.fy = lerp(s.fy, Math.sin(s.a), q);
  s.gulps = s.gulps.map(g => g + dt * 17).filter(g => g < s.segs.length + 2); layout(s);
}
function update(dt) {
  S.t += dt; for (const k of ['cool', 'suck', 'comboT', 'shake', 'punch', 'beeWait']) S[k] = Math.max(0, S[k] - dt); if (!S.comboT) S.combo = 0;
  const me = S.me; if (mode === 'title') me.safe = 1;
  for (const s of S.snakes) move(s, dt);
  // 머리가 남의 몸에 닿으면 바사삭
  for (const s of S.snakes) { if (s.dead || s.safe || s.star) continue;
    for (const o of S.snakes) { if (o === s || o.dead || o.safe || (Math.hypot(o.x - s.x, o.y - s.y) > (o.segs.length + 3) * o.r * 1.25)) continue;
      const hit = s.r * .6 + o.r * .85; let bang = Math.hypot(o.x - s.x, o.y - s.y) < hit && s.m <= o.m;
      for (let i = 1; !bang && i < o.segs.length; i++) bang = Math.hypot(o.segs[i][0] - s.x, o.segs[i][1] - s.y) < hit;
      if (bang) { die(s, o); break; } } }
  S.snakes = S.snakes.filter(s => !s.dead); S.wait = S.wait.filter(t => t > S.t || (addRival(rand(8, 60)), false));
  if (!me.dead) { S.cx = me.x; S.cy = me.y; } S.zoom = lerp(S.zoom, targetZoom(), 1 - Math.exp(-dt * 2));

  for (const s of S.snakes) s.open = 0;
  S.foods = S.foods.filter(o => {
    o.wob = Math.max(0, o.wob - dt * 2.5);
    if (o.eat) { // 입으로 날아와서 세 번 베어 먹힌다
      const s = o.by, was = biteOf(o); if (s.dead) return false; o.eat += dt / .34; const q = 1 - Math.exp(-dt * 24);
      o.x += (s.x + s.r * s.fx * .4 - o.x) * q + Math.cos(s.a) * SPEED * dt; o.y += (s.y + s.r * (s.fy * .3 - .1) - o.y) * q + Math.sin(s.a) * SPEED * dt; s.chew = Math.max(s.chew, .15);
      if (biteOf(o) !== was) { crumbs(o.x, o.y, o.f.crumb, 4, 20); if (s === me && mode === 'play') sfx.bite(); }
      if (o.eat >= 1) { eat(s, o); return false; } return true;
    }
    for (const s of S.snakes) {
      const dx = s.x - o.x, dy = s.y - o.y, far = s === me && S.suck ? 330 : s.star ? 170 : 0; if (Math.abs(dx) > 340 || Math.abs(dy) > 340) continue;
      const d = Math.hypot(dx, dy) || 1, ok = o.f !== CHILI; if (far && ok && d < far) { const v = Math.min(d, 620 * dt); o.x += dx / d * v; o.y += dy / d * v; }
      if (ok && d < s.r * 2.4 + o.r) s.open = 1; if (d < s.r * 1.15 + o.r * .6 && !s.stun) { o.eat = .001; o.by = s; break; }
    }
    return true;
  });
  for (const s of S.snakes) s.mouth = lerp(s.mouth, s === me && S.suck ? 1.25 : s.chew ? .1 + .85 * Math.abs(Math.sin(S.t * 15)) : s.open * .9, 1 - Math.exp(-dt * 28));
  if (S.foods.length < FOOD_COUNT) spawn(false);
  for (const b of S.bits) { b.t += dt * 1.8; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= .94; b.vy *= .94; } S.bits = S.bits.filter(b => b.t < 1);
  for (const t of S.texts) t.t += dt; S.texts = S.texts.filter(t => t.t < 1.1);
  if (mode === 'play') bees(dt);
}
// 꿀벌: 가까이 오면 잠깐 쫓아오다가 지친다
function bees(dt) {
  const p = S.me;
  if (S.bees.length < Math.min(4, 1 + Math.floor(p.m / 40)) && !S.beeWait) { const a = p.a + rand(-1.2, 1.2), R = Math.hypot(W, H) / 2 / S.zoom + 60; S.bees.push({ x: p.x + Math.cos(a) * R, y: p.y + Math.sin(a) * R, a: a + Math.PI, chase: 0, rest: .5, dizzy: 0, flip: 1 }); S.beeWait = 3; }
  S.bees = S.bees.filter(b => {
    if (b.ko) { b.ko -= dt; b.x += Math.cos(b.a) * 520 * dt; b.y += Math.sin(b.a) * 520 * dt; return b.ko > 0; }
    const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1; if (d > 1500) return false; b.dizzy = Math.max(0, b.dizzy - dt); if (b.dizzy) return true;
    b.rest = Math.max(0, b.rest - dt);
    if (b.chase) { b.chase = Math.max(0, b.chase - dt); b.a = Math.atan2(dy, dx); if (!b.chase) { b.rest = 3; b.a += Math.PI; } }
    else { b.a += rand(-2, 2) * dt; if (!b.rest && !p.safe && d < 330) { b.chase = 4; text('!', b.x, b.y - 30, '#ff6b57', 40); } }
    const v = b.chase ? SPEED * .95 : 70; b.x += Math.cos(b.a) * v * dt; b.y += Math.sin(b.a) * v * dt; b.flip = Math.cos(b.a) < 0 ? -1 : 1;
    if (!p.guard && !p.safe && !p.star && d < p.r + 20) {
      p.guard = 2; S.shake = .3; S.combo = 0; const n = Math.min(6, p.m * .15); lose(p, n); b.chase = 0; b.rest = 4; b.a = Math.atan2(-dy, -dx); const t = p.segs[p.segs.length - 1]; for (let i = 0; i < 2; i++) drop(t[0] + rand(-20, 20), t[1] + rand(-20, 20), n / 2);
      sfx.ouch(); crumbs(p.x, p.y, '#fff3c4', 14, 28); say('따끔! 조금 짧아졌어요', '#ff8f7a', 26);
    }
    return true;
  });
}

// ── 그리기 ──
const hash = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
function shadow(x, y, rx) { g.fillStyle = '#2f6b5c33'; g.beginPath(); g.ellipse(x, y, rx, rx * .32, 0, 0, TAU); g.fill(); }
function drawBody(s) {
  const n = s.segs.length, w = i => s.r * (i > n - 5 ? .55 + (n - i) * .09 : 1);
  g.beginPath(); g.moveTo(s.x, s.y + s.r * .45); for (const p of s.segs) g.lineTo(p[0], p[1] + s.r * .45); g.strokeStyle = '#2f6b5c30'; g.lineWidth = s.r * 2; g.lineCap = g.lineJoin = 'round'; g.stroke();
  for (let i = n - 1; i >= 0; i--) {
    const [x, y] = s.segs[i]; if (!seen(x, y, 60)) continue; let q = w(i); for (const u of s.gulps) q *= 1 + .32 * Math.max(0, 1 - Math.abs(u - i) / 2); // 삼킨 음식이 몸을 따라 꿀꺽
    if (s.star) { g.fillStyle = `hsl(${i * 24 - S.t * 300},95%,72%)`; g.beginPath(); g.arc(x, y, q * 1.16, 0, TAU); g.fill(); }
    g.drawImage(s.beads[i % 3 === 1 ? 1 : 0], x - q, y - q, q * 2, q * 2);
  }
}
function drawHead(s) {
  const me = s === S.me; if (!seen(s.x, s.y, 120)) return; const R = s.r * 1.45;
  if ((s.guard && me) && Math.floor(S.t * 12) % 2 && !calm) g.globalAlpha = .55;
  drawHamster(g, s.x, s.y - s.r * .15, R, { dough: s.dough, edge: s.edge, fx: s.fx, fy: s.fy, walk: s.walk, mouth: s.mouth, puff: s.puff, chew: s.chew ? Math.sin(S.t * 15) : 0, sq: s.sq + (s.chew && !calm ? Math.sin(S.t * 30) * .035 : 0), hot: s.hot > 0, happy: s.star > 0, blink: s.stun > 0 || (S.t + s.mood * 3) % 3.4 < .13, hat: s.hat });
  g.globalAlpha = 1; if (s.safe && mode !== 'title') { g.strokeStyle = '#ffffffc0'; g.lineWidth = 4; g.beginPath(); g.arc(s.x, s.y, R * 1.25, 0, TAU); g.stroke(); }
  if (s.hot) for (let i = 0; i < 5; i++) { const k = (S.t * 2.4 + i / 5) % 1, D = R * (.8 + k * 1.3); g.fillStyle = ['#ff6b3d', '#ffb13d', '#ffe066'][i % 3]; g.globalAlpha = 1 - k; g.beginPath(); g.arc(s.x + Math.cos(s.a) * D, s.y + Math.sin(s.a) * D, R * (.12 + k * .22), 0, TAU); g.fill(); g.globalAlpha = 1; }
  if (me && S.punch) drawPunch(g, s.x, s.y, R, S.aim, Math.sin(S.punch / .28 * Math.PI));
}
function label(t, x, y, size, color) { g.font = `${size}px Jua, sans-serif`; g.lineWidth = size * .28; g.strokeStyle = INK; g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y); }
function draw() {
  const z = S.zoom, sh = S.shake && !calm ? Math.sin(S.t * 70) * 7 * S.shake : 0;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#e8faf3'; g.fillRect(0, 0, W, H);
  g.setTransform(dpr * z, 0, 0, dpr * z, (W / 2 - S.cx * z + sh) * dpr, (H / 2 - S.cy * z) * dpr);
  const cell = 110, x0 = S.cx - W / 2 / z - 10, x1 = S.cx + W / 2 / z + 10, y0 = S.cy - H / 2 / z - 10, y1 = S.cy + H / 2 / z + 10;
  g.fillStyle = '#9fdfcc80';
  for (let i = Math.floor(x0 / cell); i * cell < x1; i++) if (i & 1) g.fillRect(i * cell, y0, cell, y1 - y0);
  for (let j = Math.floor(y0 / cell); j * cell < y1; j++) if (j & 1) g.fillRect(x0, j * cell, x1 - x0, cell);
  for (let i = Math.floor(x0 / cell) - 1; i * cell < x1; i++) for (let j = Math.floor(y0 / cell) - 1; j * cell < y1; j++) if (!(i & 1) && !(j & 1) && hash(i, j) < .35) {
    const x = (i + .5) * cell, y = (j + .5) * cell, r = cell * .1; g.fillStyle = hash(j, i) < .5 ? '#ffc2cd' : '#ffe59a';
    for (let a = 0; a < 5; a++) { g.beginPath(); g.arc(x + Math.cos(a * TAU / 5) * r, y + Math.sin(a * TAU / 5) * r, r * .7, 0, TAU); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * .6, 0, TAU); g.fill();
  }
  // 피크닉 매트 가장자리: 바깥은 딸기우유색, 테두리는 줄무늬 끈
  if (Math.hypot(S.cx, S.cy) + Math.hypot(W, H) / 2 / z > ARENA) {
    g.fillStyle = '#ffc9d3'; g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.arc(0, 0, ARENA, 0, TAU, true); g.fill();
    g.lineCap = 'butt'; g.lineWidth = 26; g.strokeStyle = '#fffaf0'; g.beginPath(); g.arc(0, 0, ARENA, 0, TAU); g.stroke(); g.strokeStyle = '#e8483f'; g.setLineDash([36, 36]); g.stroke(); g.setLineDash([]);
  }
  const me = S.me;
  if ((me.star || S.suck) && !me.dead) {
    const R = S.suck ? 330 : 170; g.lineWidth = 4; g.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + S.t * 3, k = 1 - (S.t * 1.8 + i * .37) % 1; g.strokeStyle = me.star ? `hsla(${i * 30 + S.t * 200},95%,70%,.8)` : '#ffffffd0'; g.beginPath(); g.arc(me.x, me.y, me.r + (R - me.r) * k, a, a + .35); g.stroke(); }
  }
  const paint = o => {
    const s = o.eat ? lerp(1, Math.min(1, o.by.r * .8 / o.r), Math.min(1, o.eat * 4)) * (1 - Math.max(0, o.eat - .8) * 3) : 1, bob = calm ? 0 : Math.sin(S.t * 3 + o.p), w = o.wob * Math.sin(o.wob * 22) * .1;
    if (!o.eat) shadow(o.x, o.y + o.r * .86, o.r * .85);
    g.save(); g.translate(o.x, o.y + o.r * .8 * s); g.rotate(w); g.scale(s * (1 - bob * .02 + w), s * (1 + bob * .03 - w)); drawFood(g, o.f, 0, -o.r * .8, o.r, o.eat ? biteOf(o) : 0); g.restore();
  };
  const vis = S.foods.filter(o => seen(o.x, o.y, o.r * 1.4)); for (const o of vis) if (!o.eat) paint(o);
  const order = [...S.snakes].sort((a, b) => (a === me) - (b === me) || a.m - b.m);
  for (const s of order) drawBody(s); for (const s of order) drawHead(s); for (const o of vis) if (o.eat && !o.by.dead) paint(o);
  for (const b of S.bees) { const y = b.y + Math.sin(S.t * 5) * 5;
    if (b.ko) { g.save(); g.translate(b.x, y); g.rotate(b.ko * 16); g.globalAlpha = Math.min(1, b.ko * 3); drawBee(g, 0, 0, 20, S.t, b.flip, 1); g.restore(); } else { shadow(b.x, b.y + 38, 15); drawBee(g, b.x, y, 20, S.t, b.flip, b.dizzy); } }
  for (const b of S.bits) { g.globalAlpha = 1 - b.t; g.fillStyle = b.color; if (b.pow) { const R = b.r * (.7 + b.t); shape(g, '#fff3a8', c => { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, q = i % 2 ? R * .6 : R; c.lineTo(b.x + Math.cos(a) * q, b.y + Math.sin(a) * q); } c.closePath(); }, 2.5); } else { g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill(); } }
  g.globalAlpha = 1; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textAlign = 'center'; g.lineJoin = 'round';
  const best = [...S.snakes].sort((a, b) => b.m - a.m)[0];
  if (mode !== 'title') for (const s of S.snakes) if (s !== me && seen(s.x, s.y, 60)) label((s === best ? '1등 ' : '') + s.name, (s.x - S.cx) * z + W / 2, (s.y - S.cy - s.r * (s.hat ? 3 : 2)) * z + H / 2, 14, s === best ? '#ffe066' : '#fff');
  for (const t of S.texts) {
    const p = Math.min(1, t.t * 9), size = t.size * p * (W < 500 ? .85 : 1), y = (t.y - S.cy) * z + H / 2 - t.t * 42; g.globalAlpha = clamp((1.1 - t.t) * 4, 0, 1);
    g.font = `${size}px Jua, sans-serif`; const half = g.measureText(t.s).width / 2 + 10; label(t.s, half * 2 > W ? W / 2 : clamp((t.x - S.cx) * z + W / 2, half, W - half), y, size, t.color);
  }
  g.globalAlpha = 1; if (mode !== 'play') return;
  // 작은 지도
  const R = W < 500 ? 38 : 52, mx = 16 + R, my = H - 20 - R; g.fillStyle = '#fffaf0d9'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(mx, my, R, 0, TAU); g.fill(); g.stroke();
  for (const s of order) { g.fillStyle = s === me ? '#e8483f' : s.edge; g.beginPath(); g.arc(mx + s.x / ARENA * (R - 5), my + s.y / ARENA * (R - 5), s === me ? 5 : 2 + s.r / 23, 0, TAU); g.fill(); }
  if (stick) { g.fillStyle = '#ffffff70'; g.beginPath(); g.arc(stick.x0, stick.y0, 52, 0, TAU); g.fill(); g.fillStyle = '#ffffffd0'; g.beginPath(); g.arc(stick.x, stick.y, 24, 0, TAU); g.fill(); }
}

// ── 화면 전환 ──
let shown = {}; const long = m => Math.floor(m);
function put(id, v) { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } }
function hud() {
  $('cool').style.transform = `scaleY(${S.cool / 6})`; put('len', '길이 ' + long(S.me.m));
  const tick = Math.floor(S.t * 3); if (shown.tick === tick) return; shown.tick = tick;
  const all = [...S.snakes].sort((a, b) => b.m - a.m), my = all.indexOf(S.me); S.top = Math.min(S.top, my + 1); put('rank0', `${my + 1}등, 잡은 쿠키 ${S.kills}`);
  $('board').replaceChildren(...all.slice(0, H < 480 || W < 500 ? 3 : 5).map(s => { const d = document.createElement('li'), i = document.createElement('i'), b = document.createElement('b'); i.style.background = s.dough; b.textContent = long(s.m); if (s === S.me) d.className = 'me'; d.append(i, s.name, b); return d; }));
}
function show(name) { for (const id of ['title', 'paused', 'over', 'book']) $(id).hidden = id !== name; for (const id of ['hud', 'punch', 'suck', 'dash']) $(id).hidden = mode !== 'play'; }
function play() { audio(); mode = 'play'; mouse = stick = dash = null; held = false; shown = {}; reset(); S.top = 99; show(); hud(); say('냠냠 시작!', '#fff', 38); document.activeElement?.blur(); }
function pause() { if (mode !== 'play') return; mode = 'pause'; stick = dash = null; held = false; store(); show('paused'); $('resume').focus(); }
function resume() { mode = 'play'; show(); document.activeElement?.blur(); }
function title() { mode = 'title'; reset(); show('title'); }
const RANKS = [[0, '아기 쿠키'], [40, '꼬마 쿠키'], [90, '길쭉 쿠키'], [180, '기다란 쿠키'], [350, '쿠키 기차'], [600, '전설의 왕쿠키']];
function finish(by) {
  mode = 'over'; stick = dash = null; held = false; S.shake = .3; sfx.ouch(); sfx.end(); const len = long(S.me.m), record = len > (save.len || 0), old = save.total - S.count; save.len = Math.max(save.len || 0, len); store();
  const hat = HATS.find(h => h.need > old && h.need <= save.total);
  $('rank').textContent = RANKS.filter(r => r[0] <= len).pop()[1]; $('total').textContent = '길이 ' + len;
  $('detail').textContent = [by ? `${by.name}에게 부딪혀 바사삭!` : '', `음식 ${S.count}개를 먹고 쿠키 ${S.kills}개를 잡았어요. 최고 ${S.top}등!`, record ? '새 최고 기록이에요.' : `최고 기록은 길이 ${save.len}이에요.`, S.fresh.length ? `새로 먹어 본 음식 ${S.fresh.length}가지.` : '', hat ? `새 모자를 얻었어요: ${hat.name}!` : ''].filter(Boolean).join(' ');
  const c = $('nap').getContext('2d'); c.clearRect(0, 0, 640, 400); c.fillStyle = '#c4ece0'; c.beginPath(); c.ellipse(320, 330, 300, 62, 0, 0, TAU); c.fill();
  [12, 11, 6, 8].forEach((i, k) => drawFood(c, FOODS[i], [66, 588, 118, 540][k], [270, 275, 345, 348][k], 52));
  drawHamster(c, 320, 210, 122, { sleep: true, puff: .7, fat: 1, hat: save.hat });
  c.fillStyle = INK; c.font = '44px Jua, sans-serif'; c.fillText('Z', 480, 90); c.font = '30px Jua, sans-serif'; c.fillText('z', 520, 56);
  const run = S; show(); setTimeout(() => { if (mode === 'over' && S === run) show('over'); }, 1100); // 바사삭 흩어지는 장면을 보여 준 뒤에 연다
}
function icon(paint) { const k = document.createElement('canvas'); k.width = k.height = 124; paint(k.getContext('2d')); return k; }
function book() {
  $('eaten').textContent = `지금까지 ${save.total.toLocaleString('ko')}개 냠냠, 최고 길이 ${save.len || 0}`;
  $('foods').replaceChildren(...FOODS.map((f, i) => { const d = document.createElement('div'), has = save.foods.includes(i); if (!has) d.className = 'no'; d.append(icon(c => drawFood(c, f, 62, 64, 51)), has ? f.name : '아직 몰라요'); return d; }));
  $('hats').replaceChildren(...HATS.map((h, i) => { const b = document.createElement('button'), has = save.total >= h.need; b.id = 'hat' + i; b.disabled = !has; b.className = has ? (save.hat === i ? 'on' : '') : 'no'; b.setAttribute('aria-pressed', save.hat === i); b.append(icon(c => drawHamster(c, 62, 76, 38, { hat: i })), has ? h.name : h.need + '개 먹기'); b.onclick = () => { save.hat = S.me.hat = i; store(); book(); $('hat' + i).focus(); }; return b; }));
  show('book');
}
$('start').onclick = $('again').onclick = play; $('resume').onclick = resume; $('pause').onclick = pause; $('home').onclick = title; $('quit').onclick = () => { save.len = Math.max(save.len || 0, long(S.me.m)); store(); title(); };
$('bookBtn').onclick = book; $('close').onclick = () => show('title');
function muteIcon() { $('waves').setAttribute('d', save.mute ? 'M17 9l5 6M22 9l-5 6' : 'M17 9q2 3 0 6M20 6.5q4 5.5 0 11'); }
$('mute').onclick = () => { save.mute = !save.mute; store(); muteIcon(); audio(); if (master) master.gain.value = save.mute ? 0 : .5; document.activeElement?.blur(); }; muteIcon();
const away = () => { for (const k in keys) keys[k] = false; pause(); if (ac && document.hidden) ac.suspend(); };
document.addEventListener('visibilitychange', () => document.hidden ? away() : ac?.resume().catch(() => {})); addEventListener('blur', away);

let last = performance.now();
function frame(now) {
  const dt = Math.min(.04, Math.max(0, (now - last) / 1000)); last = now;
  if (mode !== 'pause') update(dt);
  music(); draw(); if (mode === 'play') hud();
  requestAnimationFrame(frame);
}
title(); requestAnimationFrame(frame);
