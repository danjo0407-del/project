'use strict';
const canvas = document.getElementById('view'), over = document.getElementById('over'), pen = over.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 1, 120); scene.fog = new THREE.Fog(0, 26, 48); scene.background = new THREE.Color();
const hemi = new THREE.HemisphereLight(0xffffff, 0x333333, 0.62), sun = new THREE.DirectionalLight(0xffffff, 0.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.002;
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 70 }); scene.add(hemi, sun, sun.target);
const heroLight = new THREE.PointLight(0xfff0b0, 1, 13, 1.6); scene.add(heroLight);
const lampLights = [0, 1].map(() => { const l = new THREE.PointLight(0xffd890, 0, 16, 1.6); scene.add(l); return l; });

let vw = 1, vh = 1, quality = 1, world, hero, state = 'title', paused = false, stage = 1, time = 0, shake = 0, slow = 0, flowT = 0, boss = null, portal = null, hitStop = 0;
let foes = [], shots = [], teles = [], waves = [], zones = [], drops = [], flashes = [], texts = [], chests = [], camp = {};
let S = {}, run = null;
const input = { x: 0, z: 0, atk: false, shoot: false, aim: 'auto', mx: 0, my: 0, stick: null }, keys = {};

function resize() {
  vw = innerWidth; vh = innerHeight; const d = Math.min(devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(d * quality); renderer.setSize(vw, vh, false); over.width = vw * d; over.height = vh * d; pen.setTransform(d, 0, 0, d, 0, 0);
  camera.aspect = vw / vh; camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

// ───────── 능력치
function recalc() {
  S = { atk: 0, crit: 0.05, as: 0, hp: 0, ls: 0, burn: 0, chain: 0, cdr: 0, ms: 0, def: 0, gold: 0 };
  for (const k in save.perks) S[k] += STATS[k].v * save.perks[k];
  for (const s in save.eq) { const it = save.eq[s]; if (it) for (const a of it.aff) S[a.k] += a.v; }
  let hp = 0; for (const s of WEAR_KEYS) { const it = save.eq[s], A = itemInfo(it); hp += A.hp * grow(it.p, 1.18); for (const k in A.st) S[k] += A.st[k]; }
  S.def = Math.min(S.def, 0.6); S.cdr = Math.min(S.cdr, 0.55); S.as = Math.min(S.as, 1.2); S.crit = Math.min(S.crit, 0.8); S.ls = Math.min(S.ls, 0.12);
  S.max = Math.round(hp * (1 + S.hp) * (1 + 0.03 * (save.lv - 1))); S.pow = 1 + S.atk + 0.03 * (save.lv - 1);
  if (hero) hero.hp = Math.min(hero.hp, S.max);
}
const atkOf = (slot) => itemInfo(save.eq[slot]).dmg * grow(save.eq[slot].p) * S.pow;
const relicPow = (it) => 13 * grow(it.p) * S.pow;

function dressHero() {
  if (hero.g) { scene.remove(hero.g); hero.g.traverse((o) => { if (o.isMesh && hero.list.some(([q, t]) => q === o && t === SKIN)) o.geometry.dispose(); }); } const m = heroModel(save.eq); hero.g = m.g; hero.p = m.p; hero.list = meshList(m.g); scene.add(m.g);
}
function enter(theme, isCamp) {
  for (const l of [foes, shots, teles, waves, zones, drops, flashes, chests]) { for (const o of l) { const g = o.g || o.mesh; if (g) scene.remove(g); } l.length = 0; }
  if (portal) scene.remove(portal.g); if (camp.g) scene.remove(camp.g); if (world) { scene.remove(world.group); world.dispose(); }
  portal = null; boss = null; camp = {}; texts.length = 0; world = new World(theme, isCamp); scene.add(world.group);
  scene.fog.color.setHex(theme.bg); scene.background.setHex(theme.bg); hemi.color.setHex(theme.sky); hemi.groundColor.setHex(theme.ground); sun.color.setHex(theme.sun);
  recalc(); const r = world.rooms[0], old = hero && hero.g;
  if (old) scene.remove(old);
  hero = { x: r.x, z: r.z + (isCamp ? 5 : 0), a: 0, r: 0.45, hp: S.max, cd: { roll: 0, potion: 0, relic1: 0, relic2: 0 }, ammo: 8, ammoT: 0, ult: hero ? hero.ult || 0 : 0, combo: 0, act: null, pose: REST.slice(), roll: 0, inv: 0, vx: 0, vz: 0, walk: 0, rage: 0, face: 0 };
  dressHero(); Sound.setTheme(theme); Sound.setTense(0); camPos.set(hero.x, 0, hero.z);
}
function goCamp() {
  state = 'camp'; run = null; enter(THEMES[0], true); const r = world.rooms[0], g = camp.g = new THREE.Group(); g.position.set(r.x, 0, r.z); scene.add(g);
  // 등불 나무
  add(g, cyl(0.45, 0.95, 4.2, 8), 0x7a4a3a, [0, 2.1, -2]); for (let i = 0; i < 7; i++) { const a = i * 0.9, q = 1.6 + (i % 2) * 0.7; add(g, rock(), i % 2 ? 0x2f9e86 : 0x267f74, [Math.sin(a) * q, 4.7 + (i % 3) * 0.6, -2 + Math.cos(a) * q * 0.7], 1.35);
    const l = node(g, Math.sin(a) * 2.3, 3.1 + (i % 2) * 0.4, -1.6 + Math.cos(a) * 1.5); add(l, gem(), i % 2 ? LIGHT : 0xff8fb0, [0, 0, 0], [0.18, 0.28, 0.18], null, 1.4); add(l, cyl(0.02, 0.02, 1, 4), 0x4a2a30, [0, 0.7, 0]); }
  // 상인 두더지
  const m = camp.m = node(g, 5.5, 0, 0.5); m.rotation.y = -0.6; add(m, ball(), 0x6a4a5a, [0, 0.8, 0], [0.65, 0.85, 0.6]); add(m, ball(), 0xff9fae, [0, 1.15, 0.6], 0.15); for (const s of [-1, 1]) { add(m, geo('Torus', 0.15, 0.04, 5, 10), 0xffd08a, [0.18 * s, 1.35, 0.5]); add(m, ball(), 0xffc8b0, [0.6 * s, 0.7, 0.3], [0.15, 0.2, 0.15]); }
  add(m, cone(0.5, 0.6, 7), 0xff7a5c, [0, 1.85, -0.1]); add(m, geo('Cylinder', 1.1, 0.9, 0.7, 8), 0x9b4a3a, [0, 0.35, 1.3]); for (let i = 0; i < 4; i++) add(m, gem(), [LIGHT, 0x62d9ff, 0xff8fd0, 0xffd24a][i], [-0.6 + i * 0.4, 0.9, 1.3], [0.12, 0.2, 0.12], null, 0.8);
  world.lamp(r, r.x - 6, r.z - 3, true); world.lamp(r, r.x + 8, r.z - 3, true); UI.camp();
}
function startStage(n) {
  stage = n; state = 'play'; paused = false; run = { squads: [], lastSquad: null, kills: 0, coins: 0, items: [], revive: 2, t: 0 }; enter(THEMES[(n - 1) % 3]); hero.ult = 0;
  for (const r of world.rooms) if (r.role === 'side') chests.push(spawnChest(r.x, r.z, r)); world.rooms[0].state = 2;
  UI.play(); UI.banner(world.theme.name, n + '층 · ' + world.theme.desc);
}
function spawnChest(x, z, room) { const m = chestModel(); m.g.position.set(x, 0, z); scene.add(m.g); return { x, z, g: m.g, lid: m.lid, room, open: 0 }; }

// ───────── 효과
const PN = 420, puffs = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial(), PN), pd = Array.from({ length: PN }, () => ({ l: 0 })), dummy = new THREE.Object3D(), tint = new THREE.Color();
puffs.frustumCulled = false; for (let i = 0; i < PN; i++) puffs.setColorAt(i, tint.setHex(0xffffff)); scene.add(puffs, trailMesh); let pi = 0;
function burst(x, y, z, color, n = 8, v = 5, size = 1) { for (let i = 0; i < n; i++) { const p = pd[pi], a = rnd(TAU), s = rnd(0.3, 1) * v; Object.assign(p, { x, y, z, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: rnd(0.2, 1) * v, l: rnd(0.3, 0.6), m: 0.6, s: size }); puffs.setColorAt(pi, tint.setHex(color)); pi = (pi + 1) % PN; } puffs.instanceColor.needsUpdate = true; }
function flat(g, color, op) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 2; return m; }
const flatGeo = {}; function sector(r0, r1, arc) { const k = [r0, r1, arc].join(); if (!flatGeo[k]) { flatGeo[k] = new THREE.RingGeometry(r0, r1, 36, 1, -Math.PI / 2 - arc / 2, arc); flatGeo[k].rotateX(-Math.PI / 2); } return flatGeo[k]; }
function flash(mesh, x, z, a, life, grow1 = 1, y = 0.9) { mesh.position.set(x, y, z); mesh.rotation.y = a; scene.add(mesh); flashes.push({ mesh, l: life, m: life, o: mesh.material.opacity, g: grow1 }); }
function ringFx(x, z, r, color) { flash(flat(sector(0.82, 1, TAU), color, 0.9), x, z, 0, 0.35, r, 0.3); }
function text(x, z, s, color, big) { texts.push({ x: x + rnd(-0.4, 0.4), y: 1.9, z, s, color, big, l: 0.75 }); if (texts.length > 50) texts.shift(); }
function drop(d) { scene.remove(d.mesh); d.mesh.material.dispose(); }

