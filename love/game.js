/* 엔진: 고른 기록(picks)만 저장하고, 이어하기는 그 기록을 빠르게 다시 재생해 같은 자리로 돌아갑니다. */
{
const $ = id => document.getElementById(id), KEY = 'one-disappears-v1';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } };
const db = Object.assign({ name: '지우', saves: {}, ends: {}, timer: true, sound: true }, load());
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (_) { /* 저장 없이도 진행 */ } };
const IDS = Object.keys(STORY), ENDS = ['love', 'slow', 'friend', 'end'], LABEL = { love: '연인', slow: '아직 진행 중', friend: '친구', end: '끝난 인연' };
let sel = 'seoa', run = 0, G = null, wake = null;

// ---- 공통 ----
const fill = s => { const n = db.name, c = n.charCodeAt(n.length - 1); return s.replaceAll('{name}', n).replaceAll('{야}', c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? '아' : '야'); };
const show = id => document.querySelectorAll('main>section').forEach(x => x.hidden = x.id !== id);
class Gone extends Error {}
const check = g => { if (g !== run) throw new Gone(); };
async function sleep(ms, g = run) { if (G.replay.length) return; await new Promise(ok => { const t = setTimeout(done, ms); function done() { clearTimeout(t); wake = null; ok(); } wake = done; }); check(g); }
async function tap(g = run) { if (G.replay.length) return; await new Promise(ok => { wake = () => { wake = null; ok(); }; }); check(g); }
let ac;
function ping(f = 740) {
  if (!db.sound || G?.replay.length) return;
  try { ac ||= new AudioContext(); const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.35, t + .07); v.gain.setValueAtTime(.06, t); v.gain.exponentialRampToValueAtTime(.0001, t + .2); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + .2); } catch (_) { /* 소리 없이 */ }
}

// ---- 첫 화면 ----
function home() {
  run++; G = null; wake = null; show('home');
  $('windows').innerHTML = IDS.map(id => { const c = STORY[id], e = db.ends[id] || []; return `<button class="win" data-id="${id}" aria-pressed="${id === sel}"><span class="pane">${ART.person(id, { seoa: 'neutral', doyun: 'smile', harin: 'laugh' }[id])}</span><b>${c.name}</b><small>${e.length ? `결말 ${e.length}/4` : c.age + '세'}</small></button>`; }).join('');
  detail();
}
function detail() {
  const c = STORY[sel], sv = db.saves[sel], e = db.ends[sel] || [];
  document.querySelectorAll('.win').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === sel));
  $('who').innerHTML = `<h2>${c.name}<small>${c.age}세, ${c.job}</small></h2><p class="line">${c.line}</p><p>${c.met}</p>${e.length ? `<p class="seen">본 결말: ${ENDS.filter(x => e.includes(x)).map(x => LABEL[x]).join(', ')}</p>` : ''}`;
  $('go').textContent = sv ? '이어하기' : '연락하기'; $('fresh').hidden = !sv;
}
$('windows').onclick = ev => { const b = ev.target.closest('.win'); if (b) { sel = b.dataset.id; detail(); } };
$('name').value = db.name;
$('name').oninput = () => { db.name = $('name').value.trim().slice(0, 8) || '지우'; store(); };
$('go').onclick = () => start(sel, db.saves[sel] || []);
$('fresh').onclick = () => start(sel, []);
const sw = (id, k) => { const f = () => $(id).setAttribute('aria-checked', db[k]); $(id).onclick = () => { db[k] = !db[k]; store(); f(); }; f(); };
sw('optTimer', 'timer'); sw('optSound', 'sound');

// ---- 진행 ----
async function start(id, picks) {
  const g = ++run; wake = null; sel = id;
  G = { id, c: STORY[id], picks: [], replay: picks.slice(), w: 0, t: 0, p: 0, f: new Set(), diary: [], rest: false, mood: 'neutral', log: [] };
  $('log').innerHTML = ''; $('av').innerHTML = ART.person(id); $('cn').textContent = G.c.name;
  try {
    for (let i = 0; i < G.c.ch.length; i++) {
      const ch = G.c.ch[i]; G.ch = ch; G.i = i; G.mood = 'neutral';
      await card(ch, g);
      if (ch.mode === 'chat') { show('play'); chatOpen(ch); } else { show('play'); dateOpen(ch); }
      await steps(ch.s, g);
      await endTap(g);
      if (ch.night) await night(ch.night, g);
    }
    await ending(g);
  } catch (e) { if (!(e instanceof Gone)) throw e; }
}
async function card(ch, g) {
  if (G.replay.length) return;
  show('card'); $('cardDay').textContent = ch.day; $('cardT').textContent = ch.title; $('cardN').textContent = `${G.c.name}, ${G.i + 1}번째 장면 (전체 ${G.c.ch.length})`;
  await sleep(2100, g);
}
async function steps(list, g) {
  for (const s of list) {
    check(g);
    if (typeof s === 'string') await line(fill(s), g);
    else if (s.photo) await photo(s, g);
    else if (s.if) await steps(G.f.has(s.if) ? s.y : s.n, g);
    else if (s.c) await choose(s, g);
  }
}
const isChat = () => G.ch.mode === 'chat';
async function line(s, g) {
  if (s[0] === '~') { G.mood = s.slice(1); if (!isChat()) face(); return; }
  if (isChat()) return chatLine(s, g);
  const narr = s.startsWith('* '), txt = narr ? s.slice(2) : s;
  say(narr ? '' : G.c.name, txt); await tap(g);
}

