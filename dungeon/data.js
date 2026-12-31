'use strict';
// 등불지기 — 수치와 표. 밸런스는 대부분 여기서 조절합니다.
const TILE = 2;
const TAU = Math.PI * 2;
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const grow = (n, k = 1.25) => Math.pow(k, n - 1);

const THEMES = [
  { name: '갓등 저장고', desc: '빛나는 버섯이 자라는 옛 술 저장고', bg: 0x2b1030, base: 0x3a1a40, floor: [0x7a4a72, 0x86557a, 0x6d4168], wall: [0x4d2a55, 0x5a3163, 0x442350],
    prop: 0x5fe0c0, prop2: 0xff8fb0, sky: 0xe6b8ff, ground: 0x4a2050, sun: 0xffe2d0, scale: [0, 3, 5, 7, 10], root: 196, boss: 'morel' },
  { name: '잠긴 수로', desc: '산호가 뒤덮은 물길과 무너진 갑문', bg: 0x06303a, base: 0x0b4450, floor: [0x3f8c8c, 0x4a9a96, 0x37807f], wall: [0x1c5a66, 0x246874, 0x174e5a],
    prop: 0xff7a5c, prop2: 0xffd0a0, sky: 0xa8f0ff, ground: 0x0a4048, sun: 0xe8fff4, scale: [0, 2, 5, 7, 9], root: 174.6, boss: 'gate' },
  { name: '종의 주조소', desc: '아직도 쇳물이 식지 않은 거대한 종터', bg: 0x3a0f12, base: 0x9a2c14, tele: 0x7df0ff, floor: [0x74443c, 0x804c43, 0x683b35], wall: [0x5e2526, 0x6c2d2c, 0x521f22],
    prop: 0xffb347, prop2: 0xffe08a, sky: 0xffc8a0, ground: 0x6a1c14, sun: 0xffe0b8, scale: [0, 1, 5, 7, 8], root: 164.8, boss: 'bell' },
];

const FOES = {
  blob: { name: '먹방울', hp: 26, dmg: 9, spd: 4.2, r: 0.55, xp: 4, w: 1 },
  beetle: { name: '톱니풍뎅이', hp: 40, dmg: 15, spd: 3.6, r: 0.7, xp: 6, w: 1.5 },
  candle: { name: '촛농 수사', hp: 26, dmg: 10, spd: 3, r: 0.5, xp: 6, w: 1.5 },
  spore: { name: '포자 대포', hp: 38, dmg: 16, spd: 1.5, r: 0.7, xp: 7, w: 2 },
  crab: { name: '항아리 게', hp: 92, dmg: 20, spd: 2.5, r: 0.95, xp: 11, w: 3 },
  moth: { name: '북치기 나방', hp: 34, dmg: 0, spd: 3.6, r: 0.5, xp: 9, w: 2 },
  wisp: { name: '꼬마 불똥', hp: 10, dmg: 6, spd: 5.8, r: 0.35, xp: 2, w: 0.55 },
  urchin: { name: '밤송이 굴렁이', hp: 44, dmg: 12, spd: 2.8, r: 0.65, xp: 7, w: 1.8 },
  mantis: { name: '종이 사마귀', hp: 36, dmg: 17, spd: 4.6, r: 0.5, xp: 9, w: 2 },
  morel: { name: '곰보 여왕 모렐라', hp: 620, dmg: 15, spd: 2, r: 1.6, xp: 60, boss: 1, acts: ['ring', 'rain', 'summon', 'slam'] },
  gate: { name: '갑문지기 도르마', hp: 760, dmg: 17, spd: 3, r: 1.7, xp: 70, boss: 1, acts: ['charge', 'slam', 'ring', 'charge', 'rain'] },
  bell: { name: '금 간 종 울림이', hp: 900, dmg: 18, spd: 2.4, r: 1.7, xp: 90, boss: 1, acts: ['toll', 'spiral', 'rain', 'summon', 'slam'] },
};