// ───────── 예고 장판
function tele(o) { // {x,z,r,t,fn,owner,line,a}
  const g = new THREE.Group(), c = o.color || world.theme.tele || 0xff4a5c, sh = o.line ? geo('Plane', 1, 1) : sector(0, 1, TAU); const base = flat(sh, c, 0.22), fill = flat(sh, c, 0.38), rim = o.line ? null : flat(sector(0.93, 1, TAU), 0xffd0c0, 0.9);
  if (o.line) for (const m of [base, fill]) m.rotation.x = -Math.PI / 2;
  g.add(base, fill); if (rim) { rim.scale.setScalar(o.r); g.add(rim); base.scale.setScalar(o.r); }
  g.position.set(o.x, 0.12, o.z); g.rotation.y = o.a || 0; if (o.line) { base.scale.set(o.r * 2, o.line, 1); base.position.z = o.line / 2; } scene.add(g); teles.push(Object.assign(o, { g, fill, l: o.t }));
}
function stepTeles(dt) {
  for (let i = teles.length - 1; i >= 0; i--) { const t = teles[i]; t.l -= dt; const k = 1 - t.l / t.t;
    if (t.line) { t.fill.scale.set(t.r * 2, t.line * k, 1); t.fill.position.z = t.line * k / 2; } else t.fill.scale.setScalar(Math.max(0.01, t.r * k));
    const dead = t.owner && t.owner.hp <= 0; if (t.l <= 0 || dead) { teles.splice(i, 1); scene.remove(t.g); t.g.children.forEach((m) => m.material.dispose()); if (!dead && t.fn) t.fn(t); } }
}
function blastHero(x, z, r, dmg, color = 0xff7a5c) { ringFx(x, z, r, color); burst(x, 0.4, z, color, 14, 7); Sound.play('boom'); quake(0.25); if (Math.hypot(hero.x - x, hero.z - z) < r + 0.25) hurtHero(dmg, x, z); }
function quake(v) { if (!calm) shake = Math.max(shake, v); }

