'use strict';
// 로우폴리 모델. 모두 +z 를 바라보고, 원점은 발밑입니다.
const geoCache = {}, matCache = {};
function geo(kind, ...a) {
  const k = kind + a.join();
  return geoCache[k] || (geoCache[k] = new THREE[kind + 'Geometry'](...a));
}
function mat(color, glow = 0) {
  const k = color + '_' + glow;
  return matCache[k] || (matCache[k] = new THREE.MeshStandardMaterial({ color: glow >= 0.8 ? 0x222222 : color, flatShading: true, roughness: 0.8, emissive: glow ? color : 0, emissiveIntensity: Math.min(1, glow) }));
}
const WHITE = new THREE.MeshBasicMaterial({ color: 0xffffff }), ICE = mat(0xa8ecff, 0.4);
function add(parent, g, color, pos, scale, rot, glow) {
  const m = new THREE.Mesh(g, mat(color, glow));
  m.position.set(...pos); if (scale) m.scale.set(...(scale.length ? scale : [scale, scale, scale])); if (rot) m.rotation.set(...rot);
  m.castShadow = !glow; parent.add(m); return m;
}
const node = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const ball = () => geo('Icosahedron', 1, 1), rock = () => geo('Dodecahedron', 1, 0), gem = () => geo('Octahedron', 1, 0);
const cyl = (t, b, h, n = 8) => geo('Cylinder', t, b, h, n);
const cone = (r, h, n = 8) => geo('Cone', r, h, n);