// 물결 구성: 방마다 서로 다른 셋을 뽑습니다. at 은 처음 등장하는 층. lead 는 반드시 나오고, mix 로 나머지를 채웁니다.
const SQUADS = [
  { name: '먹방울 떼', at: 1, lead: ['blob', 'blob'], mix: ['blob', 'blob', 'wisp'] },
  { name: '불똥 소나기', at: 1, lead: ['wisp', 'wisp', 'wisp'], mix: ['wisp'] },
  { name: '뿔 돌격대', at: 1, lead: ['beetle', 'beetle'], mix: ['beetle', 'wisp'] },
  { name: '촛불 행렬', at: 1, lead: ['candle', 'candle'], mix: ['candle', 'blob'] },
  { name: '밤송이 언덕', at: 1, lead: ['urchin', 'urchin'], mix: ['urchin', 'blob'] },
  { name: '항아리 방벽', at: 2, lead: ['crab', 'candle'], mix: ['candle', 'crab'] },
  { name: '포자 포격대', at: 2, lead: ['spore', 'spore'], mix: ['spore', 'wisp', 'wisp'] },
  { name: '종이 사마귀 매복', at: 2, lead: ['mantis', 'mantis'], mix: ['mantis'] },
  { name: '북소리 행진', at: 3, lead: ['moth', 'beetle'], mix: ['beetle', 'blob', 'wisp'] },
  { name: '가시와 껍질', at: 3, lead: ['crab', 'urchin'], mix: ['urchin', 'mantis'] },
];

const RARITY = [
  { name: '일반', color: '#d9d2dc' }, { name: '희귀', color: '#62d9ff' }, { name: '영웅', color: '#ff8fd0' }, { name: '전설', color: '#ffd24a' },
];
const WEAPONS = {
  sword: { name: '잎날검', dmg: 15, dur: 0.42, reach: 3.6, arc: 2.9, kb: 5, desc: '길게 휘두르는 세 번 베기' },
  hammer: { name: '절구망치', dmg: 27, dur: 0.72, reach: 3.1, arc: 4.4, kb: 11, desc: '느리지만 넓게 날려 버림' },
  sickle: { name: '쌍낫', dmg: 8, dur: 0.21, reach: 2.3, arc: 1.9, kb: 2, desc: '쉴 틈 없는 빠른 연타' },
  spear: { name: '갈대창', dmg: 17, dur: 0.46, reach: 5.4, arc: 0.75, arcs: [0.75, 3, 0.7], kb: 6, desc: '찌르고, 크게 휩쓸고, 꿰뚫기' },
};
const BOWS = {
  long: { name: '버들활', dmg: 17, n: 1, pierce: 2, desc: '적을 관통하는 화살' },
  fan: { name: '부채쇠뇌', dmg: 8, n: 3, pierce: 0, desc: '세 갈래로 퍼지는 화살' },
  boom: { name: '불통발사기', dmg: 14, n: 1, pierce: 0, boom: 2.3, desc: '맞으면 터지는 불통' },
};
// 방어구 네 부위. hp 와 st 는 네 부위를 모두 갖췄을 때의 합이고, 부위마다 share 만큼 나눠 갖습니다.
const SETS = {
  cloak: { names: ['이끼 두건', '이끼 망토', '이끼 바지', '이끼 장화'], hp: 100, st: { ms: 0.08 }, desc: '가벼워 발이 빨라짐' },
  shell: { names: ['갑각 투구', '갑각 흉갑', '갑각 다리갑옷', '갑각 장화'], hp: 138, st: { def: 0.1 }, desc: '두꺼워 피해를 줄임' },
  robe: { names: ['심지 고깔', '심지 로브', '심지 바지', '심지 신발'], hp: 88, st: { cdr: 0.15 }, desc: '유물을 자주 쓸 수 있음' },
};
const WEAR = { head: 0.2, chest: 0.4, legs: 0.25, feet: 0.15 }, WEAR_KEYS = Object.keys(WEAR), BAG = 30;
const wearKind = (slot, i) => Object.fromEntries(Object.entries(SETS).map(([t, d]) => [t, { name: d.names[i], hp: d.hp * WEAR[slot], st: Object.fromEntries(Object.entries(d.st).map(([k, v]) => [k, v * WEAR[slot]])), desc: d.desc }]));
const RELICS = {
  frost: { name: '서리 방울', cd: 14, desc: '둘레의 적을 얼림' },
  thread: { name: '번개 실타래', cd: 9, desc: '적 여섯에게 이어지는 번개' },
  moss: { name: '치유 이끼', cd: 20, desc: '밟고 있으면 회복하는 자리' },
  fly: { name: '반딧불 병', cd: 10, desc: '적을 쫓는 반딧불 여덟' },
  comet: { name: '불씨 유성', cd: 12, desc: '가까운 적들에게 유성 낙하' },
};
const KINDS = { weapon: WEAPONS, bow: BOWS, relic: RELICS }; WEAR_KEYS.forEach((k, i) => { KINDS[k] = wearKind(k, i); });
const SLOT_NAME = { weapon: '무기', bow: '원거리', head: '머리', chest: '가슴', legs: '다리', feet: '발', relic: '유물', relic1: '유물 1', relic2: '유물 2' };