// ───────── 적
function spawn(kind, x, z, elite) {
  const K = FOES[kind], g = grow(stage), m = foeModel(kind), hp = K.hp * g * (elite ? 3.2 : 1) * (stage < 2 ? 0.8 : 1 + 0.38 * (stage - 1)) * (K.boss ? 1.5 : 1);
  const e = { kind, K, x, z, a: Math.atan2(hero.x - x, hero.z - z), r: K.r * (elite ? 1.25 : 1), hp, max: hp, dmg: K.dmg * grow(stage, 1.2) * (1.15 + 0.16 * (stage - 1)) * (elite ? 1.25 : 1), g: m.g, p: m.p, list: meshList(m.g), born: 0.7, cd: rnd(0.4, 1.6), act: null, t: 0, freeze: 0, burn: 0, burnT: 0, kx: 0, kz: 0, fl: 0, walk: rnd(9), elite, haste: 0, n: 0, sc: elite ? 1.35 : 1 };
  if (elite) { const c = add(m.g, geo('Torus', 0.9, 0.06, 4, 16), 0xffd24a, [0, 0.12, 0], null, [Math.PI / 2, 0, 0], 1); c.scale.setScalar(K.r * 1.3); }
  m.g.position.set(x, -2, z); scene.add(m.g); foes.push(e); burst(x, 0.2, z, 0xffffff, 6, 3); return e;
}
function spot(room, away = 6) { for (let k = 0; k < 40; k++) { const [x, z] = world.pos(pick(room.tiles)); if (Math.hypot(x - hero.x, z - hero.z) > away && !world.blocked(x, z, 0.9)) return [x, z]; } return [room.x, room.z]; }
const waveCount = (r) => (r.role === 'side' ? 1 : 3);
function nextSquad() { // 한 바퀴를 다 쓸 때까지 같은 구성이 다시 나오지 않습니다
  if (!run.squads.length) run.squads = SQUADS.filter((q) => q.at <= stage).sort(() => Math.random() - 0.5); let k = run.squads.findIndex((q) => q !== run.lastSquad); return (run.lastSquad = run.squads.splice(Math.max(0, k), 1)[0]);
}
function wave(room) {
  room.wave++; const n = waveCount(room), q = nextSquad(), last = room.wave === n; let budget = (7 + Math.min(5, stage * 0.6) + room.i * 0.8) * (0.5 + room.wave * 0.14); room.squad = q;
  if (last && n > 1 && Math.random() < 0.6) { spawn(q.lead[0], ...spot(room), true); budget -= 3; }
  for (const k of q.lead) { spawn(k, ...spot(room)); budget -= FOES[k].w; } while (budget > 0) { const k = pick(q.mix); budget -= FOES[k].w; spawn(k, ...spot(room)); }
  UI.wave(room.wave, n, q.name); if (room.wave > 1) Sound.play('bell');
}
function startRoom(r) {
  r.state = 1; r.wave = 0; world.gates(r, true); Sound.play('gate'); Sound.setTense(r.role === 'boss' ? 2 : 1);
  if (r.role === 'boss') { boss = spawn(world.theme.boss, r.x, r.z - 5); boss.room = r; boss.cd = 1.8; UI.banner(boss.K.name, '쓰러뜨리고 성소의 불을 밝히세요'); Sound.play('bell'); } else wave(r);
}
function clearRoom(r) {
  r.state = 2; UI.wave(0); world.gates(r, false); Sound.play('gate'); Sound.setTense(0);
  for (const l of world.lamps) if (l.r === r) { l.lit = true; l.f.visible = true; burst(l.x, 1.8, l.z, LIGHT, 14, 4); }
  if (r.role === 'fight') { UI.toast('방의 등불을 밝혔습니다'); if (Math.random() < 0.6) chests.push(spawnChest(r.x, r.z)); }
  heal(S.max * 0.08);
}
function hurtFoe(e, dmg, o = {}) {
  if (e.hp <= 0 || e.born > 0) return; const crit = !o.dot && Math.random() < S.crit; if (crit) dmg *= 2; if (hero.rage > 0) dmg *= 1.4; if (e.freeze > 0) dmg *= 1.2;
  dmg *= o.dot ? 1 : rnd(0.92, 1.08); e.hp -= dmg; e.fl = 0.09; text(e.x, e.z, Math.max(1, Math.round(dmg)), o.dot ? '#ffa04a' : crit ? '#ffe04a' : '#fff', crit);
  if (!o.dot) { Sound.play(crit ? 'crit' : 'hit'); burst(e.x, 0.9, e.z, crit ? 0xffe04a : 0xffffff, crit ? 9 : 4, 5, 0.8); heal(dmg * S.ls, true); if (!o.ult) hero.ult = Math.min(100, hero.ult + (o.proc ? 0.4 : 1.6)); }
  const kb = (o.kb || 0) * (e.K.boss ? 0 : e.r > 0.85 ? 0.4 : 1); if (kb) { const d = Math.hypot(e.x - o.x, e.z - o.z) || 1; e.kx += (e.x - o.x) / d * kb; e.kz += (e.z - o.z) / d * kb; }
  if (S.burn && !o.dot) { e.burn = Math.max(e.burn, dmg * S.burn / 3); e.burnT = 3; }
  if (S.chain && !o.proc && !o.dot && Math.random() < S.chain) zap(e.x, e.z, 3, dmg * 0.6, e);
  if (e.hp <= 0) killFoe(e);
}
function killFoe(e) {
  run.kills++; save.kills++; Sound.play('die'); burst(e.x, 0.8, e.z, 0xffffff, 10, 6); burst(e.x, 0.8, e.z, LIGHT, 8, 4, 0.7); scene.remove(e.g);
  gainXp(Math.round(e.K.xp * grow(stage, 1.2) * (e.elite ? 3 : 1))); const n = e.K.boss ? 14 : e.elite ? 5 : Math.random() < 0.6 ? 1 : 0; for (let i = 0; i < n; i++) loot(e.x, e.z, 'coin');
  if (Math.random() < (e.elite ? 0.8 : 0.07)) loot(e.x, e.z, 'heart'); if (e.elite || Math.random() < 0.08) loot(e.x, e.z, 'item', randomItem(stage, e.elite ? 1 : 0));
  if (e.K.boss) {
    quake(0.8); slow = 0.9; Sound.play('boom'); for (const f of foes) if (f !== e && f.hp > 0) { f.hp = 0; scene.remove(f.g); burst(f.x, 0.8, f.z, 0xffffff, 8); } shots.forEach((s) => { if (s.foe) s.l = 0; });
    waves.forEach(drop); waves.length = 0; const r = e.room; boss = null; clearRoom(r); chests.push(Object.assign(spawnChest(r.x, r.z + 3), { big: true }));
    const g = new THREE.Group(); add(g, geo('Torus', 1.5, 0.2, 6, 14), 0xffd08a, [0, 1.7, 0]); const c = flat(sector(0, 1.4, TAU), LIGHT, 0.75); c.rotation.x = Math.PI / 2; c.position.y = 1.7; g.add(c); g.position.set(r.x, 0, r.z - 6); scene.add(g); portal = { g, x: r.x, z: r.z - 5.6 };
    save.max = Math.max(save.max, stage + 1); persist(); UI.banner('성소에 불이 켜졌습니다', '상자를 열고 빛의 문으로 돌아가세요');
  }
}
function seek(e, dt, spd, want = 0) {
  const dx = hero.x - e.x, dz = hero.z - e.z, d = Math.hypot(dx, dz) || 1; let mx = dx / d, mz = dz / d;
  if (want && d < want) { mx = -mx; mz = -mz; } else if (want && d < want + 2.5) { const s = e.walk % 2 > 1 ? 1 : -1; [mx, mz] = [mz * s, -mx * s]; }
  else if (!world.los(e.x, e.z, hero.x, hero.z)) { const i = world.tile(e.x, e.z); let b = i, v = world.flow[i] < 0 ? 999 : world.flow[i]; for (const k of [1, -1, world.W, -world.W]) if (world.flow[i + k] >= 0 && world.flow[i + k] < v) { v = world.flow[i + k]; b = i + k; } const [x, z] = world.pos(b), q = Math.hypot(x - e.x, z - e.z) || 1; mx = (x - e.x) / q; mz = (z - e.z) / q; }
  for (const o of foes) if (o !== e && o.hp > 0) { const ox = e.x - o.x, oz = e.z - o.z, q = Math.hypot(ox, oz), m = e.r + o.r; if (q < m && q > 0.01) { mx += ox / q * 1.2; mz += oz / q * 1.2; } }
  const k = Math.max(1, Math.hypot(mx, mz)); world.move(e, mx / k * spd * dt, mz / k * spd * dt); e.a = turn(e.a, Math.atan2(dx, dz), dt * 8); e.moving = true; return d;
}
const turn = (a, b, k) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + clamp(d, -k, k); };
function fire(x, z, a, spd, dmg, o = {}) {
  const g = new THREE.Group(), foe = o.foe; if (o.arrow) { add(g, cyl(0.04, 0.04, 1.1, 5), 0xf0dcc0, [0, 0, 0], null, [Math.PI / 2, 0, 0]); add(g, cone(0.1, 0.3, 5), o.color || 0xffffff, [0, 0, 0.6], null, [Math.PI / 2, 0, 0], 0.6); } else add(g, gem(), o.color || 0xffa53a, [0, 0, 0], o.size || 0.28, null, 1.2);
  g.position.set(x, 0.95, z); g.rotation.y = a; scene.add(g); shots.push(Object.assign({ x, z, a, spd, dmg, foe, g, l: o.life || 3, r: 0.3, hit: new Set(), pierce: 0 }, o));
}
const ACT = {
  ring(e, t0) { if (e.n < (e.hp < e.max / 2 ? 4 : 3) && e.t > e.n * 0.55 + 0.4) { const k = 14; for (let i = 0; i < k; i++) fire(e.x, e.z, i / k * TAU + e.n * 0.22, 6.5, e.dmg * 0.7, { foe: 1, color: 0xff8fb0 }); Sound.play('zap'); e.n++; } return e.t > 2.4; },
  spiral(e) { if (e.t > 0.4 + e.n * 0.11 && e.n < 30) { for (let i = 0; i < 3; i++) fire(e.x, e.z, i / 3 * TAU + e.n * 0.21, 6.5, e.dmg * 0.6, { foe: 1, color: 0xffb347 }); e.n++; Sound.play('shoot'); } return e.t > 4.4; },
  rain(e) { if (e.t > e.n * 0.22 && e.n < 10) { const near = e.n % 3 === 0, [x, z] = near ? [hero.x, hero.z] : world.pos(pick(e.room.tiles)); tele({ x, z, r: 2.1, t: 1.15, owner: e, fn: () => blastHero(x, z, 2.1, e.dmg) }); e.n++; } return e.t > 3; },
  summon(e) { if (!e.n && e.t > 0.6) { e.n = 1; const c = foes.filter((f) => f.hp > 0).length; for (let i = c; i < 4; i++) spawn(pick(nextSquad().lead), ...spot(e.room, 4)); } return e.t > 1.4; },
  slam(e) { if (!e.n) { e.n = 1; tele({ x: e.x, z: e.z, r: 5, t: 1.1, owner: e, fn: (t) => { blastHero(t.x, t.z, 5, e.dmg * 1.3); shock(e, 11); } }); } return e.t > 2; },
  toll(e) { if (e.n < 3 && e.t > 0.6 + e.n * 0.85) { shock(e, 15); Sound.play('bell'); e.n++; } return e.t > 3.8; },
  charge(e, dt) {
    const c = e.hp < e.max / 2 ? 4 : 3, per = 1.35, k = Math.floor(e.t / per), u = e.t - k * per; if (k >= c) return true;
    if (e.n === k) { e.n++; e.ca = Math.atan2(hero.x - e.x, hero.z - e.z); tele({ x: e.x, z: e.z, a: e.ca, r: 1.5, line: 13, t: 0.75, owner: e }); }
    e.a = e.ca; if (u > 0.75 && u < 1.25) { world.move(e, Math.sin(e.ca) * 26 * dt, Math.cos(e.ca) * 26 * dt); if (dist(e) < e.r + 0.7) hurtHero(e.dmg * 1.2, e.x, e.z); } return false;
  },
};
const dist = (e) => Math.hypot(hero.x - e.x, hero.z - e.z);
function shock(e, max) { const mesh = flat(sector(0.9, 1, TAU), 0xffd08a, 0.9); mesh.position.set(e.x, 0.35, e.z); mesh.scale.setScalar(0.1); scene.add(mesh); waves.push({ x: e.x, z: e.z, r: 1, max, dmg: e.dmg, mesh }); }
function stepFoe(e, dt) {
  const g = e.g, p = e.p; e.fl -= dt; e.moving = false;
  if (e.born > 0) { e.born -= dt; g.position.set(e.x, -2 * clamp(e.born / 0.7, 0, 1), e.z); g.rotation.y = e.a; g.scale.setScalar(e.sc); return; }
  if (e.burnT > 0) { e.burnT -= dt; e.bt = (e.bt || 0) - dt; if (e.bt <= 0) { e.bt = 0.5; hurtFoe(e, e.burn / 2, { dot: 1 }); burst(e.x, 1.2, e.z, 0xffa04a, 3, 2, 0.8); if (e.hp <= 0) return; } }
  if (Math.abs(e.kx) + Math.abs(e.kz) > 0.1) { world.move(e, e.kx * dt, e.kz * dt); const k = Math.exp(-7 * dt); e.kx *= k; e.kz *= k; }
  const skin = e.fl > 0 ? 1 : e.freeze > 0 ? 2 : 0; if (skin !== e.skin) { e.skin = skin; for (const [m, o] of e.list) m.material = skin === 1 ? WHITE : skin === 2 ? ICE : o; }
  let sq = 1;
  if (e.freeze > 0) { e.freeze -= dt; g.position.set(e.x, 0, e.z); return; }
  e.haste -= dt; const h = e.haste > 0 ? 1.45 : 1, spd = e.K.spd * h, d = dist(e); e.cd -= dt * h; e.t += dt * h; e.walk += dt * h;
  if (e.K.boss) {
    if (!e.act) { if (d > 4) seek(e, dt, spd); else e.a = turn(e.a, Math.atan2(hero.x - e.x, hero.z - e.z), dt * 4); if (e.cd <= 0) { e.act = e.K.acts[(e.i = (e.i === undefined ? 0 : e.i + 1)) % e.K.acts.length]; e.t = 0; e.n = 0; } }
    else { if (ACT[e.act](e, dt)) { e.act = null; e.cd = e.hp < e.max / 2 ? 0.7 : 1.3; } sq = 1 + Math.sin(e.t * 9) * 0.05; }
  } else if (e.kind === 'blob' || e.kind === 'wisp') {
    if (!e.act) { seek(e, dt, spd * (0.5 + Math.abs(Math.sin(e.walk * 6)))); g.position.y = 0; if (d < 2.6 && e.cd <= 0) { e.act = 1; e.t = 0; e.n = 0; } }
    else if (e.t < 0.45) sq = 1 - e.t * 0.9; else if (e.t < 0.75) { sq = 1.15; world.move(e, Math.sin(e.a) * 10 * dt, Math.cos(e.a) * 10 * dt); if (!e.n && d < e.r + 0.65) { e.n = 1; hurtHero(e.dmg, e.x, e.z); } } else { e.act = null; e.cd = rnd(1, 1.8); }
  } else if (e.kind === 'beetle') {
    if (!e.act) { seek(e, dt, spd); if (d < 8.5 && e.cd <= 0 && world.los(e.x, e.z, hero.x, hero.z)) { e.act = 1; e.t = 0; e.n = 0; e.a = Math.atan2(hero.x - e.x, hero.z - e.z); tele({ x: e.x, z: e.z, a: e.a, r: 0.75 * e.sc, line: 9.5, t: 0.75 / h, owner: e }); } }
    else if (e.t < 0.75) sq = 0.88; else if (e.t < 1.35 && e.n < 2) { if (world.move(e, Math.sin(e.a) * 17 * dt, Math.cos(e.a) * 17 * dt)) e.n = 2; if (!e.n && d < e.r + 0.65) { e.n = 1; hurtHero(e.dmg, e.x, e.z); } } else if (e.t > 2) { e.act = null; e.cd = rnd(1.4, 2.4); }
  } else if (e.kind === 'candle') {
    if (!e.act) { seek(e, dt, spd, 6); if (d < 13 && e.cd <= 0 && world.los(e.x, e.z, hero.x, hero.z)) { e.act = 1; e.t = 0; e.n = 0; } }
    else { e.a = turn(e.a, Math.atan2(hero.x - e.x, hero.z - e.z), dt * 5); sq = 1 + Math.min(e.t, 0.5) * 0.3; p.flame.scale.setScalar(0.2 + Math.min(e.t, 0.5) * 0.5); if (e.t > 0.55 && !e.n) { e.n = 1; for (const o of e.elite ? [-0.25, 0, 0.25] : [0]) fire(e.x, e.z, e.a + o, 8.5, e.dmg, { foe: 1 }); Sound.play('shoot'); } if (e.t > 0.9) { e.act = null; e.cd = rnd(1.4, 2.4); p.flame.scale.set(0.13, 0.27, 0.13); } }
  } else if (e.kind === 'spore') {
    if (!e.act) { seek(e, dt, spd, 5); if (d < 15 && e.cd <= 0) { e.act = 1; e.t = 0; const n = e.elite ? 3 : 1; for (let i = 0; i < n; i++) { const x = hero.x + (i ? rnd(-3, 3) : 0), z = hero.z + (i ? rnd(-3, 3) : 0); tele({ x, z, r: 1.9, t: 1.15, owner: e, fn: () => blastHero(x, z, 1.9, e.dmg, 0x5fe0c0) }); } Sound.play('shoot'); burst(e.x, 1.7, e.z, 0x5fe0c0, 10, 6); } }
    else { sq = 1 + Math.sin(Math.min(1, e.t) * Math.PI) * 0.3; if (e.t > 1) { e.act = null; e.cd = rnd(1.8, 2.8); } }
  } else if (e.kind === 'crab') {
    if (!e.act) { seek(e, dt, spd); if (d < 2.9 && e.cd <= 0) { e.act = 1; e.t = 0; tele({ x: e.x, z: e.z, r: 3.2 * e.sc, t: 0.85 / h, owner: e, fn: (t) => blastHero(t.x, t.z, t.r, e.dmg) }); } }
    else { p.claws.forEach((c) => { c.rotation.x = -Math.min(1.8, e.t * 3) * (e.t < 0.85 ? 1 : 0); }); if (e.t > 1.5) { e.act = null; e.cd = rnd(0.8, 1.5); } }
  } else if (e.kind === 'urchin') {
    if (!e.act) { seek(e, dt, spd); p.body.rotation.x = 0; if (d < 7.5 && e.cd <= 0) { e.act = 1; e.t = 0; e.n = 0; tele({ x: e.x, z: e.z, r: 1.3 * e.sc, t: 0.75 / h, owner: e }); } }
    else { sq = e.t < 0.75 ? 1 - e.t * 0.35 : 1.15; if (e.t > 0.75 && !e.n) { e.n = 1; const k = e.elite ? 14 : 8; for (let i = 0; i < k; i++) fire(e.x, e.z, e.a + i / k * TAU, 7.5, e.dmg * 0.8, { foe: 1, arrow: 1, color: 0xe0e88a, life: 1.6 }); Sound.play('shoot'); } if (e.t > 1.2) { e.act = null; e.cd = rnd(1.8, 2.8); } }
  } else if (e.kind === 'mantis') { // 사라졌다가 등 뒤에서 벱니다
    if (!e.act) { seek(e, dt, spd, 5); if (d < 11 && e.cd <= 0) { e.act = 1; e.t = 0; e.n = 0; } }
    else if (e.t < 0.35) sq = 1 - e.t * 2; else { if (!e.n) { e.n = 1; burst(e.x, 1, e.z, 0xf4ead8, 12, 5); for (const o of [0, 1, -1, 2]) { const a = hero.a + Math.PI + o * 1.1, x = hero.x + Math.sin(a) * 2.2, z = hero.z + Math.cos(a) * 2.2; if (!world.blocked(x, z, 0.6) && world.los(x, z, hero.x, hero.z)) { e.x = x; e.z = z; break; } } e.a = Math.atan2(hero.x - e.x, hero.z - e.z); burst(e.x, 1, e.z, 0xf4ead8, 10, 4); const x = e.x + Math.sin(e.a) * 1.3, z = e.z + Math.cos(e.a) * 1.3, r = 1.9 * e.sc; tele({ x, z, r, t: 0.6 / h, owner: e, fn: () => { ringFx(x, z, r, 0xd05a6a); Sound.play('swing'); if (Math.hypot(hero.x - x, hero.z - z) < r + 0.25) hurtHero(e.dmg, e.x, e.z); } }); }
      p.claws.forEach((c) => { c.rotation.x = e.t < 0.95 ? -1.5 : 0.5; }); if (e.t > 1.6) { e.act = null; e.cd = rnd(1.6, 2.6); } }
  } else if (e.kind === 'moth') {
    seek(e, dt, spd, 8); if (e.cd <= 0) { e.cd = 4; ringFx(e.x, e.z, 7, 0xffc46a); Sound.play('bell'); for (const o of foes) if (o !== e && o.hp > 0 && Math.hypot(o.x - e.x, o.z - e.z) < 7) { o.haste = 3; o.hp = Math.min(o.max, o.hp + o.max * 0.12); burst(o.x, 1.4, o.z, 0xffc46a, 4, 3); } }
  }
  const bob = p.fly ? Math.sin(e.walk * 3) * 0.18 + 0.1 : e.moving ? Math.abs(Math.sin(e.walk * 9)) * (e.kind === 'blob' ? 0.45 : 0.1) : 0;
  g.position.set(e.x, bob, e.z); g.rotation.y = e.a; g.scale.set(e.sc * (2 - sq), e.sc * sq, e.sc * (2 - sq)); p.body.rotation.z = e.moving && !p.fly ? Math.sin(e.walk * 9) * 0.07 : 0;
  if (p.wings) p.wings.forEach((w, i) => { w.rotation.y = Math.sin(e.walk * 22) * 0.7 * (i ? 1 : -1); }); if (p.legs) p.legs.forEach((l, i) => { l.rotation.x = e.moving ? Math.sin(e.walk * 14 + i * 2) * 0.4 : 0; });
  liveFoe(e, e.walk);
  if (p.swing) p.swing.rotation.z = Math.sin(e.walk * (e.act === 'toll' ? 7 : 2.5)) * (e.act === 'toll' ? 0.45 : 0.12); if (e.K.boss && p.claws) p.claws.forEach((c, i) => { c.rotation.x = e.act ? -1.6 * Math.abs(Math.sin(e.t * 3)) : Math.sin(e.walk * 4 + i * 3) * 0.3; });
}