const LIGHT = 0xd8ff7a;
function heroModel(eq) {
  const g = new THREE.Group(), body = node(g), p = { body }, coat = { cloak: 0x2f9e86, shell: 0xc5563f, robe: 0x7a55c7 }[eq.armor.type];
  p.legL = node(g, -0.17, 0.42); p.legR = node(g, 0.17, 0.42);
  for (const l of [p.legL, p.legR]) { add(l, cyl(0.1, 0.12, 0.42, 6), 0x3b2340, [0, -0.2, 0]); add(l, ball(), 0x3b2340, [0, -0.36, 0.06], [0.14, 0.09, 0.2]); }
  add(body, cyl(0.2, 0.5, 0.95, 9), coat, [0, 0.82, 0]); add(body, cyl(0.42, 0.46, 0.1, 9), 0xffe6b0, [0, 0.52, 0]);
  add(body, geo('Torus', 0.23, 0.1, 5, 9), 0xff7a5c, [0, 1.24, 0], null, [Math.PI / 2, 0, 0]);
  p.scarf = node(body, 0, 1.25, -0.22); add(p.scarf, cone(0.16, 0.85, 4), 0xff7a5c, [0, -0.1, -0.32], [1, 1, 0.35], [-2.1, 0, 0]);
  const head = p.head = node(body, 0, 1.52, 0);
  add(head, ball(), 0xf6c9a4, [0, 0, 0.05], 0.3); add(head, ball(), coat, [0, 0.05, -0.06], [0.36, 0.37, 0.34]); add(head, cone(0.3, 0.6, 7), coat, [0, 0.38, -0.2], null, [-0.7, 0, 0]);
  for (const s of [-1, 1]) add(head, ball(), 0x2b1030, [0.11 * s, 0.0, 0.33], [0.04, 0.06, 0.03]);
  p.armR = node(body, 0.38, 1.12, 0.05); add(p.armR, cyl(0.08, 0.1, 0.5, 6), coat, [0.05, -0.12, 0.18], null, [1.1, 0, 0]);
  p.hand = node(p.armR, 0.06, -0.22, 0.42); add(p.hand, ball(), 0xf6c9a4, [0, 0, 0], 0.1);
  p.weapon = weaponModel(eq.weapon.type, eq.weapon.rar); p.weapon.rotation.x = 0.8; p.armR.rotation.order = 'YXZ'; p.hand.add(p.weapon);
  p.armL = node(body, -0.38, 1.12, 0.05); add(p.armL, cyl(0.08, 0.1, 0.5, 6), coat, [-0.05, -0.12, 0.18], null, [1.1, 0, 0]); p.armL.rotation.order = p.body.rotation.order = 'YXZ';
  if (eq.weapon.type === 'sickle') { const w = p.weaponL = weaponModel('sickle', eq.weapon.rar); w.position.set(-0.06, -0.22, 0.42); w.rotation.x = 1.15; p.armL.add(w); }
  p.bow = itemModel('bow', eq.bow.type, eq.bow.rar); p.bow.position.set(-0.06, -0.24, 0.46); p.bow.rotation.x = 1.2; p.bow.visible = false; p.armL.add(p.bow);
  // 등에 멘 등불
  add(body, cyl(0.035, 0.035, 1.5, 5), 0x6b3a2a, [-0.28, 1.5, -0.3], null, [0, 0, 0.2]);
  p.lamp = node(body, -0.62, 2.0, -0.3); add(p.lamp, gem(), LIGHT, [0, -0.1, 0], [0.14, 0.2, 0.14], null, 1.4);
  add(p.lamp, cone(0.22, 0.18, 6), 0x4a2a30, [0, 0.14, 0]); add(p.lamp, cyl(0.17, 0.13, 0.07, 6), 0x4a2a30, [0, -0.32, 0]);
  g.scale.setScalar(1.12);
  return { g, p };
}
const eyes = (parent, y, z, gap, size, color = 0xfff2b0) => [-1, 1].map((s) => add(parent, ball(), color, [gap * s, y, z], [size, size * 1.35, size * 0.6], null, 1));
const FOE_MODEL = {
  blob(b) { add(b, ball(), 0x3d2a8c, [0, 0.5, 0], [0.62, 0.52, 0.62]); add(b, cone(0.25, 0.5, 7), 0x3d2a8c, [0, 1.05, -0.08], null, [-0.35, 0, 0]); eyes(b, 0.6, 0.56, 0.2, 0.09); },
  beetle(b, p) { add(b, ball(), 0xd9572b, [0, 0.55, -0.15], [0.68, 0.48, 0.85]); add(b, geo('Torus', 0.66, 0.1, 4, 9), 0xffd08a, [0, 0.55, -0.15], [1, 1.25, 1], [Math.PI / 2, 0, 0]);
    add(b, ball(), 0x51202a, [0, 0.45, 0.72], 0.32); add(b, cone(0.13, 0.8, 5), 0xffe6b0, [0, 0.72, 1.15], null, [1.1, 0, 0]); eyes(b, 0.55, 0.98, 0.17, 0.07);
    p.legs = [-1, 1].flatMap((s) => [-0.5, 0, 0.45].map((z) => add(b, cone(0.07, 0.6, 4), 0x51202a, [0.7 * s, 0.25, z], null, [0, 0, 2.3 * s]))); },
  candle(b, p) { add(b, cyl(0.25, 0.55, 1.1, 8), 0x7d3350, [0, 0.6, 0]); add(b, cyl(0.27, 0.32, 0.65, 8), 0xffedcf, [0, 1.42, 0]); add(b, ball(), 0xffedcf, [0.24, 1.2, 0.12], [0.1, 0.2, 0.1]);
    p.flame = add(b, gem(), 0xffa53a, [0, 1.98, 0], [0.13, 0.27, 0.13], null, 1.5); eyes(b, 1.45, 0.29, 0.11, 0.05, 0x3a1020); add(b, cyl(0.04, 0.04, 1.6, 5), 0x51202a, [0.5, 0.9, 0.2]); add(b, geo('Torus', 0.17, 0.04, 4, 8), 0xffd08a, [0.5, 1.8, 0.2]); },
  spore(b) { add(b, cyl(0.35, 0.5, 0.7, 8), 0xf0dcc0, [0, 0.35, 0]); add(b, ball(), 0x3fae9a, [0, 0.95, 0], [0.8, 0.5, 0.8]); add(b, cyl(0.3, 0.22, 0.4, 8), 0xff8fb0, [0, 1.45, 0]); eyes(b, 0.5, 0.42, 0.16, 0.07, 0x3a1020);
    for (let i = 0; i < 5; i++) add(b, ball(), 0xd4ffe8, [Math.sin(i * 1.26) * 0.62, 1.15, Math.cos(i * 1.26) * 0.62], [0.13, 0.07, 0.13]); },
  crab(b, p) { add(b, cyl(0.6, 0.85, 1.15, 9), 0xb8643c, [0, 1.0, -0.15]); add(b, cyl(0.72, 0.72, 0.2, 9), 0xe08a50, [0, 1.62, -0.15]); add(b, cyl(0.87, 0.87, 0.14, 9), 0x3f8c9c, [0, 0.8, -0.15]); add(b, ball(), 0xe0455a, [0, 0.45, 0.35], [0.75, 0.33, 0.6]);
    eyes(b, 0.75, 0.82, 0.2, 0.08); p.claws = [-1, 1].map((s) => { const c = node(b, 0.85 * s, 0.6, 0.5); add(c, ball(), 0xe0455a, [0, 0, 0.35], [0.33, 0.3, 0.5]); add(c, cone(0.14, 0.45, 5), 0xffd0b0, [0.1 * s, 0.1, 0.95], null, [1.5, 0, 0]); return c; });
    p.legs = [-1, 1].flatMap((s) => [-0.4, 0.1].map((z) => add(b, cone(0.1, 0.7, 4), 0xe0455a, [0.8 * s, 0.28, z], null, [0, 0, 2.4 * s]))); },
  wisp(b, p) { p.fly = 1; add(b, gem(), 0xffb03a, [0, 0.62, 0], [0.24, 0.34, 0.24], null, 1); add(b, cone(0.17, 0.5, 5), 0xff6a2c, [0, 1.0, -0.06], null, [-0.25, 0, 0], 0.9); eyes(b, 0.64, 0.19, 0.09, 0.05, 0x3a1020); for (const s of [-1, 1]) add(b, gem(), 0xffd84a, [0.3 * s, 0.45, 0], 0.07, null, 1); },
  urchin(b, p) { add(b, ball(), 0x5a3a2a, [0, 0.62, 0], 0.5); for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 13, r = Math.sqrt(1 - y * y), a = i * 2.4, v = new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r); if (v.z > 0.72) continue; const m = add(b, cone(0.075, 0.5, 4), i % 3 ? 0xa8c85a : 0xe0e88a, [v.x * 0.62, 0.62 + v.y * 0.62, v.z * 0.62]); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); } eyes(b, 0.68, 0.46, 0.16, 0.08); },
  mantis(b, p) { add(b, cone(0.26, 1.0, 5), 0xf4ead8, [0, 0.95, -0.05], null, [0.25, 0, 0]); add(b, gem(), 0xe8dcc4, [0, 0.62, -0.5], [0.22, 0.2, 0.62], [-0.25, 0, 0]); add(b, gem(), 0xf4ead8, [0, 1.62, 0.14], [0.3, 0.2, 0.22]); eyes(b, 1.66, 0.28, 0.17, 0.08, 0xff4a6a); for (const s of [-1, 1]) add(b, cone(0.02, 0.5, 3), 0xd05a6a, [0.12 * s, 1.95, 0.1], null, [0.2, 0, -0.4 * s]);
    p.claws = [-1, 1].map((s) => { const c = node(b, 0.28 * s, 1.25, 0.1); add(c, cyl(0.05, 0.07, 0.5, 4), 0xe8dcc4, [0.06 * s, 0, 0.24], null, [1.3, 0, 0]); add(c, cone(0.1, 0.95, 4), 0xd05a6a, [0.08 * s, -0.12, 0.72], [0.4, 1, 1], [2.3, 0, 0], 0.2); return c; }); p.legs = [-1, 1].flatMap((s) => [-0.55, -0.1].map((z) => add(b, cone(0.04, 0.9, 3), 0xc8b89a, [0.36 * s, 0.4, z], null, [0, 0, 2.7 * s]))); },
  moth(b, p) { p.fly = 1; add(b, ball(), 0xf2dfb8, [0, 1.35, 0], [0.32, 0.42, 0.32]); add(b, ball(), 0x7d3350, [0, 1.8, 0.05], 0.25); eyes(b, 1.82, 0.27, 0.11, 0.07); add(b, cyl(0.34, 0.34, 0.3, 9), 0xe0455a, [0, 1.15, 0.45]); add(b, cyl(0.35, 0.35, 0.04, 9), 0xfff2d8, [0, 1.32, 0.45]);
    p.wings = [-1, 1].map((s) => { const w = node(b, 0.2 * s, 1.5, -0.12); add(w, ball(), 0xffc46a, [0.55 * s, 0.12, 0], [0.55, 0.42, 0.05]); add(w, ball(), 0xe08a50, [0.45 * s, -0.35, 0], [0.38, 0.3, 0.05]); return w; }); },
  morel(b, p) { add(b, cyl(0.8, 1.25, 1.7, 10), 0xf0dcc0, [0, 0.85, 0]); add(b, geo('Torus', 1.05, 0.22, 5, 11), 0xff8fb0, [0, 1.7, 0], null, [Math.PI / 2, 0, 0]);
    add(b, geo('Icosahedron', 1, 1), 0x9b4a78, [0, 2.8, 0], [1.25, 1.55, 1.25]); for (let i = 0; i < 16; i++) { const a = i * 2.4, y = -0.7 + i * 0.12, r = Math.sqrt(1 - y * y); add(b, ball(), 0x5a2350, [Math.sin(a) * r * 1.22, 2.8 + y * 1.5, Math.cos(a) * r * 1.22], 0.2); }
    eyes(b, 1.2, 1.05, 0.38, 0.16); for (let i = 0; i < 5; i++) add(b, cone(0.12, 0.6, 5), 0x5fe0c0, [Math.sin(i - 2) * 0.8, 4.2 - Math.abs(i - 2) * 0.15, 0], null, [0, 0, -(i - 2) * 0.3], 0.8); },
  gate(b, p) { add(b, rock(), 0x2c6f7c, [0, 1.5, -0.1], [1.45, 1.2, 1.3]); add(b, cyl(1.15, 1.15, 0.3, 8), 0xe8a24a, [0, 1.55, 1.0], null, [Math.PI / 2, 0, 0]); add(b, geo('Torus', 0.7, 0.13, 5, 8), 0x7a4a2a, [0, 1.55, 1.2]); for (let i = 0; i < 3; i++) add(b, cyl(0.07, 0.07, 1.4, 5), 0x7a4a2a, [0, 1.55, 1.2], null, [0, 0, i * 1.05]);
    add(b, rock(), 0x3f8c9c, [0, 2.9, 0.1], [0.6, 0.5, 0.55]); eyes(b, 2.95, 0.62, 0.23, 0.12, 0xff7a5c);
    p.claws = [-1, 1].map((s) => { const c = node(b, 1.65 * s, 1.7, 0.2); add(c, rock(), 0x3f8c9c, [0, 0, 0], 0.55); add(c, cyl(0.3, 0.5, 1.2, 7), 0x2c6f7c, [0.1 * s, -0.85, 0.25]); add(c, ball(), 0xff7a5c, [0.2 * s, 0.4, 0], [0.4, 0.25, 0.3]); return c; });
    p.legs = [-1, 1].map((s) => add(b, cyl(0.4, 0.5, 0.8, 7), 0x1c5a66, [0.7 * s, 0.4, 0])); },
  bell(b, p) { p.fly = 1; p.swing = node(b, 0, 3.6, 0); const w = p.swing; add(w, cyl(0.7, 1.05, 1.5, 12), 0xd99a3a, [0, -0.95, 0]); add(w, cyl(1.05, 1.55, 0.7, 12), 0xe8ae4a, [0, -2.0, 0]); add(w, cyl(1.6, 1.6, 0.16, 12), 0xffd58a, [0, -2.36, 0]); add(w, geo('Torus', 0.35, 0.12, 5, 9), 0x7a3a22, [0, 0.05, 0]);
    for (const [x, y, r] of [[0.3, -0.7, 0.4], [0.5, -1.1, -0.5], [0.42, -1.5, 0.4], [0.75, -1.9, -0.5]]) add(w, geo('Box', 0.09, 0.55, 0.12), 0xff4a22, [x, y, 1.0 + (-0.7 - y) * 0.32], null, [-0.25, 0, r], 1.4);
    eyes(w, -1.2, 1.0, 0.3, 0.15, 0xfff2b0); add(w, ball(), 0x7a3a22, [0, -2.65, 0], 0.42);
    p.claws = [-1, 1].map((s) => { const c = node(b, 2.0 * s, 1.8, 0.4); add(c, rock(), 0x8a3a2a, [0, 0, 0], [0.45, 0.5, 0.45]); for (let i = -1; i < 2; i++) add(c, cone(0.12, 0.5, 5), 0xffd58a, [i * 0.25, -0.45, 0.1], null, [Math.PI, 0, 0]); return c; }); },
};
function foeModel(kind) { const g = new THREE.Group(), p = {}; p.body = node(g); FOE_MODEL[kind](p.body, p); return { g, p }; }
function meshList(g) { const l = []; g.traverse((o) => { if (o.isMesh) l.push([o, o.material]); }); return l; }
function chestModel() {
  const g = new THREE.Group(); add(g, cyl(0.6, 0.5, 0.6, 8), 0x9b4a3a, [0, 0.32, 0], [1.2, 1, 0.9]); add(g, geo('Torus', 0.58, 0.07, 4, 8), 0xffd58a, [0, 0.6, 0], [1.2, 0.9, 1], [Math.PI / 2, 0, 0]);
  const lid = node(g, 0, 0.62, -0.5); add(lid, geo('Sphere', 0.6, 8, 4, 0, TAU, 0, Math.PI / 2), 0xb85a44, [0, 0, 0.5], [1.2, 0.75, 0.9]); add(lid, gem(), LIGHT, [0, 0.15, 1.03], 0.12, null, 1); return { g, lid };
}