// 장비 옵션과 레벨업 축복이 같은 능력치를 씁니다.
const STATS = {
  atk: { name: '공격력', v: 0.1, perk: '날 벼리기' },
  crit: { name: '치명타 확률', v: 0.07, perk: '틈새 보기' },
  as: { name: '공격 속도', v: 0.08, perk: '가벼운 손목' },
  hp: { name: '최대 체력', v: 0.12, perk: '두꺼운 심지' },
  ls: { name: '피해 흡혈', v: 0.02, perk: '불씨 삼키기' },
  burn: { name: '화상 피해', v: 0.25, perk: '옮겨붙는 불' },
  chain: { name: '번개 확률', v: 0.09, perk: '정전기 장갑' },
  cdr: { name: '재사용 단축', v: 0.07, perk: '맑은 울림' },
  ms: { name: '이동 속도', v: 0.05, perk: '깃털 신발' },
  def: { name: '피해 감소', v: 0.05, perk: '단단한 껍질' },
  gold: { name: '코인 획득', v: 0.2, perk: '반짝이는 눈' },
};
const pct = (v) => '+' + Math.round(v * 100) + '%';
const xpNeed = (lv) => Math.round(55 * grow(lv, 1.17));

let itemSeq = Date.now();
function makeItem(slot, p, luck = 0, type) {
  const r = Math.random() - luck * 0.12;
  const rar = r < 0.05 ? 3 : r < 0.2 ? 2 : r < 0.52 ? 1 : 0;
  const keys = Object.keys(STATS).sort(() => Math.random() - 0.5).slice(0, rar);
  return { id: ++itemSeq, slot, type: type || pick(Object.keys(KINDS[slot])), rar, p: Math.round((p + rnd(0.6) + rar * 0.3) * 10) / 10,
    aff: keys.map((k) => ({ k, v: Math.round(STATS[k].v * rnd(0.8, 1.4) * 1000) / 1000 })) };
}
const randomItem = (p, luck) => makeItem(pick(['weapon', 'weapon', 'bow', ...WEAR_KEYS, 'relic']), p, luck);
const itemInfo = (it) => KINDS[it.slot][it.type];
function itemMain(it) {
  const d = itemInfo(it);
  if (WEAR[it.slot]) return '체력 ' + Math.round(d.hp * grow(it.p, 1.18));
  if (it.slot === 'relic') return '위력 ' + Math.round(100 * grow(it.p)) / 100 + '배 · ' + d.cd + '초';
  return '피해 ' + Math.round(d.dmg * grow(it.p)) + (d.n > 1 ? ' ×' + d.n : '');
}
const score = (it) => it ? it.p + it.rar * 0.6 : 0;
const sellPrice = (it) => Math.round(9 * grow(it.p, 1.15) * (1 + it.rar) * (WEAR[it.slot] ? 0.6 : 1));
const upCost = (it) => Math.round(32 * grow(it.p, 1.22) * (1 + it.rar * 0.4) * (WEAR[it.slot] ? 0.35 : 1));

// 저장
const SAVE_KEY = 'lanternkeeper-save-1';
function newSave() {
  const s = { v: 1, lv: 1, xp: 0, coins: 0, max: 1, perks: {}, pending: 0, bag: [], mute: false, kills: 0,
    eq: { weapon: makeItem('weapon', 1, -9, 'sword'), bow: makeItem('bow', 1, -9, 'long'), ...Object.fromEntries(WEAR_KEYS.map((k) => [k, makeItem(k, 1, -9, 'cloak')])), relic1: makeItem('relic', 1, -9, 'fly'), relic2: null } };
  for (const k in s.eq) if (s.eq[k]) s.eq[k].p = 1;
  return s;
}
let save;
try { save = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (_) { /* 저장소를 못 쓰는 환경 */ }
const hadSave = !!(save && save.v === 1 && save.eq);
if (!hadSave) save = newSave();
if (save.eq.armor) { // 옛 저장: 한 벌 옷을 같은 전투력의 네 부위로 나눔
  const { weapon, bow, armor: a, relic1, relic2 } = save.eq, part = (k) => ({ ...a, id: ++itemSeq, slot: k, aff: k === 'chest' ? a.aff : [] });
  save.eq = { weapon, bow, head: part('head'), chest: part('chest'), legs: part('legs'), feet: part('feet'), relic1, relic2 }; for (const i of save.bag) if (i.slot === 'armor') i.slot = pick(WEAR_KEYS);
}
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) { /* 무시 */ } }