// ───────── 주인공
function heal(v, quiet) { if (v <= 0 || hero.hp <= 0) return; const b = hero.hp; hero.hp = Math.min(S.max, hero.hp + v); if (!quiet && hero.hp - b > 1) text(hero.x, hero.z, '+' + Math.round(hero.hp - b), '#9dffb0'); }
function hurtHero(dmg, x, z) {
  if (hero.inv > 0 || hero.hp <= 0 || state !== 'play') return; dmg *= (1 - S.def) * rnd(0.9, 1.1); hero.hp -= dmg; hero.inv = 0.45; hero.fl = 0.12; Sound.play('hurt'); quake(0.3); UI.hurt(); text(hero.x, hero.z, '-' + Math.round(dmg), '#ff7a8a', true); burst(hero.x, 1, hero.z, 0xff5a6a, 8, 5);
  const d = Math.hypot(hero.x - x, hero.z - z) || 1; hero.vx += (hero.x - x) / d * 7; hero.vz += (hero.z - z) / d * 7;
  if (hero.hp <= 0) { if (run.revive > 0) { run.revive--; hero.hp = S.max * 0.6; hero.inv = 2; slow = 0.5; UI.banner('불씨가 되살아났습니다', '남은 불씨 ' + run.revive + '개'); nova(6, 0, 14); Sound.play('level'); } else { hero.hp = 0; state = 'dead'; Sound.setTense(0); persist(); setTimeout(() => UI.result(false), 900); } }
}
function nova(r, dmg, kb, color = LIGHT) { ringFx(hero.x, hero.z, r, color); burst(hero.x, 0.8, hero.z, color, 26, 11); for (const e of [...foes]) if (Math.hypot(e.x - hero.x, e.z - hero.z) < r + e.r) hurtFoe(e, dmg || 1, { kb, x: hero.x, z: hero.z, ult: 1, proc: 1 }); }
function nearest(range, cone1) { let b = null, bd = range; for (const e of foes) { if (e.hp <= 0 || e.born > 0) continue; let d = dist(e) - e.r; if (cone1 !== undefined) { const q = Math.abs(turn(cone1, Math.atan2(e.x - hero.x, e.z - hero.z), 9) - cone1); d += q * 1.2; } if (d < bd && world.los(hero.x, hero.z, e.x, e.z)) { bd = d; b = e; } } return b; }
const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.8), v3 = new THREE.Vector3();
function aim(range) {
  if (input.aim === 'mouse') { ray.setFromCamera({ x: input.mx / vw * 2 - 1, y: 1 - input.my / vh * 2 }, camera); if (ray.ray.intersectPlane(ground, v3)) return Math.atan2(v3.x - hero.x, v3.z - hero.z); }
  const e = nearest(range, hero.a); return e ? Math.atan2(e.x - hero.x, e.z - hero.z) : hero.a;
}
function swing() {
  const W = WEAPONS[save.eq.weapon.type]; hero.combo = hero.comboT > 0 ? (hero.combo + 1) % 3 : 0; const fin = hero.combo === 2; hero.a = aim(W.reach + 3); const dur = W.dur * (fin ? 1.25 : 1) / (1 + S.as); hero.act = { t: 0, dur, W, fin, hit: false, type: save.eq.weapon.type, n: hero.combo, from: hero.pose.slice(), color: fin ? LIGHT : [0xffffff, 0x8fe4ff, 0xffa8dc, 0xffd95a][save.eq.weapon.rar] }; hero.comboT = dur + 0.45;
}
function strike(A) {
  const { W, fin } = A, ar = W.arcs ? W.arcs[A.n] : W.arc, arc = fin ? Math.min(TAU, ar * 1.35) : ar, reach = W.reach * (fin ? 1.15 : 1); Sound.play('swing'); let n = 0;
  flash(flat(sector(reach * 0.55, reach, arc), A.color, 0.2), hero.x, hero.z, hero.a, 0.14, 1.05, 0.25);
  for (const e of [...foes]) { const d = dist(e); if (d - e.r > reach) continue; const q = Math.abs(turn(hero.a, Math.atan2(e.x - hero.x, e.z - hero.z), 9) - hero.a); if (q < arc / 2 + Math.atan2(e.r, Math.max(d, 0.3)) || d < e.r + 0.5) { hurtFoe(e, atkOf('weapon') * (fin ? 1.6 : 1), { kb: W.kb * (fin ? 1.7 : 1), x: hero.x, z: hero.z }); n++; } }
  if (fin && (A.type === 'sword' || A.type === 'hammer')) { const x = hero.x + Math.sin(hero.a) * reach * 0.6, z = hero.z + Math.cos(hero.a) * reach * 0.6; burst(x, 0.15, z, 0xd9c8d0, 9, 4); }
  if (n) { hitStop = fin ? 0.085 : 0.045; if (fin || W === WEAPONS.hammer) quake(0.14); } hero.vx += Math.sin(hero.a) * 3; hero.vz += Math.cos(hero.a) * 3;
}
function shoot() {
  if (hero.ammo < 1 || hero.act || hero.roll > 0 || hero.shotCd > 0) { if (hero.ammo < 1 && !(hero.dryT > 0)) { hero.dryT = 1; text(hero.x, hero.z, '화살 채우는 중', '#d9d2dc'); } return; }
  const B = BOWS[save.eq.bow.type]; hero.a = aim(17); hero.ammo--; hero.shotCd = 0.34 / (1 + S.as); hero.bowT = 0.2; hero.bowV = 0.45; Sound.play('shoot'); for (let i = 0; i < B.n; i++) fire(hero.x, hero.z, hero.a + (i - (B.n - 1) / 2) * 0.2, 22, atkOf('bow'), { arrow: !B.boom, pierce: B.pierce, boom: B.boom, color: B.boom ? 0xff7a3c : 0xd8ff7a, life: 1 });
}
function roll() { if (state !== 'play' || hero.cd.roll > 0 || hero.roll > 0) return; const m = Math.hypot(input.x, input.z); hero.ra = m > 0.2 ? Math.atan2(input.x, input.z) : hero.a; hero.a = hero.ra; hero.roll = 0.34; hero.inv = Math.max(hero.inv, 0.38); hero.cd.roll = 0.95 * (1 - S.cdr * 0.5); hero.act = null; Sound.play('roll'); burst(hero.x, 0.2, hero.z, 0xd9d2dc, 6, 3); }
function potion() { if (state !== 'play' || hero.cd.potion > 0 || hero.hp >= S.max) return; hero.cd.potion = 18 * (1 - S.cdr); heal(S.max * 0.45); Sound.play('heal'); ringFx(hero.x, hero.z, 2, 0xff8fb0); burst(hero.x, 1, hero.z, 0xff8fb0, 16, 4); }
function ult() { if (state !== 'play' || hero.ult < 100) return; hero.ult = 0; hero.rage = 7; hero.inv = Math.max(hero.inv, 0.8); slow = 0.25; quake(0.5); Sound.play('boom'); Sound.play('level'); nova(9, relicPow(save.eq.weapon) * 4.5, 16); shots.forEach((s) => { if (s.foe) s.l = 0; }); UI.banner('등불 해방', '7초 동안 피해 40% 증가'); }
function zap(x, z, n, dmg, skip) {
  const seen = new Set([skip]); Sound.play('zap'); for (let i = 0; i < n; i++) { let b = null, bd = 7; for (const e of foes) { const d = Math.hypot(e.x - x, e.z - z); if (e.hp > 0 && e.born <= 0 && !seen.has(e) && d < bd) { bd = d; b = e; } } if (!b) break; seen.add(b);
    const m = flat(geo('Box', 0.12, 0.12, 1), 0xbdf0ff, 1); m.scale.z = bd; flash(m, (x + b.x) / 2, (z + b.z) / 2, Math.atan2(b.x - x, b.z - z), 0.16, 0, 1); x = b.x; z = b.z; hurtFoe(b, dmg, { proc: 1 }); }
}
function relic(slot) {
  const it = save.eq[slot]; if (state !== 'play' || !it || hero.cd[slot] > 0) return; const P = relicPow(it), R = RELICS[it.type];
  if (it.type === 'thread' && !nearest(9)) return UI.toast('가까이에 적이 없습니다'); hero.cd[slot] = R.cd * (1 - S.cdr);
  if (it.type === 'frost') { nova(6.5, P * 1.2, 0, 0xa8ecff); for (const e of foes) if (dist(e) < 6.5 + e.r) e.freeze = e.K.boss ? 0.8 : 2.6; Sound.play('bell'); }
  if (it.type === 'thread') zap(hero.x, hero.z, 6, P * 2, null);
  if (it.type === 'moss') { const mesh = flat(sector(0, 3.2, TAU), 0x5fe0a0, 0.35); mesh.position.set(hero.x, 0.14, hero.z); scene.add(mesh); zones.push({ x: hero.x, z: hero.z, r: 3.2, l: 5, mesh, t: 0 }); Sound.play('heal'); }
  if (it.type === 'fly') { for (let i = 0; i < 8; i++) fire(hero.x, hero.z, i / 8 * TAU, 9, P * 0.9, { home: 1, color: LIGHT, size: 0.16, life: 3.5 }); Sound.play('heal'); }
  if (it.type === 'comet') { const l = foes.filter((e) => e.hp > 0 && dist(e) < 13).sort((a, b) => dist(a) - dist(b)); for (let i = 0; i < 3; i++) { const e = l[i % (l.length || 1)], x = e ? e.x + rnd(-0.5, 0.5) : hero.x + Math.sin(hero.a) * 5 + rnd(-2, 2), z = e ? e.z + rnd(-0.5, 0.5) : hero.z + Math.cos(hero.a) * 5 + rnd(-2, 2); tele({ x, z, r: 2.6, t: 0.35 + i * 0.15, color: 0xffd24a, fn: () => boomFoes(x, z, 2.6, P * 2) }); } }
}
function boomFoes(x, z, r, dmg) { ringFx(x, z, r, 0xffa53a); burst(x, 0.5, z, 0xffa53a, 16, 8); Sound.play('boom'); quake(0.15); for (const e of [...foes]) if (Math.hypot(e.x - x, e.z - z) < r + e.r) hurtFoe(e, dmg, { kb: 6, x, z, proc: 1 }); }

