'use strict';
const $ = (id) => document.getElementById(id);
const ICON = Object.fromEntries(Object.entries({
  atk: 'M5 19l3-3M6 14l4 4M9 15L19 5l1-1-1 5-7 8', shoot: 'M8 3c8 3 8 15 0 18M8 3v18M3 12h17M17 9l3 3-3 3', roll: 'M4 12a8 8 0 1 0 3-6M7 2v4h4', potion: 'M10 3h4M11 3v5l-5 8a3 3 0 0 0 3 5h6a3 3 0 0 0 3-5l-5-8V3M8 15h8', ult: 'M12 2v3M8 5h8l1 4v7l-2 3H9l-2-3V9zM12 9c2 2 2 5 0 6-2-1-2-4 0-6M9 22h6',
  sword: 'M5 19l3-3M6 14l4 4M9 15L19 5l1-1-1 5-7 8', hammer: 'M5 20l9-9M11 6l7 7 3-3-7-7z', sickle: 'M6 21l5-8M11 13C8 5 15 2 20 5c-5 0-7 4-6 9z', spear: 'M4 20L15 9M14 5l6-1-1 6-4 1-2-2z',
  long: 'M8 3c8 3 8 15 0 18M8 3v18M3 12h17M17 9l3 3-3 3', fan: 'M12 21V4M12 21L4 7M12 21l8-14M9 6l3-3 3 3', boom: 'M4 16l9-9 4 4-9 9zM16 6l3-3M19 8h2M17 3V2', cloak: 'M9 4h6l4 16H5zM9 4l3 4 3-4', shell: 'M12 3l8 4v6c0 4-4 7-8 8-4-1-8-4-8-8V7zM12 3v18', robe: 'M8 3l4 3 4-3 4 7-3 2v9H7v-9l-3-2z',
  frost: 'M12 2v20M3 7l18 10M21 7L3 17M9 3l3 3 3-3M9 21l3-3 3 3', thread: 'M13 2L5 13h6l-2 9 9-12h-6z', moss: 'M5 20C4 10 10 4 20 4c0 10-6 16-15 16zM5 20l9-9', fly: 'M12 8v8M12 10C8 3 3 6 5 10c1 3 5 2 7 0 2 2 6 3 7 0 2-4-3-7-7 0M10 18h4M11 21h2', comet: 'M21 3l-9 6M21 9l-6 4M15 3l-6 4M9 11a5 5 0 1 0 1 9 5 5 0 0 0-1-9',
  bag: 'M5 8h14l1 12H4zM9 8c0-6 6-6 6 0', pause: 'M8 5v14M16 5v14', hp: 'M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z', crit: 'M12 3v5M12 16v5M3 12h5M16 12h5M12 12h0', as: 'M4 6l7 6-7 6M12 6l7 6-7 6', ls: 'M12 3c5 7 6 9 6 12a6 6 0 0 1-12 0c0-3 1-5 6-12z', burn: 'M12 21c-8 0-7-8-3-11 0 3 2 3 2 3 0-5 1-7 3-10 0 5 5 7 5 12 0 4-3 6-7 6z', cdr: 'M12 7v5l4 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18', ms: 'M5 17h14l-2-4-5-1-2-6H6z', gold: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 8v8',
}).map(([k, d]) => [k, `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`]));
ICON.chain = ICON.thread; ICON.def = ICON.shell;
const ACTS = [['atk', '공격', '좌클릭'], ['shoot', '활', '우클릭'], ['roll', '구르기', 'Space'], ['relic1', '유물 1', 'Q'], ['relic2', '유물 2', 'E'], ['potion', '물약', 'F'], ['ult', '등불 해방', 'R']];
const DO = { roll, potion, ult, relic1: () => relic('relic1'), relic2: () => relic('relic2') };