// ---- 메신저 ----
function chatOpen(ch) {
  $('play').className = 'chat'; if (!$('stage').querySelector('.homewin')) $('stage').innerHTML = ART.scene('home') + `<div class="homewin">${ART.person(G.id, 'neutral')}</div>`;
  $('clock').textContent = ch.t.replace(/^(오전|오후) /, ''); $('dayl').textContent = ch.day;
  add('day', ch.day); add('time', ch.t); foot('');
}
function add(cls, text, html) {
  const d = document.createElement('div'); d.className = 'm ' + cls; if (html) d.innerHTML = html; else { const b = document.createElement('p'); b.textContent = text; d.append(b); }
  const L = $('log'), prev = L.lastElementChild; if (cls === 'them' && prev?.classList.contains('them')) d.classList.add('more');
  L.append(d); L.scrollTop = 1e7; return d;
}
const readAll = () => document.querySelectorAll('.me i').forEach(x => x.remove());
const typing = on => { let t = $('typing'); if (!on) return t?.remove(); if (!t) { t = add('them typing', '', '<p><span></span><span></span><span></span></p>'); t.id = 'typing'; } };
function mine(text) { const d = add('me', text); const i = document.createElement('i'); i.textContent = '1'; i.title = '아직 읽지 않음'; d.prepend(i); ping(520); }
async function chatLine(s, g) {
  if (s.startsWith('* ')) { await sleep(700, g); if (/1[이은].*사라졌다/.test(s)) readAll(); add('narr', s.slice(2)); return sleep(1500, g); }
  if (s.startsWith('@ ')) { await sleep(900, g); add('time', s.slice(2)); $('clock').textContent = s.replace(/^.*(오전|오후) /, ''); return sleep(900, g); }
  if (s.startsWith('>')) { await sleep(500, g); mine(s.replace(/^>1? /, '')); return sleep(700, g); }
  if (document.querySelector('.me i')) { await sleep(900, g); readAll(); await sleep(600, g); }
  const quick = { seoa: 1.25, doyun: 1, harin: .6 }[G.id];
  if (!G.replay.length) typing(true);
  if (s === '...') { await sleep(1900, g); typing(false); return sleep(1300, g); }
  await sleep((450 + Math.min(s.length, 30) * 55) * quick, g); typing(false); add('them', s); ping(); await sleep(350, g);
}
async function photo(s, g) { await sleep(900, g); add('them pic', '', `<figure>${ART.photo(s.photo)}<figcaption>${esc(s.cap)}</figcaption></figure>`); ping(); await sleep(1100, g); }

// ---- 만남 ----
function dateOpen(ch) { $('play').className = 'date'; $('stage').innerHTML = ART.scene(ch.scene) + `<div class="who"></div>`; face(); $('place').textContent = `${ch.day} ${ch.t}`; }
function face() { const w = $('stage').querySelector('.who'); if (w) w.innerHTML = ART.person(G.id, G.mood); }
function say(who, text) { foot(`<button class="say${who ? '' : ' narr'}" id="next">${who ? `<b>${esc(who)}</b>` : ''}<span>${esc(text)}</span><em>다음</em></button>`); if (who) ping(430); }
const foot = h => { $('foot').innerHTML = h; $('log').scrollTop = 1e7; };
async function endTap(g) { if (G.replay.length) return; if (isChat()) { await sleep(900, g); foot('<button class="next" id="next">휴대폰 내려놓기</button>'); const b = $('next'); await new Promise(ok => { b.onclick = ok; }); check(g); foot(''); } }

