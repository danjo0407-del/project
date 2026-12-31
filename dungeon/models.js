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
  m.castShadow = !glow; m.userData.c = color; m.userData.w = glow || 0; parent.add(m); return m;
}
const node = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const ball = () => geo('Icosahedron', 1, 1), rock = () => geo('Dodecahedron', 1, 0), gem = () => geo('Octahedron', 1, 0);
const cyl = (t, b, h, n = 8) => geo('Cylinder', t, b, h, n);
const cone = (r, h, n = 8) => geo('Cone', r, h, n);

const LIGHT = 0xd8ff7a, HIP = 0.65;
function heroModel(eq) {
  const g = new THREE.Group(), body = node(g), p = { body }, W = (k) => [eq[k].type, eq[k].rar];
  p.legL = node(g, -0.17, HIP); p.legR = node(g, 0.17, HIP);
  for (const [l, q] of [[p.legL, -1], [p.legR, 1]]) { LEG[eq.legs.type](l, ...wearArgs(eq.legs.rar), q); BOOT[eq.feet.type](l, ...wearArgs(eq.feet.rar), q); }
  add(body, orb(), 0x3b2340, [0, 0.62, 0], [0.29, 0.15, 0.22]); CHEST[eq.chest.type](body, ...wearArgs(eq.chest.rar));
  add(body, geo('Torus', 0.23, 0.09, 6, 12), 0xff7a5c, [0, 1.26, 0], null, [Math.PI / 2, 0, 0]);
  p.scarf = node(body, 0, 1.25, -0.22); add(p.scarf, cone(0.16, 0.85, 4), 0xff7a5c, [0, -0.1, -0.32], [1, 1, 0.35], [-2.1, 0, 0]); add(p.scarf, cone(0.1, 0.55, 4), 0xe0553c, [0.12, -0.1, -0.24], [1, 1, 0.35], [-2.3, 0, 0.3]);
  const head = p.head = node(body, 0, 1.52, 0);
  add(head, orb(), 0xf6c9a4, [0, 0, 0.05], 0.3); add(head, ball(), 0xeeb48e, [0, -0.04, 0.35], [0.035, 0.03, 0.03]); HELM[eq.head.type](head, ...wearArgs(eq.head.rar));
  for (const s of [-1, 1]) { add(head, ball(), 0x2b1030, [0.11 * s, 0.01, 0.325], [0.042, 0.062, 0.03]); add(head, ball(), 0xffffff, [0.125 * s, 0.035, 0.352], 0.014, null, 1); add(head, ball(), 0xff9f8a, [0.18 * s, -0.08, 0.28], [0.045, 0.026, 0.02]); }
  p.armR = node(body, 0.38, 1.12, 0.05); sleeve(p.armR, ...W('chest'), 1);
  p.hand = node(p.armR, 0.06, -0.22, 0.42); add(p.hand, ball(), 0xf6c9a4, [0, 0, 0], 0.1);
  p.weapon = weaponModel(eq.weapon.type, eq.weapon.rar); p.weapon.rotation.x = 0.8; p.armR.rotation.order = 'YXZ'; p.hand.add(p.weapon);
  p.armL = node(body, -0.38, 1.12, 0.05); sleeve(p.armL, ...W('chest'), -1); add(p.armL, ball(), 0xf6c9a4, [-0.06, -0.24, 0.42], 0.1); p.armL.rotation.order = p.body.rotation.order = 'YXZ';
  if (eq.weapon.type === 'sickle') { const w = p.weaponL = weaponModel('sickle', eq.weapon.rar); w.position.set(-0.06, -0.22, 0.42); w.rotation.x = 1.15; p.armL.add(w); }
  p.bow = itemModel('bow', eq.bow.type, eq.bow.rar); p.bow.position.set(-0.06, -0.24, 0.46); p.bow.rotation.x = 1.2; p.bow.visible = false; p.armL.add(p.bow);
  // 등에 멘 등불
  add(body, cyl(0.035, 0.035, 1.5, 5), 0x6b3a2a, [-0.28, 1.5, -0.36], null, [0, 0, 0.2]);
  p.lamp = node(body, -0.62, 2.0, -0.36); add(p.lamp, gem(), LIGHT, [0, -0.1, 0], [0.14, 0.2, 0.14], null, 1.4);
  add(p.lamp, cone(0.22, 0.18, 6), 0x4a2a30, [0, 0.14, 0]); add(p.lamp, cyl(0.17, 0.13, 0.07, 6), 0x4a2a30, [0, -0.32, 0]);
  bake(g); g.scale.setScalar(1.12);
  return { g, p };
}
function meshList(g) { const l = []; g.traverse((o) => { if (o.isMesh) l.push([o, o.material]); }); return l; }
function chestModel() {
  const g = new THREE.Group(); add(g, cyl(0.6, 0.5, 0.6, 8), 0x9b4a3a, [0, 0.32, 0], [1.2, 1, 0.9]); add(g, geo('Torus', 0.58, 0.07, 4, 8), 0xffd58a, [0, 0.6, 0], [1.2, 0.9, 1], [Math.PI / 2, 0, 0]);
  const lid = node(g, 0, 0.62, -0.5); add(lid, geo('Sphere', 0.6, 8, 4, 0, TAU, 0, Math.PI / 2), 0xb85a44, [0, 0, 0.5], [1.2, 0.75, 0.9]); add(lid, gem(), LIGHT, [0, 0.15, 1.03], 0.12, null, 1); return { g, lid };
}
