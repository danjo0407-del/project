'use strict';
// 장비 3D 모델. 등급(rar 0~3)이 오를수록 장식이 늘고 빛납니다. 손에 든 모습, 떨어진 모습, 가방 그림이 모두 이 모델입니다.
const RAR_METAL = [0xc9c4d2, 0x7fd6f5, 0xff93cf, 0xffcf4a], RAR_GLOW = [0xffffff, 0x4fd8ff, 0xff5fc0, 0xffd84a], GOLD = 0xd9a441, WOOD = 0x6b3a2a, DARK = 0x3b2340;
const X90 = [Math.PI / 2, 0, 0], FLAT = [1, 1, 0.24];
const wraps = (g, ys, r = 0.05) => ys.forEach((y) => add(g, geo('Torus', r, 0.012, 4, 8), 0xc98a5a, [0, y, 0], null, [Math.PI / 2 + 0.25, 0, 0]));
const WEAPON_MODEL = {
  sword(g, r, metal, gem1, glow) {
    add(g, cyl(0.15, 0.085, 0.55, 4), metal, [0, 0.6, 0], FLAT, null, glow); add(g, cyl(0.115, 0.15, 0.42, 4), metal, [0, 1.085, 0], FLAT, null, glow); add(g, cone(0.115, 0.34, 4), metal, [0, 1.465, 0], FLAT, null, glow);
    add(g, cyl(0.045, 0.045, 0.38, 6), WOOD, [0, 0.06, 0]); wraps(g, [-0.06, 0.04, 0.14]);
    for (const q of [-1, 1]) {
      add(g, cone(0.06, 0.3, 5), GOLD, [0.14 * q, 0.31, 0], null, [0, 0, -1.25 * q]);
      if (r > 1) add(g, cone(0.05, 0.34, 4), GOLD, [0.21 * q, 0.47, 0], [1, 1, 0.5], [0, 0, -0.35 * q]);
      if (r > 2) { add(g, cone(0.055, 0.4, 4), metal, [0.17 * q, 0.86, 0], [1, 1, 0.4], [0, 0, -0.42 * q], glow); add(g, gem(), gem1, [0.27 * q, 0.66, 0], [0.035, 0.06, 0.035], null, 1); }
    }
    add(g, gem(), r ? gem1 : GOLD, [0, 0.29, 0], [0.09, 0.09, 0.085], null, r ? 0.9 : 0); add(g, ball(), r ? gem1 : LIGHT, [0, -0.17, 0], 0.065, null, 0.8);
    if (r > 1) add(g, geo('Box', 0.022, 0.78, 0.085), gem1, [0, 0.82, 0], null, null, 1);
  },
  hammer(g, r, metal, gem1, glow) {
    add(g, cyl(0.06, 0.07, 1.5, 7), WOOD, [0, 0.4, 0]); wraps(g, [-0.2, -0.1, 0, 0.1], 0.07); add(g, cyl(0.34, 0.42, 0.8, 7), metal, [0, 1.15, 0], null, X90, glow);
    add(g, cyl(0.45, 0.45, 0.12, 7), 0x7a4a3a, [0, 1.15, 0], null, X90); add(g, cone(0.12, 0.3, 6), GOLD, [0, 1.68, 0]);
    for (const q of [-1, 1]) { add(g, cyl(0.44, 0.44, 0.07, 7), r ? GOLD : 0x7a4a3a, [0, 1.15, 0.36 * q], null, X90); if (r > 1) add(g, cone(0.17, 0.3, 5), metal, [0, 1.15, 0.54 * q], null, [Math.PI / 2 * q, 0, 0], glow); }
    if (r) for (const q of [-1, 1]) add(g, gem(), gem1, [0.44 * q, 1.15, 0], [0.09, 0.13, 0.13], null, 1);
    if (r > 2) for (let i = 0; i < 6; i++) add(g, cone(0.07, 0.24, 4), GOLD, [Math.cos(i * 1.047) * 0.5, 1.15 + Math.sin(i * 1.047) * 0.5, 0], null, [0, 0, i * 1.047 - Math.PI / 2], 0.3);
  },
  sickle(g, r, metal, gem1, glow) {
    add(g, cyl(0.045, 0.055, 0.62, 6), WOOD, [0, 0.1, 0]); wraps(g, [-0.08, 0.02, 0.12], 0.055); add(g, geo('Torus', 0.36, 0.06, 4, 9, 3.6), metal, [0, 0.6, 0.2], null, [0, Math.PI / 2, -0.6], glow); add(g, cyl(0.075, 0.075, 0.1, 6), GOLD, [0, 0.38, 0]);
    if (r) add(g, gem(), gem1, [0, 0.47, 0], 0.09, null, 1); if (r > 1) add(g, geo('Torus', 0.42, 0.022, 3, 9, 3.2), gem1, [0, 0.6, 0.2], null, [0, Math.PI / 2, -0.5], 1);
    if (r > 2) for (let i = 0; i < 3; i++) add(g, cone(0.05, 0.2, 4), GOLD, [0, 0.72 + Math.sin(0.4 + i * 0.6) * 0.3, 0.2 - Math.cos(0.4 + i * 0.6) * 0.42], null, [-0.9 + i * 0.5, 0, 0]);
  },
  spear(g, r, metal, gem1, glow) {
    add(g, cyl(0.045, 0.045, 2.3, 6), 0x8a9a4a, [0, 0.4, 0]); wraps(g, [0.1, 0.25, 0.4, 0.95]); add(g, gem(), metal, [0, 1.75, 0], [0.13, 0.42, 0.06], null, glow); add(g, cone(0.16, 0.3, 6), 0xff7a5c, [0, 1.35, 0]); add(g, gem(), GOLD, [0, -0.8, 0], [0.07, 0.14, 0.07]);
    if (r) for (const q of [-1, 1]) add(g, cone(0.055, 0.36, 4), metal, [0.16 * q, 1.62, 0], [1, 1, 0.5], [0, 0, -0.5 * q], glow);
    if (r > 1) add(g, gem(), gem1, [0, 1.52, 0], [0.09, 0.09, 0.09], null, 1); if (r > 2) { add(g, geo('Torus', 0.24, 0.025, 4, 12), GOLD, [0, 1.55, 0], null, null, 0.4); for (const q of [-1, 1]) add(g, gem(), gem1, [0.24 * q, 1.55, 0], 0.055, null, 1); }
  },
};
// 활은 +z 로 쏩니다
const BOW_MODEL = {
  long(g, r, metal, gem1, glow) {
    const b = node(g); b.rotation.y = -Math.PI / 2; const c = r ? metal : 0x9a6a3a;
    add(b, geo('Torus', 0.78, 0.05, 5, 14, 2.3), c, [-0.42, 0, 0], null, [0, 0, -1.15], glow); add(b, cyl(0.01, 0.01, 1.42, 3), 0xfff4ea, [-0.1, 0, 0], null, null, 0.8); add(b, cyl(0.07, 0.07, 0.26, 7), WOOD, [0.36, 0, 0]);
    for (const q of [-1, 1]) { add(b, cone(0.07, 0.26, 5), r > 1 ? GOLD : 0x5fae6a, [-0.14, 0.77 * q, 0], null, [0, 0, q > 0 ? 0.7 : Math.PI - 0.7]); if (r) add(b, gem(), gem1, [0.32, 0.24 * q, 0], [0.06, 0.09, 0.06], null, 1); if (r > 2) add(b, cone(0.07, 0.36, 4), GOLD, [0.36, 0.42 * q, 0], [1, 1, 0.5], [0, 0, q > 0 ? -0.6 : Math.PI + 0.6]); }
    add(b, cyl(0.018, 0.018, 0.85, 4), 0xf0dcc0, [0.3, 0, 0], null, [0, 0, Math.PI / 2]); add(b, cone(0.055, 0.16, 4), gem1, [0.78, 0, 0], null, [0, 0, -Math.PI / 2], 0.8);
  },
  fan(g, r, metal, gem1, glow) {
    add(g, geo('Box', 0.15, 0.15, 1.1), WOOD, [0, 0, 0]); add(g, geo('Box', 0.12, 0.34, 0.16), WOOD, [0, -0.2, -0.36], null, [0.35, 0, 0]); add(g, geo('Box', 0.19, 0.06, 0.5), r ? GOLD : 0x8a7a86, [0, 0.08, 0.2]);
    const b = node(g, 0, 0.04, 0.02); b.rotation.x = Math.PI / 2; add(b, geo('Torus', 0.6, 0.05, 5, 12, 2.2), metal, [0, -0.1, 0], null, [0, 0, 0.47], glow); add(b, cyl(0.01, 0.01, 1.06, 3), 0xfff4ea, [0, 0.18, 0], null, [0, 0, Math.PI / 2], 0.8);
    for (const q of [-1, 0, 1]) { add(g, cyl(0.02, 0.02, 0.7, 4), 0xf0dcc0, [0.09 * q, 0.14, 0.4], null, [Math.PI / 2, 0, -0.18 * q]); add(g, cone(0.055, 0.17, 4), gem1, [0.15 * q, 0.14, 0.8], null, [Math.PI / 2, 0, -0.18 * q], 0.8); }
    if (r > 1) add(g, gem(), gem1, [0, 0.17, -0.12], [0.09, 0.09, 0.13], null, 1); if (r > 2) for (const q of [-1, 1]) add(g, cone(0.07, 0.34, 4), GOLD, [0.5 * q, 0.04, 0.42], [1, 1, 0.5], [Math.PI / 2, 0, -0.4 * q]);
  },
  boom(g, r, metal, gem1, glow) {
    add(g, cyl(0.17, 0.14, 0.95, 8), metal, [0, 0, 0.1], null, X90, glow); add(g, cyl(0.27, 0.17, 0.24, 8), r > 1 ? GOLD : 0x8a4a3a, [0, 0, 0.66], null, X90); add(g, cyl(0.2, 0.2, 0.03, 8), 0xff7a3c, [0, 0, 0.775], null, X90, 1);
    for (const z of [-0.25, 0.1, 0.42]) add(g, geo('Torus', 0.175, 0.035, 5, 10), GOLD, [0, 0, z]); add(g, ball(), 0x8a4a3a, [0, 0, -0.42], 0.2); add(g, geo('Box', 0.11, 0.36, 0.15), WOOD, [0, -0.28, -0.2], null, [0.3, 0, 0]);
    if (r) add(g, gem(), gem1, [0, 0.2, -0.08], [0.09, 0.1, 0.15], null, 1); if (r > 2) for (let i = 0; i < 5; i++) add(g, cone(0.055, 0.22, 4), GOLD, [Math.sin(i * 1.257) * 0.29, Math.cos(i * 1.257) * 0.29, 0.72], null, [0.9 * Math.cos(i * 1.257), 0, -i * 1.257], 0.3);
  },
};
const ARMOR_MODEL = {
  cloak(g, r, metal, gem1) {
    add(g, cyl(0.24, 0.62, 1.0, 9), 0x2f9e86, [0, 0.05, 0], [1, 1, 0.6]); add(g, cyl(0.6, 0.64, 0.12, 9), r > 1 ? GOLD : 0xffe6b0, [0, -0.44, 0], [1, 1, 0.6]); add(g, ball(), 0x267f74, [0, 0.62, -0.05], [0.3, 0.32, 0.26]); add(g, ball(), DARK, [0, 0.6, 0.1], [0.2, 0.22, 0.14]); add(g, cone(0.2, 0.36, 7), 0x267f74, [0, 0.95, -0.14], null, [-0.5, 0, 0]);
    for (let i = 0; i < 4; i++) add(g, ball(), 0x9ade5a, [-0.36 + i * 0.24, -0.1 - (i % 2) * 0.18, 0.28], [0.11, 0.06, 0.06]); add(g, gem(), r ? gem1 : GOLD, [0, 0.36, 0.2], 0.1, null, r ? 1 : 0);
    if (r > 1) for (const q of [-1, 1]) add(g, cone(0.09, 0.36, 4), metal, [0.34 * q, 0.42, 0], [1, 1, 0.5], [0, 0, -0.9 * q], 0.35); if (r > 2) add(g, geo('Torus', 0.42, 0.03, 4, 14), GOLD, [0, 0.72, -0.24], null, null, 0.6);
  },
  shell(g, r, metal, gem1, glow) {
    add(g, ball(), 0xc5563f, [0, 0.1, 0], [0.48, 0.56, 0.32]); for (const y of [-0.2, 0.05, 0.3]) add(g, geo('Torus', 0.42 - Math.abs(y - 0.05) * 0.4, 0.045, 4, 10), r ? metal : 0xffd08a, [0, y, 0], [1, 0.72, 1.4], X90, glow); add(g, cyl(0.42, 0.5, 0.24, 8), 0x7a3a3a, [0, -0.44, 0], [1, 1, 0.68]);
    for (const q of [-1, 1]) { add(g, ball(), 0xd9694a, [0.5 * q, 0.4, 0], [0.25, 0.19, 0.25]); add(g, geo('Torus', 0.22, 0.03, 4, 10), GOLD, [0.5 * q, 0.35, 0], null, X90); if (r > 1) add(g, cone(0.08, 0.34, 5), metal, [0.62 * q, 0.6, 0], null, [0, 0, -0.5 * q], glow); if (r > 2) add(g, cone(0.07, 0.3, 5), GOLD, [0.42 * q, 0.68, 0], null, [0, 0, -0.2 * q], 0.3); }
    add(g, gem(), r ? gem1 : GOLD, [0, 0.16, 0.33], [0.12, 0.17, 0.08], null, r ? 1 : 0);
  },
  robe(g, r, metal, gem1) {
    add(g, cyl(0.24, 0.55, 1.15, 8), 0x7a55c7, [0, 0, 0], [1, 1, 0.62]); for (const q of [-1, 1]) { add(g, cyl(0.1, 0.2, 0.62, 7), 0x6a48b4, [0.42 * q, 0.22, 0], null, [0, 0, 0.75 * q]); add(g, cyl(0.21, 0.21, 0.07, 7), r > 1 ? GOLD : 0xffe6b0, [0.62 * q, 0.0, 0], null, [0, 0, 0.75 * q]); }
    add(g, geo('Box', 0.17, 1.02, 0.05), 0xffe6b0, [0, -0.04, 0.26], null, [-0.17, 0, 0]); add(g, geo('Torus', 0.36, 0.05, 4, 10), GOLD, [0, 0.05, 0], [1, 0.66, 1], X90); add(g, geo('Torus', 0.22, 0.07, 5, 9), 0xff7a5c, [0, 0.58, 0], [1, 0.75, 1], X90);
    for (let i = 0; i < 1 + r; i++) add(g, gem(), r ? gem1 : LIGHT, [0, 0.28 - i * 0.2, 0.25 + i * 0.035], [0.05, 0.08, 0.04], null, 1); if (r > 2) for (let i = 0; i < 5; i++) add(g, cone(0.05, 0.24, 4), GOLD, [Math.sin(i * 0.5 - 1) * 0.36, 0.72 + Math.cos(i * 0.5 - 1) * 0.16, -0.1], null, [0, 0, 1 - i * 0.5], 0.4);
  },
};
const RELIC_MODEL = {
  frost(g) { add(g, gem(), 0xa8ecff, [0, 0.12, 0], [0.24, 0.55, 0.24], null, 0.5); for (let i = 0; i < 5; i++) add(g, gem(), 0x6fc8f0, [Math.sin(i * 1.257) * 0.27, -0.16, Math.cos(i * 1.257) * 0.27], [0.1, 0.27, 0.1], [Math.cos(i * 1.257) * 0.5, 0, -Math.sin(i * 1.257) * 0.5], 0.35); },
  thread(g) { for (const y of [-0.34, 0.34]) add(g, cyl(0.34, 0.34, 0.09, 10), WOOD, [0, y, 0]); add(g, cyl(0.2, 0.2, 0.6, 8), 0x3a6ab0, [0, 0, 0]); for (let i = 0; i < 6; i++) add(g, geo('Torus', 0.22, 0.035, 4, 10), i % 2 ? 0x9fe8ff : 0xfff2a0, [0, -0.24 + i * 0.095, 0], null, [Math.PI / 2 + 0.12, 0, 0], 0.9); add(g, geo('Box', 0.05, 0.3, 0.05), 0xfff2a0, [0.36, 0.14, 0], null, [0, 0, 0.6], 1); add(g, geo('Box', 0.05, 0.3, 0.05), 0xfff2a0, [0.38, -0.06, 0], null, [0, 0, -0.6], 1); },
  moss(g) { add(g, cyl(0.34, 0.22, 0.42, 8), 0xb8643c, [0, -0.2, 0]); add(g, cyl(0.38, 0.38, 0.09, 8), 0xe08a50, [0, 0.02, 0]); add(g, ball(), 0x4fae5a, [0, 0.14, 0], [0.32, 0.24, 0.32]); for (let i = 0; i < 4; i++) add(g, cone(0.08, 0.36, 4), 0x8fe07a, [Math.sin(i * 1.57) * 0.16, 0.4, Math.cos(i * 1.57) * 0.16], [1, 1, 0.5], [Math.cos(i * 1.57) * 0.4, 0, -Math.sin(i * 1.57) * 0.4]); add(g, ball(), 0xc8ffd8, [0, 0.48, 0], 0.1, null, 1); },
  fly(g) { add(g, cyl(0.29, 0.31, 0.06, 9), 0x8a7a5a, [0, -0.4, 0]); for (let i = 0; i < 6; i++) add(g, cyl(0.018, 0.018, 0.68, 4), 0xbfe8e0, [Math.sin(i * 1.047) * 0.29, -0.06, Math.cos(i * 1.047) * 0.29]); add(g, geo('Torus', 0.29, 0.03, 4, 10), 0xbfe8e0, [0, 0.27, 0], null, X90); add(g, cyl(0.17, 0.2, 0.16, 8), 0xa8683c, [0, 0.38, 0]); for (let i = 0; i < 6; i++) add(g, ball(), LIGHT, [Math.sin(i * 2.4) * 0.15, -0.28 + i * 0.1, Math.cos(i * 2.4) * 0.15], 0.065, null, 1); },
  comet(g) { add(g, rock(), 0x7a3a2a, [0, -0.12, 0.05], 0.29); add(g, rock(), 0xff7a2c, [0.03, -0.1, 0.09], 0.27, [0.6, 0.5, 0], 0.8); for (const [x, h, z] of [[0, 0.75, 0], [0.17, 0.5, 0.06], [-0.17, 0.52, -0.04]]) add(g, cone(0.15, h, 5), x ? 0xffa53a : 0xffd84a, [x * 1.1, 0.12 + h / 2, z - 0.06], null, [-0.2, 0, -x], 1); },
};
function relicTrim(g, r) { if (!r) return; add(g, geo('Torus', 0.48, 0.03, 4, 14), RAR_METAL[r], [0, -0.1, 0], null, [Math.PI / 2 + 0.3, 0, 0], 0.5); for (let i = 0; i < r + 1; i++) { const a = i / (r + 1) * TAU; add(g, gem(), RAR_GLOW[r], [Math.sin(a) * 0.48, -0.1 - Math.cos(a) * 0.14, Math.cos(a) * 0.46], 0.07, null, 1); } }
function itemModel(slot, type, rar) {
  const g = new THREE.Group(), glow = rar > 1 ? 0.35 : rar ? 0.12 : 0; ({ weapon: WEAPON_MODEL, bow: BOW_MODEL, armor: ARMOR_MODEL, relic: RELIC_MODEL })[slot][type](g, rar, RAR_METAL[rar], RAR_GLOW[rar], glow); if (slot === 'relic') relicTrim(g, rar); return g;
}
const weaponModel = (type, rar) => itemModel('weapon', type, rar);
// 바닥·가방용: 가운데를 맞추고 크기를 고르게
function showcase(it) {
  const m = itemModel(it.slot, it.type, it.rar), w = new THREE.Group(), box = new THREE.Box3().setFromObject(m), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  m.position.sub(c); w.add(m); w.scale.setScalar(1.25 / Math.max(s.x, s.y, s.z)); return w;
}
// 가방 그림: 같은 모델을 한 번 찍어 저장해 둠
const thumbs = {};
function thumb(it) {
  const k = it.type + it.rar; if (thumbs[k]) return thumbs[k]; const N = 192, sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-0.62, 0.62, 0.62, -0.62, 0.1, 10), m = showcase(it); cam.position.set(0, 0, 4);
  if (it.slot === 'weapon') m.rotation.set(0.25, it.type === 'sickle' ? -1.2 : it.type === 'hammer' ? 0.6 : 0.35, -0.72, 'ZXY'); else if (it.slot === 'bow') m.rotation.set(0.45, it.type === 'long' ? 1.25 : 0.95, 0, 'XYZ'); else m.rotation.set(0.25, 0.4, 0);
  const sun1 = new THREE.DirectionalLight(0xffffff, 0.85); sun1.position.set(-2, 3, 4); sc.add(m, sun1, new THREE.HemisphereLight(0xffffff, 0x6a4a80, 0.6));
  const rt = new THREE.WebGLRenderTarget(N, N), px = new Uint8Array(N * N * 4), old = renderer.getClearAlpha(), oc = renderer.getClearColor(new THREE.Color()), sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, N, N, px); renderer.setRenderTarget(null); renderer.setClearColor(oc, old); renderer.shadowMap.autoUpdate = sh; rt.dispose();
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), d = x.createImageData(N, N); for (let y = 0; y < N; y++) d.data.set(px.subarray(y * N * 4, (y + 1) * N * 4), (N - 1 - y) * N * 4); x.putImageData(d, 0, 0); return (thumbs[k] = `<img alt="" draggable="false" src="${c.toDataURL()}">`);
}