// ---- 선택 ----
async function choose(s, g) {
  const all = s.sil ? [...s.c, s.sil] : s.c; let k;
  if (G.replay.length) k = Math.min(G.replay.shift(), all.length - 1);
  else {
    const secs = G.rest ? 24 : 14, timed = s.sil && db.timer;
    const keep = !isChat() && $('foot').querySelector('.say') ? `<div class="say held">${$('foot').querySelector('.say').innerHTML.replace('<em>다음</em>', '')}</div>` : '';
    foot(`${keep}${timed ? `<div class="bar"><span style="animation-duration:${secs}s"></span></div>` : ''}<div class="opts">${all.map((o, i) => `<button data-k="${i}"${s.sil && i === all.length - 1 ? ' class="sil"' : ''}>${esc(fill(o[0]))}</button>`).join('')}</div>`);
    k = await new Promise(ok => {
      wake = null; const t = timed && setTimeout(() => ok(all.length - 1), secs * 1000);
      $('foot').querySelector('.opts').onclick = ev => { const b = ev.target.closest('button'); if (b) { clearTimeout(t); ok(+b.dataset.k); } };
      G.cancel = () => clearTimeout(t);
    });
    check(g);
    if (timed) G.rest = false;
  }
  G.picks.push(k); db.saves[G.id] = G.picks.slice(); store();
  const o = all[k]; G.w += o[1]; G.t += o[2]; G.p += o[3]; if (o[6]) G.f.add(o[6]);
  G.diary.push({ day: G.ch.title, said: fill(o[0]), th: fill(o[5]), v: o[1] + o[2] - o[3] });
  const m = fill(o[0]).match(/^(?:\(([^)]*)\))?\s*(.*)$/s);
  if (isChat()) { foot(''); if (m[1]) add('narr', m[1]); if (m[2]) mine(m[2]); await sleep(m[2] ? 900 : 1200, g); }
  else if (m[2]) { say(db.name, m[2]); await tap(g); }
  await steps(o[4], g);
}
async function night(n, g) {
  const A = [['친구에게 물어본다', '친구', n.friend], [G.c.name + '의 소식을 본다', '소식', n.sns], ['일찍 잔다', '잠', '푹 잤다. 다음에 만나면 대답을 고를 시간이 조금 더 길다.']];
  let k;
  if (G.replay.length) k = G.replay.shift();
  else {
    show('night'); $('nq').textContent = '자기 전, 한 가지만 할 수 있다.'; $('na').innerHTML = A.map((a, i) => `<button data-k="${i}">${a[0]}</button>`).join('');
    k = await new Promise(ok => { wake = null; $('na').onclick = ev => { const b = ev.target.closest('button'); if (b) ok(+b.dataset.k); }; }); check(g);
  }
  G.picks.push(k); db.saves[G.id] = G.picks.slice(); store(); if (k === 2) G.rest = true;
  if (!G.replay.length) { show('night'); $('nq').textContent = A[k][2]; $('na').innerHTML = '<button>다음 날로</button>'; await new Promise(ok => { $('na').onclick = ev => ev.target.closest('button') && ok(); }); check(g); }
}

// ---- 결말 ----
const verdict = ({ w, t, p, f }) => w + t < 14 || w < 4 ? 'end' : w + t < 27 ? 'friend' : f.has('confess') && w >= 17 && t >= 15 && p <= 6 ? 'love' : 'slow';
async function ending(g) {
  const k = verdict(G), E = G.c.end[k]; G.ending = true;
  show('play'); await steps(E[1], g);
  (db.ends[G.id] ||= []).includes(k) || db.ends[G.id].push(k); delete db.saves[G.id]; store();
  show('fin');
  const pct = (v, m) => Math.max(4, Math.min(100, Math.round(v / m * 100)));
  $('finHead').innerHTML = `<div class="pane">${ART.person(G.id, { love: 'laugh', slow: 'shy', friend: 'smile', end: 'sad' }[k])}</div><div><p>${LABEL[k]}</p><h2>${E[0]}</h2><dl>${[['호감', G.w, 34], ['신뢰', G.t, 32], ['부담', G.p, 14]].map(([n, v, m]) => `<dt>${n}</dt><dd><span style="width:${pct(v, m)}%"></span></dd>`).join('')}</dl></div>`;
  $('diaryT').textContent = `그때 ${G.c.name}의 속마음`;
  $('diary').innerHTML = G.diary.map(d => `<li class="${d.v >= 4 ? 'hi' : d.v <= -2 ? 'lo' : ''}"><small>${esc(d.day)}</small><q>${esc(d.said)}</q><p>${esc(d.th)}</p></li>`).join('');
  $('again').onclick = () => start(G.id, []); $('other').onclick = home; $('fin').scrollTop = 0;
}

// ---- 입력 ----
$('play').addEventListener('click', ev => { if (!ev.target.closest('.opts,.next,.back') && wake) wake(); });
$('card').onclick = () => wake && wake();
addEventListener('keydown', ev => {
  if (!G || $('play').hidden || ev.target.closest?.('input')) return;
  const b = $('foot').querySelectorAll('.opts button')[+ev.key - 1]; if (b) return b.click();
  if ((ev.key === ' ' || ev.key === 'Enter') && !ev.target.closest?.('button') && wake) { ev.preventDefault(); wake(); }
});
document.querySelectorAll('.back').forEach(b => b.onclick = () => { G?.cancel?.(); home(); });
home();
}