// ───────── 전리품
function loot(x, z, kind, item) {
  const g = new THREE.Group(), a = rnd(TAU), d = rnd(0.6, 2.2); if (kind === 'coin') add(g, cyl(0.2, 0.2, 0.07, 8), 0xffd24a, [0, 0, 0], null, [Math.PI / 2, 0, 0], 0.5);
  if (kind === 'heart') { add(g, ball(), 0xff5a7a, [0, 0, 0], [0.18, 0.26, 0.18], null, 0.9); add(g, cone(0.08, 0.2, 5), 0x5fe0a0, [0, 0.3, 0]); }
  if (kind === 'item') { const c = parseInt(RARITY[item.rar].color.slice(1), 16), R = item.rar, m = showcase(item); m.position.y = 0.75; m.rotation.z = item.slot === 'weapon' ? -0.5 : 0; m.scale.multiplyScalar(item.slot === 'weapon' || item.slot === 'bow' ? 2 : 1.6); g.add(m); // 0번 자식이 아이템 모양
    const b = flat(geo('Cylinder', 0.05 + R * 0.03, 0.12 + R * 0.05, 3 + R * 1.6, 8, 1, true), c, 0.1 + R * 0.05); b.position.y = 1.3 + R * 0.8; const o = flat(sector(0.8, 0.95, TAU), c, 0.85); o.position.y = -0.36; g.add(b, o); if (R > 1) burst(x, 1, z, c, 20, 6); }
  g.position.set(x, 0.5, z); scene.add(g); const q = { kind, item, g, x, z, r: 0.3, vx: Math.sin(a) * d * 3, vz: Math.cos(a) * d * 3, vy: 6, y: 0.5, t: 0 }; drops.push(q);
}
function gainXp(n) { save.xp += n; while (save.xp >= xpNeed(save.lv)) { save.xp -= xpNeed(save.lv); save.lv++; save.pending++; recalc(); heal(S.max * 0.35); Sound.play('level'); ringFx(hero.x, hero.z, 4, LIGHT); burst(hero.x, 1, hero.z, LIGHT, 30, 7); UI.toast('레벨 ' + save.lv + ' 달성'); } }
function stepDrops(dt) {
  for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.t += dt; d.vy -= 20 * dt; d.y = Math.max(0.45, d.y + d.vy * dt); if (d.t < 0.5) world.move(d, d.vx * dt, d.vz * dt); const q = Math.hypot(hero.x - d.x, hero.z - d.z);
    if (d.t > (d.kind === 'item' ? 0.9 : 0.5) && q < (d.kind === 'coin' ? 7 : d.kind === 'item' ? 1.6 : 2.2) && !(d.kind === 'heart' && hero.hp >= S.max)) { const k = Math.min(1, dt * 14 / q); d.x += (hero.x - d.x) * k; d.z += (hero.z - d.z) * k; if (q < 0.8) { take(d); scene.remove(d.g); drops.splice(i, 1); continue; } }
    d.g.position.set(d.x, d.y + Math.sin(time * 4 + i) * 0.08, d.z); if (d.kind === 'item') d.g.children[0].rotation.y += dt * 1.6; else d.g.rotation.y += dt * 2.5; }
}
function take(d) {
  if (d.kind === 'coin') { const v = Math.round(rint(3, 6) * grow(stage, 1.17) * (1 + S.gold)); save.coins += v; run.coins += v; Sound.play('coin'); }
  if (d.kind === 'heart') { heal(S.max * 0.15); Sound.play('heal'); }
  if (d.kind === 'item') { const it = d.item, s = it.slot === 'relic' ? 'relic1' : it.slot, better = score(it) > score(save.eq[s]); Sound.play('item');
    if (it.slot === 'relic' && !save.eq.relic2) { save.eq.relic2 = it; recalc(); UI.skills(); UI.toast(itemInfo(it).name + ' 장착', RARITY[it.rar].color, it); }
    else if (save.bag.length >= BAG) { const v = sellPrice(it); save.coins += v; UI.toast('가방이 가득 차 ' + v + '코인으로 바꿨습니다'); } else { save.bag.push(it); UI.toast(RARITY[it.rar].name + ' ' + itemInfo(it).name + (better ? ' · 더 강함' : ''), RARITY[it.rar].color, it); }
    run.items.push(it); persist(); UI.badge(); }
}