const UI = {
  sel: null, chosen: save.max, bt: 0, mapT: 0, btns: {},
  banner(a, b) { const e = $('banner'); e.children[0].textContent = a; e.children[1].textContent = b; e.classList.add('on'); clearTimeout(this.bt); this.bt = setTimeout(() => e.classList.remove('on'), 2300); },
  wave(n, of, name) { $('wave').hidden = !n; if (n) { $('wave').children[0].textContent = name; $('wave').children[1].textContent = '물결 ' + n + ' / ' + of; $('wave').classList.remove('pop'); void $('wave').offsetWidth; $('wave').classList.add('pop'); } },
  toast(s, c, it) { const d = document.createElement('div'); if (it) d.innerHTML = thumb(it); d.append(s); if (c) d.style.color = c; $('toasts').append(d); while ($('toasts').children.length > 4) $('toasts').firstChild.remove(); setTimeout(() => { d.style.opacity = 0; setTimeout(() => d.remove(), 300); }, 2600); },
  hurt() { $('vig').classList.add('on'); setTimeout(() => $('vig').classList.remove('on'), 60); }, badge() { $('bbag').classList.add('new'); },
  open(html, small) { const s = $('sheet'); s.className = small ? 'small' : ''; s.innerHTML = html; s.scrollTop = 0; $('modal').hidden = false; paused = state === 'play'; input.atk = input.shoot = false; for (const k in keys) keys[k] = false; const b = s.querySelector('button'); if (b && !document.body.classList.contains('touch')) b.focus({ preventScroll: true }); },
  close() { $('modal').hidden = true; paused = false; if (state === 'camp') this.camp(); },
  play() { $('camp').hidden = $('title').hidden = $('modal').hidden = true; $('hud').hidden = false; this.wave(0); this.skills(); },
  skills() {
    $('acts').innerHTML = ACTS.filter(([a]) => a !== 'relic2' || save.eq.relic2).map(([a, n, k]) => { const it = a === 'atk' ? save.eq.weapon : a === 'shoot' ? save.eq.bow : save.eq[a]; return `<button data-a="${a}" aria-label="${n}" title="${it ? itemInfo(it).name : n}"><i></i>${it ? thumb(it) : ICON[a]}<em>${k}</em><u></u></button>`; }).join('');
    this.btns = {}; for (const b of $('acts').children) { const a = b.dataset.a; this.btns[a] = { b, i: b.querySelector('i'), u: b.querySelector('u') }; b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); if (ev.pointerType === 'touch') { touchOn(); } if (a === 'atk' || a === 'shoot') { input.aim = 'auto'; input[a] = true; b.setPointerCapture(ev.pointerId); } else DO[a](); }); for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { if (a === 'atk' || a === 'shoot') input[a] = false; }); }
  },
  camp() {
    this.chosen = clamp(this.chosen, 1, save.max); const n = this.chosen, t = THEMES[(n - 1) % 3], el = $('camp'); $('hud').hidden = $('title').hidden = true; el.hidden = false; $('banner').classList.remove('on');
    el.innerHTML = `<h2>등불 나무 야영지</h2><div class="stat"><span>레벨 <b>${save.lv}</b></span><span>코인 <b>${save.coins.toLocaleString()}</b></span><span>처치 <b>${save.kills.toLocaleString()}</b></span></div>
    <div class="floor"><div class="pickf"><button data-c="prev" aria-label="이전 층" ${n <= 1 ? 'disabled' : ''}>‹</button><span>${n}층${n === save.max ? ' · 최고 도달' : ''}</span><button data-c="next" aria-label="다음 층" ${n >= save.max ? 'disabled' : ''}>›</button></div><h3>${t.name}</h3><p>${t.desc}. 끝에는 ${FOES[t.boss].name}${josa(FOES[t.boss].name)} 기다립니다.</p><button class="main" data-c="go">${n}층으로 내려가기</button></div>
    <div class="row"><button data-c="gear">장비${save.bag.length ? ' ' + save.bag.length : ''}</button><button data-c="shop">상점</button><button data-c="help">조작법</button></div>`;
    if (save.pending) this.perk();
  },
  perk() {
    const o = Object.keys(STATS).sort(() => Math.random() - 0.5).slice(0, 3);
    this.open(`<h2>레벨 ${save.lv - save.pending + 1}, 축복을 고르세요</h2><div class="perks">${o.map((k) => `<button data-perk="${k}">${ICON[k === 'atk' ? 'sword' : k]}<b>${STATS[k].perk}</b><span>${STATS[k].name} ${pct(STATS[k].v)}${save.perks[k] ? ` · 현재 ${save.perks[k]}단계` : ''}</span></button>`).join('')}</div>`);
  },
  cell(it, k, cmp) { return it ? `<button class="cell ${this.sel === k ? 'sel' : ''} ${cmp && score(it) > score(cmp) ? 'up' : ''}" data-cell="${k}" style="--c:${RARITY[it.rar].color}" aria-label="${itemInfo(it).name}">${thumb(it)}<em>${Math.round(it.p * 10)}</em></button>` : `<button class="cell" disabled aria-label="빈 칸"></button>`; },
  find(k) { return k in save.eq ? save.eq[k] : save.bag.find((i) => 'b' + i.id === k); },
  gear() {
    $('bbag').classList.remove('new'); if (!this.find(this.sel || '')) this.sel = 'weapon'; const it = this.find(this.sel), on = this.sel in save.eq, d = itemInfo(it), cmp = (i) => save.eq[i.slot === 'relic' ? 'relic1' : i.slot];
    const cur = !on && cmp(it), top = $('sheet').scrollTop;
    this.open(`<div class="head"><h2>장비</h2><b>${save.coins.toLocaleString()} 코인</b><button data-c="close">닫기</button></div><div class="gear"><div><h3>장착 중</h3><div class="worn"><div class="me">${portrait(save.eq)}</div><div class="cells eq">${Object.keys(save.eq).map((k) => this.cell(save.eq[k], k) + `<small>${SLOT_NAME[k]}</small>`).map((h) => `<div>${h}</div>`).join('')}</div></div><h3>가방 ${save.bag.length}/${BAG}</h3><div class="cells">${save.bag.length ? save.bag.map((i) => this.cell(i, 'b' + i.id, cmp(i))).join('') : ''}</div>${save.bag.length ? '' : '<p>아직 비어 있습니다. 상자와 금테 두른 정예 적이 장비를 떨어뜨립니다.</p>'}${save.bag.length > 1 ? '<div class="row" style="margin-top:12px"><button data-c="junk">약한 장비 모두 팔기</button></div>' : ''}</div>
    <div class="info" style="--c:${RARITY[it.rar].color}"><div class="art">${thumb(it)}</div><h3>${d.name}</h3><div>${RARITY[it.rar].name} · ${on ? SLOT_NAME[this.sel] : SLOT_NAME[it.slot]}${WEAR[it.slot] ? ' 방어구' : ''} · 전투력 ${Math.round(it.p * 10)}</div><p>${d.desc}</p><div class="big">${itemMain(it)}</div><ul>${it.aff.map((a) => `<li>${STATS[a.k].name} ${pct(a.v)}</li>`).join('')}</ul>${cur ? `<p>장착 중: ${itemInfo(cur).name}, ${itemMain(cur)}</p>` : ''}
    <div class="row">${on ? '' : it.slot === 'relic' ? '<button data-c="eq1">유물 1에 장착</button><button data-c="eq2">유물 2에 장착</button>' : '<button data-c="eq">장착</button>'}</div><div class="row"><button data-c="up" ${save.coins < upCost(it) || it.p >= save.max + 2.5 ? 'disabled' : ''}>${it.p >= save.max + 2.5 ? '더 깊은 층에서 강화' : '강화 ' + upCost(it).toLocaleString() + '코인'}</button>${on ? '' : `<button data-c="sell">팔기 ${sellPrice(it).toLocaleString()}코인</button>`}</div></div></div>`);
    $('sheet').scrollTop = top;
  },
  equip(slot) { const it = this.find(this.sel), old = save.eq[slot]; save.bag.splice(save.bag.indexOf(it), 1); save.eq[slot] = it; if (old) save.bag.push(old); this.sel = slot; recalc(); dressHero(); hero.act = null; if (state === 'play') this.skills(); persist(); Sound.play('item'); this.gear(); },
  shop() {
    const c = Math.round(55 * grow(save.max, 1.18)), rows = [['weapon', 'sword', '무기 꾸러미', '근접 무기 하나'], ['bow', 'long', '활 꾸러미', '원거리 무기 하나'], ['armor', 'shell', '갑옷 꾸러미', '머리, 가슴, 다리, 발 가운데 하나'], ['relic', 'comet', '유물 꾸러미', '기술이 담긴 유물 하나']]; this.price = (s) => Math.round(c * (s === 'armor' ? 0.6 : 1));
    this.open(`<div class="head"><h2>두더지 상점</h2><b>${save.coins.toLocaleString()} 코인</b><button data-c="close">닫기</button></div><p>뭐가 나올지는 두더지도 모릅니다. ${save.max}층 수준의 장비가 나옵니다.</p><div class="shop">${rows.map(([s, i, n, d]) => `<button data-buy="${s}" ${save.coins < this.price(s) || save.bag.length >= BAG ? 'disabled' : ''}>${thumb({ slot: s === 'armor' ? 'chest' : s, type: i, rar: 2 })}<span><b>${n}</b>${d}</span><em>${this.price(s).toLocaleString()} 코인</em></button>`).join('')}</div>`, true);
  },
  help() { this.open(`<div class="head"><h2>조작법</h2><button data-c="close">닫기</button></div><dl class="keys"><dt>WASD</dt><dd>이동</dd><dt>좌클릭 · J</dt><dd>근접 공격, 세 번째가 가장 강함</dd><dt>우클릭 · K</dt><dd>활쏘기, 화살은 저절로 채워짐</dd><dt>Space</dt><dd>구르기, 구르는 동안 무적</dd><dt>Q · E</dt><dd>유물</dd><dt>F</dt><dd>회복 물약</dd><dt>R</dt><dd>등불 해방, 공격해서 채움</dd><dt>Tab · I</dt><dd>장비</dd><dt>Esc</dt><dd>일시정지</dd></dl><p>휴대폰에서는 왼쪽을 끌어 움직이고, 공격은 가까운 적을 저절로 겨눕니다. 바닥에 색이 차오르면 곧 공격이 떨어질 자리이니 피하세요.</p>`, true); },
  pause() { if (state !== 'play') return; this.open(`<h2>잠시 멈춤</h2><div class="shop"><button data-c="close">계속하기</button><button data-c="gear">장비</button><button data-c="help">조작법</button><button data-c="mute">${save.mute ? '소리 켜기' : '소리 끄기'}</button><button data-c="leave">야영지로 돌아가기</button></div>`, true); },
  result(win) {
    if (state !== 'done' && state !== 'dead') return; const m = Math.floor(run.t / 60), s = Math.floor(run.t % 60);
    this.open(`<h2>${win ? stage + '층을 밝혔습니다' : '등불이 꺼졌습니다'}</h2>${win ? '' : '<p>모은 장비와 코인, 경험치는 그대로 남습니다. 장비를 강화해 다시 내려가 보세요.</p>'}<div class="stat"><span>처치 <b>${run.kills}</b></span><span>코인 <b>${run.coins}</b></span><span>장비 <b>${run.items.length}</b></span><span>시간 <b>${m}분 ${s}초</b></span></div><div class="row"><button class="main" data-c="home">야영지로</button></div>`, true);
    if (win) this.chosen = stage + 1;
  },
  hud() {
    if ($('hud').hidden) return; const h = hero; $('hpb').style.transform = `scaleX(${clamp(h.hp / S.max, 0, 1)})`; $('hpt').textContent = Math.ceil(h.hp) + ' / ' + S.max; $('xpb').style.transform = `scaleX(${save.xp / xpNeed(save.lv)})`; $('lv').textContent = save.lv; $('coin').textContent = save.coins.toLocaleString() + ' 코인'; $('soul').textContent = '불씨 ' + run.revive;
    $('bossbar').hidden = !boss; if (boss) { $('bname').textContent = boss.K.name; $('bhp').style.transform = `scaleX(${Math.max(0, boss.hp / boss.max)})`; }
    for (const a in this.btns) { const { b, i, u } = this.btns[a]; let k = 0, s = ''; if (a === 'shoot') { s = h.ammo; k = h.ammo ? 0 : 1; } else if (a === 'ult') { k = 1 - h.ult / 100; b.classList.toggle('ready', h.ult >= 100); } else if (a !== 'atk') { const t = h.cd[a], full = a === 'roll' ? 0.95 : a === 'potion' ? 18 : RELICS[save.eq[a].type].cd; k = t / full; s = t > 0.95 ? Math.ceil(t) : ''; } i.style.transform = `scaleY(${clamp(k, 0, 1)})`; if (u.textContent !== String(s)) u.textContent = s; }
    if (--this.mapT < 0) { this.mapT = 12; this.map(); } if (save.pending && state === 'play' && !paused && !foes.length && $('modal').hidden) this.perk();
  },
  map() {
    const c = $('map').getContext('2d'); c.clearRect(0, 0, 170, 120); const px = (r) => [r.gx * 33 + 19, r.gz * 29 + 16], vis = (r) => r.seen || world.rooms.some((o) => o.seen && (o.from === r || r.from === o)); c.lineWidth = 6; c.strokeStyle = '#1b0a20c0';
    for (const r of world.rooms) if (r.from && vis(r) && (r.seen || r.from.seen)) { c.beginPath(); c.moveTo(...px(r)); c.lineTo(...px(r.from)); c.stroke(); }
    for (const r of world.rooms) if (vis(r)) { const [x, y] = px(r); c.fillStyle = r.role === 'boss' ? '#ff5f76' : r.role === 'side' ? '#ffd24a' : r.state === 2 ? '#d8ff7a' : r.seen ? '#dcc3dc' : '#7d5384'; c.fillRect(x - 11, y - 9, 22, 18); }
    const i = world.tile(hero.x, hero.z); c.fillStyle = '#fff'; c.strokeStyle = '#26102b'; c.lineWidth = 2.5; c.beginPath(); c.arc(((i % world.W) / SW) * 33 + 2.5, (Math.floor(i / world.W) / SH) * 29 + 2, 4.5, 0, TAU); c.fill(); c.stroke();
  },
  poll() { if (input.stick) return; const k = (a, b) => (keys[a] || keys[b] ? 1 : 0); input.x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'); input.z = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'); },
};
function josa(w) { return (w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '이' : '가'; }
function touchOn() { document.body.classList.add('touch'); }
if (matchMedia('(pointer: coarse)').matches) touchOn();
$('bbag').innerHTML = ICON.bag; $('bpause').innerHTML = ICON.pause;
$('bbag').onclick = () => { if (state === 'play') UI.gear(); }; $('bpause').onclick = () => UI.pause();

document.addEventListener('click', (ev) => {
  const t = ev.target.closest('[data-c],[data-perk],[data-cell],[data-buy]'); if (!t) return; Sound.init(); Sound.play('tap'); const d = t.dataset;
  if (d.perk) { if (!save.pending) return; save.perks[d.perk] = (save.perks[d.perk] || 0) + 1; save.pending--; recalc(); persist(); if (save.pending) UI.perk(); else UI.close(); return; }
  if (d.cell) { UI.sel = d.cell; UI.gear(); return; }
  if (d.buy) { const cost = UI.price(d.buy); if (save.coins < cost || save.bag.length >= BAG) return; save.coins -= cost; const it = makeItem(d.buy === 'armor' ? pick(WEAR_KEYS) : d.buy, save.max - 0.3, 0.7); save.bag.push(it); UI.sel = 'b' + it.id; persist(); Sound.play('item'); UI.gear(); return; }
  const it = UI.sel && UI.find(UI.sel);
  ({ prev() { UI.chosen--; UI.camp(); }, next() { UI.chosen++; UI.camp(); }, go() { startStage(UI.chosen); }, gear() { UI.gear(); }, shop() { UI.shop(); }, help() { UI.help(); }, close() { UI.close(); }, mute() { Sound.toggle(); UI.pause(); }, leave() { persist(); $('modal').hidden = true; paused = false; goCamp(); }, home() { $('modal').hidden = true; paused = false; goCamp(); },
    eq() { UI.equip(it.slot); }, eq1() { UI.equip('relic1'); }, eq2() { UI.equip('relic2'); },
    up() { const c = upCost(it); if (save.coins < c) return; save.coins -= c; it.p = Math.round((it.p + 0.4) * 10) / 10; recalc(); persist(); Sound.play('level'); UI.gear(); }, sell() { save.coins += sellPrice(it); save.bag.splice(save.bag.indexOf(it), 1); UI.sel = null; persist(); Sound.play('coin'); UI.gear(); },
    junk() { save.bag = save.bag.filter((i) => { const c = save.eq[i.slot === 'relic' ? 'relic1' : i.slot]; if (score(i) > score(c)) return true; save.coins += sellPrice(i); return false; }); UI.sel = null; persist(); Sound.play('coin'); UI.gear(); } })[d.c]();
});
$('go').onclick = () => { Sound.init(); Sound.play('level'); state = 'camp'; UI.camp(); };

const PRESS = { Space: roll, KeyF: potion, KeyR: ult, KeyQ: DO.relic1, KeyE: DO.relic2, Digit1: DO.relic1, Digit2: DO.relic2 };
addEventListener('keydown', (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return; const c = ev.code, open = !$('modal').hidden;
  if (c === 'Escape' || c === 'Tab' && state === 'play' || c === 'KeyI') { ev.preventDefault(); if (ev.repeat) return; if (open) { if (!$('sheet').querySelector('[data-perk],[data-c=home]')) UI.close(); } else if (state === 'play') c === 'Escape' ? UI.pause() : UI.gear(); else if (state === 'camp' && c === 'KeyI') UI.gear(); return; }
  if (open || state !== 'play') return; if (c.startsWith('Arrow') || c === 'Space') ev.preventDefault(); keys[c] = true; if (c === 'KeyJ') { input.atk = true; input.aim = 'auto'; } if (c === 'KeyK') { input.shoot = true; input.aim = 'auto'; } if (!ev.repeat && PRESS[c]) PRESS[c]();
});
addEventListener('keyup', (ev) => { keys[ev.code] = false; if (ev.code === 'KeyJ') input.atk = false; if (ev.code === 'KeyK') input.shoot = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; input.atk = input.shoot = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && $('modal').hidden) UI.pause(); });
addEventListener('contextmenu', (ev) => ev.preventDefault());