// ───────── 한 프레임
function stepHero(dt) {
  const h = hero, p = h.p; for (const k in h.cd) h.cd[k] = Math.max(0, h.cd[k] - dt); h.inv -= dt; h.fl = (h.fl || 0) - dt; h.rage -= dt; h.comboT = (h.comboT || 0) - dt; h.shotCd = (h.shotCd || 0) - dt; h.bowT = (h.bowT || 0) - dt; h.bowV = (h.bowV || 0) - dt; { const b = h.bowV > 0 && !h.act; p.bow.visible = b; p.weapon.visible = !b; if (p.weaponL) p.weaponL.visible = !b; } h.dryT = (h.dryT || 0) - dt;
  if (h.ammo < 8) { h.ammoT += dt; if (h.ammoT > 1.1) { h.ammoT = 0; h.ammo++; } }
  let m = Math.hypot(input.x, input.z), mx = input.x, mz = input.z; if (m > 1) { mx /= m; mz /= m; m = 1; } if (state !== 'play') m = 0;
  if (h.roll > 0) { h.roll -= dt; world.move(h, Math.sin(h.ra) * 17 * dt, Math.cos(h.ra) * 17 * dt); }
  else if (m > 0.12) { const s = 6.6 * (1 + S.ms) * (h.act ? 0.45 : h.bowT > 0 ? 0.6 : 1); world.move(h, mx * s * dt, mz * s * dt); if (!h.act && !(h.bowT > 0)) h.a = turn(h.a, Math.atan2(mx, mz), dt * 14); h.walk += dt * 11 * m; }
  if (Math.abs(h.vx) + Math.abs(h.vz) > 0.1) { world.move(h, h.vx * dt, h.vz * dt); const k = Math.exp(-9 * dt); h.vx *= k; h.vz *= k; }
  if (state === 'play' && h.roll <= 0) { if (input.atk && !h.act) swing(); else if (input.shoot) shoot(); }
  h.g.position.set(h.x, 0, h.z); h.g.rotation.set(0, h.a, 0);
  if (h.act) {
    const A = h.act, u0 = A.t / A.dur; A.t += dt; const u = Math.min(1, A.t / A.dur);
    // 화면이 느려도 궤적이 끊기지 않게 한 프레임을 나눠 칼끝 위치를 남깁니다
    if (u > WIND && u0 < END + 0.06) for (let i = 1; i <= 6; i++) { const q = u0 + (u - u0) * i / 6; if (q < WIND || q > END + 0.06) continue; applyPose(p, swingPose(A, q), A.type, true); p.body.position.y = swingPose(A, q)[5]; trailPoint(h, A.type, A.color, dt * (1 - i / 6)); }
    h.pose = swingPose(A, u); if (!A.hit && u > CUT) { A.hit = true; strike(A); } if (A.t >= A.dur) h.act = null;
  } else h.pose = mixPose(h.pose, REST, 1 - Math.exp(-dt * 13));
  const run1 = m > 0.12 && h.roll <= 0, sw = run1 ? Math.sin(h.walk) : 0; const type = save.eq.weapon.type, fight = !!h.act; p.legL.rotation.x = sw * 0.9; p.legR.rotation.x = -sw * 0.9; p.armL.rotation.set(h.bowV > 0 ? -1.2 : sw * 0.5, 0, 0); applyPose(p, h.pose, type, fight);
  if (!fight) p.armR.rotation.x -= sw * 0.35; p.body.position.y = h.pose[5] + (run1 && !fight ? Math.abs(Math.cos(h.walk)) * 0.1 : Math.sin(time * 2.2) * 0.02); p.scarf.rotation.x = Math.sin(time * 6) * 0.15 + (run1 ? 0.55 : 0); p.lamp.rotation.z = Math.sin(time * 3) * 0.12 + sw * 0.15;
  if (h.roll > 0) { h.g.rotation.order = 'YXZ'; h.g.rotation.x = (1 - h.roll / 0.34) * TAU; h.g.position.y = 0.75 - Math.cos(h.g.rotation.x) * 0.75; }
  if (state === 'dead') { h.g.rotation.order = 'YXZ'; h.g.rotation.x = -1.4; h.g.position.y = 0.3; }
  const sk = h.fl > 0; if (sk !== h.sk) { h.sk = sk; for (const [q, o] of h.list) q.material = sk ? WHITE : o; } h.g.visible = !(h.inv > 0 && h.roll <= 0 && h.fl <= 0 && time * 14 % 2 < 0.7);
}
function stepRooms() {
  const i = world.tile(hero.x, hero.z), r = world.rooms[world.roomOf[i]]; if (!r) return; r.seen = true;
  if (r.state === 0 && (r.role === 'fight' || r.role === 'boss')) { const deep = r.gates.every((g) => { const [x, z] = world.pos(g); return Math.max(Math.abs(x - hero.x), Math.abs(z - hero.z)) > 2.9; }); if (deep) startRoom(r); }
  if (r.state === 1 && r.role !== 'boss' && !foes.length) { if (r.wave < waveCount(r)) wave(r); else clearRoom(r); }
  for (const c of chests) if (!c.open && Math.hypot(c.x - hero.x, c.z - hero.z) < 1.9) { c.open = 0.01; Sound.play('item'); burst(c.x, 1, c.z, 0xffd24a, 20, 6); for (let k = 0; k < (c.big ? 10 : 5); k++) loot(c.x, c.z, 'coin'); const n = c.big ? 3 : 1; for (let k = 0; k < n; k++) loot(c.x, c.z, 'item', randomItem(stage + (c.big ? 0.3 : 0), c.big ? 1.2 : 0.4)); if (c.room && c.room.state === 0) { c.room.state = 2; if (Math.random() < 0.6) { c.room.state = 1; c.room.wave = 0; world.gates(c.room, true); wave(c.room); Sound.setTense(1); UI.toast('상자 속에 매복이 있었습니다'); } } }
  if (portal && Math.hypot(portal.x - hero.x, portal.z - hero.z) < 1.5) { state = 'done'; Sound.play('level'); for (const d of drops) take(d); persist(); UI.result(true); }
}
function step(dt) {
  time += dt; flowT -= dt; if (flowT <= 0) { flowT = 0.25; if (foes.length) world.computeFlow(hero.x, hero.z); } if (run && state === 'play') run.t += dt;
  stepHero(dt); stepTrail(dt); if (state === 'play' || state === 'dead') { for (const e of [...foes]) if (e.hp > 0) stepFoe(e, state === 'dead' ? dt * 0.15 : dt); foes = foes.filter((e) => e.hp > 0); stepTeles(dt); } if (state === 'play') stepRooms();
  for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.l -= dt; if (s.home) { let b = null, bd = 14; for (const e of foes) if (e.hp > 0 && e.born <= 0) { const d = Math.hypot(e.x - s.x, e.z - s.z); if (d < bd) { bd = d; b = e; } } if (b && s.l < 3.2) { s.a = turn(s.a, Math.atan2(b.x - s.x, b.z - s.z), dt * 9); s.spd = 13; } }
    s.x += Math.sin(s.a) * s.spd * dt; s.z += Math.cos(s.a) * s.spd * dt; let dead = s.l <= 0 || (!s.home && world.solid(s.x, s.z));
    if (!dead && s.foe) { if (Math.hypot(hero.x - s.x, hero.z - s.z) < s.r + hero.r) { if (hero.inv <= 0) { hurtHero(s.dmg, s.x, s.z); dead = true; } } }
    else if (!dead) for (const e of [...foes]) if (e.hp > 0 && e.born <= 0 && !s.hit.has(e) && Math.hypot(e.x - s.x, e.z - s.z) < e.r + s.r) { s.hit.add(e); if (!s.boom) hurtFoe(e, s.dmg, { kb: 3, x: hero.x, z: hero.z, proc: s.home }); if (s.pierce-- <= 0) { dead = true; break; } }
    if (dead) { if (s.boom) boomFoes(s.x, s.z, s.boom, s.dmg); else burst(s.x, 0.9, s.z, s.color || 0xffa53a, 4, 3, 0.7); scene.remove(s.g); shots.splice(i, 1); } else { s.g.position.set(s.x, 0.95, s.z); s.g.rotation.y = s.a; } }
  for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.r += dt * 8.5; w.mesh.scale.setScalar(w.r); w.mesh.material.opacity = 0.9 * (1 - w.r / w.max * 0.6); if (Math.abs(Math.hypot(hero.x - w.x, hero.z - w.z) - w.r * 0.95) < 0.5) hurtHero(w.dmg, w.x, w.z); if (w.r > w.max) { drop(w); waves.splice(i, 1); } }
  for (let i = zones.length - 1; i >= 0; i--) { const q = zones[i]; q.l -= dt; q.t -= dt; if (q.t <= 0) { q.t = 0.5; if (Math.hypot(hero.x - q.x, hero.z - q.z) < q.r) heal(S.max * 0.045); burst(q.x + rnd(-2, 2), 0.2, q.z + rnd(-2, 2), 0x5fe0a0, 3, 2, 0.7); } if (q.l <= 0) { drop(q); zones.splice(i, 1); } }
  stepDrops(dt);
  for (let i = flashes.length - 1; i >= 0; i--) { const f = flashes[i]; f.l -= dt; const u = 1 - f.l / f.m; f.mesh.material.opacity = f.o * (1 - u); if (f.g > 1.5) f.mesh.scale.setScalar(f.g * (0.3 + 0.7 * Math.sqrt(Math.min(1, u)))); if (f.l <= 0) { drop(f); flashes.splice(i, 1); } }
  for (let i = 0; i < PN; i++) { const p = pd[i]; if (p.l > 0) { p.l -= dt; p.vy -= 14 * dt; p.x += p.vx * dt; p.y = Math.max(0.05, p.y + p.vy * dt); p.z += p.vz * dt; dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.l * 9, p.l * 7, 0); dummy.scale.setScalar(Math.max(0, p.l / p.m) * p.s); } else dummy.scale.setScalar(0); dummy.updateMatrix(); puffs.setMatrixAt(i, dummy.matrix); } puffs.instanceMatrix.needsUpdate = true;
  for (const t of texts) { t.l -= dt; t.y += dt * 1.8; } while (texts[0] && texts[0].l <= 0) texts.shift();
  for (const c of chests) if (c.open) { c.open = Math.min(1, c.open + dt * 4); c.lid.rotation.x = -c.open * 1.9; }
  for (const r of world.rooms) if (r.moving) { let go = 0; for (const g of r.gateMesh) { const y = g.userData.y || 0; g.position.y += clamp(y - g.position.y, -dt * 9, dt * 12); if (Math.abs(y - g.position.y) > 0.01) go = 1; else if (y < 0) g.visible = false; } r.moving = go; }
  for (const l of world.lamps) if (l.lit) { l.f.rotation.y += dt * 2; l.f.scale.y = 0.45 + Math.sin(time * 9 + l.x) * 0.05; } if (portal) { portal.g.children[1].rotation.z += dt; portal.g.children[0].rotation.z += dt * 0.3; } if (camp.m) camp.m.position.y = Math.abs(Math.sin(time * 2)) * 0.06;
}
const camPos = new THREE.Vector3();
function look(dt) {
  const tall = clamp(1.15 / (vw / vh), 1, 1.65);
  if (state === 'title' || state === 'camp') { const r = world.rooms[0], w = vw / vh > 1.1, a = Math.sin(time * 0.12) * 0.08; const d = w ? 13.5 : 19; camera.position.set(r.x + (w ? -3.2 : 0) + Math.sin(a) * d, w ? 5.4 : 9, r.z + 5 + d * Math.cos(a)); camera.lookAt(r.x + (w ? -3.2 : 0.8), w ? 2.6 : -2.6, r.z + (w ? -1 : 1)); sun.position.set(r.x + 9, 22, r.z + 10); sun.target.position.set(r.x, 0, r.z); hero.a = 0.25; }
  else { const k = 1 - Math.exp(-dt * 7), lead = boss ? 0 : 1.2; camPos.x += (hero.x + Math.sin(hero.a) * lead - camPos.x) * k; camPos.z += (hero.z + Math.cos(hero.a) * lead - camPos.z) * k; const z = tall * (boss ? 1.12 : 1); shake = Math.max(0, shake - dt * 1.4); const s = shake * shake * 2; camera.position.set(camPos.x + rnd(-s, s), 16.5 * z, camPos.z + 11.5 * z + rnd(-s, s)); camera.lookAt(camPos.x, 0.5, camPos.z); sun.position.set(camPos.x + 10, 26, camPos.z + 9); sun.target.position.set(camPos.x, 0, camPos.z); }
  scene.fog.near = state === 'play' || state === 'dead' || state === 'done' ? 22 * tall : 18; scene.fog.far = scene.fog.near + 22;
  heroLight.position.set(hero.x - 0.6, 2.6, hero.z + 0.4); heroLight.intensity = (hero.rage > 0 ? 1.7 : 0.85) + Math.sin(time * 11) * 0.06; const lit = world.lamps.filter((l) => l.lit).sort((a, b) => dist(a) - dist(b)); lampLights.forEach((L, i) => { const l = lit[i]; L.intensity = l ? 1.2 : 0; if (l) L.position.set(l.x, 2.6, l.z + 0.6); });
}
function project(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * vw, (1 - v3.y) / 2 * vh]; }
function paint() {
  pen.clearRect(0, 0, vw, vh); if (state === 'title' || state === 'camp') return; pen.textAlign = 'center'; pen.lineJoin = 'round';
  for (const e of foes) if (e.hp > 0 && e.born <= 0 && !e.K.boss && e.hp < e.max) { const [x, y] = project(e.x, e.r * 2.2 + 1.1, e.z), w = e.elite ? 60 : 38; pen.fillStyle = '#1b0a20cc'; pen.fillRect(x - w / 2 - 2, y - 2, w + 4, 9); pen.fillStyle = e.elite ? '#ffd24a' : '#ff6a7a'; pen.fillRect(x - w / 2, y, w * Math.max(0, e.hp / e.max), 5); }
  for (const d of drops) if (d.kind === 'item' && d.t > 0.35) { const [x, y] = project(d.x, d.y + 2.3, d.z), s = itemInfo(d.item).name; pen.font = '800 15px "Gothic A1", sans-serif'; const w = pen.measureText(s).width + 16; pen.fillStyle = '#1b0a20d8'; pen.fillRect(x - w / 2, y - 16, w, 23); pen.fillStyle = RARITY[d.item.rar].color; pen.fillText(s, x, y + 1); }
  for (const t of texts) { const [x, y] = project(t.x, t.y, t.z); pen.globalAlpha = Math.min(1, t.l * 3); pen.font = `800 ${t.big ? 26 : 18}px "Gothic A1", sans-serif`; pen.lineWidth = 4; pen.strokeStyle = '#1b0a20'; pen.strokeText(t.s, x, y); pen.fillStyle = t.color; pen.fillText(t.s, x, y); } pen.globalAlpha = 1;
  if (state === 'play' && !foes.length) { const r = world.rooms.find((q) => q.state === 0 && q.role !== 'side'); let gx, gz; if (portal) { gx = portal.x; gz = portal.z; } else if (r) { gx = r.x; gz = r.z; } if (gx !== undefined) { const d = Math.hypot(gx - hero.x, gz - hero.z); if (d > 9) { const [hx, hy] = project(hero.x, 0.2, hero.z), [tx, ty] = project(hero.x + (gx - hero.x) / d * 3, 0.2, hero.z + (gz - hero.z) / d * 3), a = Math.atan2(ty - hy, tx - hx); pen.save(); pen.translate(tx, ty); pen.rotate(a); pen.fillStyle = '#d8ff7a'; pen.globalAlpha = 0.65 + Math.sin(time * 5) * 0.25; pen.beginPath(); pen.moveTo(16, 0); pen.lineTo(-8, -11); pen.lineTo(-3, 0); pen.lineTo(-8, 11); pen.fill(); pen.restore(); } } }
}
let lastT = 0, fpsT = 0, fpsN = 0;
function frame(t) {
  requestAnimationFrame(frame); let raw = (t - lastT) / 1000; lastT = t; if (raw > 0.5) raw = 0.016; const real = Math.min(raw, 0.05);
  if (!document.hidden && state === 'play') { fpsT += raw; fpsN++; if (fpsT > 3) { const f = fpsN / fpsT; fpsT = fpsN = 0; if (f < 42 && quality > 0.5) { quality -= 0.2; resize(); if (quality < 0.7) sun.castShadow = false; } } }
  if (!paused) { UI.poll(); let dt = real; if (hitStop > 0) { hitStop -= real; dt *= 0.08; } if (slow > 0) { slow -= real; dt *= 0.35; } step(dt); look(real); } renderer.render(scene, camera); paint(); UI.hud();
}