const knob = (x, y) => { $('knob').style.transform = `translate(${x}px,${y}px)`; };
canvas.addEventListener('pointerdown', (ev) => {
  if (state !== 'play') return; window.focus();
  if (ev.pointerType === 'touch') { touchOn(); if (!input.stick && ev.clientX < vw * 0.55) { const r = $('pad').getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, near = Math.hypot(ev.clientX - cx, ev.clientY - cy) < 90; input.stick = { id: ev.pointerId, x: near ? cx : ev.clientX, y: near ? cy : ev.clientY }; canvas.setPointerCapture(ev.pointerId); stickMove(ev); } return; }
  input.aim = 'mouse'; input.mx = ev.clientX; input.my = ev.clientY; if (ev.button === 0) input.atk = true; if (ev.button === 2) input.shoot = true;
});
function stickMove(ev) { const s = input.stick; if (!s || s.id !== ev.pointerId) return; let x = ev.clientX - s.x, y = ev.clientY - s.y; const m = Math.hypot(x, y), k = m > 48 ? 48 / m : 1; x *= k; y *= k; knob(x, y); input.x = x / 48; input.z = y / 48; }
addEventListener('pointermove', (ev) => { if (ev.pointerType === 'touch') return stickMove(ev); input.mx = ev.clientX; input.my = ev.clientY; if (Math.abs(ev.movementX) + Math.abs(ev.movementY) > 2) input.aim = 'mouse'; });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (ev) => { if (input.stick && input.stick.id === ev.pointerId) { input.stick = null; input.x = input.z = 0; knob(0, 0); } if (ev.pointerType !== 'touch') { if (ev.button === 0) input.atk = false; if (ev.button === 2) input.shoot = false; } });
// mousedown으로도 받아 두 버튼을 함께 누르는 경우를 처리
canvas.addEventListener('mousedown', (ev) => { if (state !== 'play' || document.body.classList.contains('touch') && ev.sourceCapabilities && ev.sourceCapabilities.firesTouchEvents) return; if (ev.button === 0) input.atk = true; if (ev.button === 2) input.shoot = true; });
addEventListener('mouseup', (ev) => { if (ev.button === 0) input.atk = false; if (ev.button === 2) input.shoot = false; });

resize(); goCamp(); state = 'title'; $('camp').hidden = true; if (!$('modal').hidden) $('modal').hidden = true; $('title').hidden = false;
$('go').disabled = false; $('go').textContent = hadSave ? '이어하기' : '모험 시작';
requestAnimationFrame(frame);
