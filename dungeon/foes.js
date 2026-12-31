'use strict';
// 캐릭터 전용 재질(가장자리 빛 + 발밑 음영 + 결)과 몬스터 모델.
// bake() 는 같은 관절에 붙은 조각들을 하나로 합쳐, 조각이 많아도 그리는 비용이 늘지 않게 합니다.
function skinMat(ground, rough) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: rough }); if (ground) m.defines.GROUND = 1;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow; varying float vWy; varying vec3 vLp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow; vWy = (modelMatrix * vec4(position, 1.0)).y; vLp = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; varying float vWy; varying vec3 vLp;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= 1.0 + 0.07 * sin(vLp.x * 17.0 + sin(vLp.z * 13.0) * 1.7) * sin(vLp.y * 19.0 + sin(vLp.x * 11.0) * 1.5);
        #ifdef GROUND
          diffuseColor.rgb *= mix(0.5, 0.94, smoothstep(0.0, 1.6, vWy));
        #endif
        diffuseColor.rgb *= 1.0 - 0.85 * step(0.79, vGlow);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6);
        totalEmissiveRadiance += vColor * min(vGlow, 1.0) + (vColor * 0.6 + 0.1) * rim * 0.75 * (1.0 - min(vGlow, 1.0));`);
  };
  return m;
}
const SKIN = skinMat(true, 0.75), GEAR = skinMat(false, 0.5), bakeC = new THREE.Color(), UNIT = new THREE.Matrix4();
function bakeGeo(ms, own) {
  const pos = [], nor = [], col = [], glo = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const m of ms) {
    m.updateMatrix(); const M = own ? UNIT : m.matrix, g = m.geometry, P = g.attributes.position, N = g.attributes.normal, ix = g.index, n = ix ? ix.count : P.count; nm.getNormalMatrix(M); bakeC.setHex(m.userData.c);
    for (let i = 0; i < n; i++) { const k = ix ? ix.getX(i) : i; v.fromBufferAttribute(P, k).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(bakeC.r, bakeC.g, bakeC.b); glo.push(m.userData.w); }
  }
  const o = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['glow', glo, 1]]) o.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return o;
}
function bake(root, mt = SKIN, keep = new Set()) {
  const nodes = []; root.traverse((o) => { if (!o.isMesh) nodes.push(o); });
  for (const n of nodes) {
    const ms = n.children.filter((c) => c.isMesh && !c.userData.b), go = ms.filter((c) => !keep.has(c));
    for (const m of ms) if (keep.has(m)) { m.geometry = bakeGeo([m], true); m.material = mt; m.userData.b = 1; }
    if (go.length) { const M = new THREE.Mesh(bakeGeo(go), mt); M.castShadow = true; M.userData.b = 1; n.remove(...go); n.add(M); }
  }
  return root;
}

const orb = () => geo('Icosahedron', 1, 2), INK = 0x1c0a1e, IVORY = 0xfff2d8;
const ring = (n, f, off = 0) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + off; f(Math.sin(a), Math.cos(a), i, a); } };
// 눈: 테두리, 빛나는 홍채, 동공, 반짝임, 찌푸린 눈썹
function stare(p, b, y, z, gap, r, iris, brow, mad = 0.45) {
  p.eyes = p.eyes || []; for (const s of [-1, 1]) { const n = node(b, gap * s, y, z); n.rotation.y = 0.25 * s; p.eyes.push(n);
    add(n, ball(), INK, [0, 0, -r * 0.2], [r * 1.4, r * 1.55, r * 0.6]); add(n, ball(), iris, [0, 0, 0], [r, r * 1.2, r * 0.62], null, 1); add(n, ball(), INK, [-r * 0.15 * s, 0, r * 0.45], [r * 0.36, r * 0.8, r * 0.28]); add(n, ball(), 0xffffff, [r * 0.3, r * 0.5, r * 0.58], r * 0.22, null, 1);
    add(n, geo('Box', 1, 1, 1), brow, [0, r * 1.35, r * 0.25], [r * 2.6, r * 0.7, r * 1.1], [0, 0, mad * s]); }
}
function maw(b, y, z, w, h, n, tooth = IVORY) {
  add(b, ball(), INK, [0, y, z], [w, h, 0.09]); add(b, ball(), 0xc23a58, [0, y - h * 0.45, z + 0.04], [w * 0.55, h * 0.4, 0.07]);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * 1.5 * w, k = Math.sqrt(1 - (x / w) ** 2) * h; add(b, cone(w / n * 0.8, h * 0.75, 4), tooth, [x, y + k * 0.75, z + 0.07], null, [Math.PI, 0, 0]); if (i % 2) add(b, cone(w / n * 0.65, h * 0.55, 4), tooth, [x, y - k * 0.75, z + 0.07]); }
}
const sway = (p, o, ax, amp, sp, ph = 0) => { (p.sway = p.sway || []).push({ o, ax, amp, sp, ph, base: o.rotation[ax] }); return o; };
const spin = (p, o) => { (p.spin = p.spin || []).push(o); return o; };
function limb(b, x, y, z, s, c, c2, k = 1) { // 두 마디 다리
  const n = node(b, x, y, z); add(n, cyl(0.05 * k, 0.075 * k, 0.42 * k, 5), c, [0.16 * s * k, 0.06 * k, 0], null, [0, 0, -1.1 * s]); add(n, ball(), c2, [0.35 * s * k, 0.15 * k, 0], 0.075 * k); add(n, cone(0.065 * k, 0.55 * k, 5), c, [0.44 * s * k, -0.12 * k, 0], null, [0, 0, Math.PI + 0.3 * s]); return n;
}
const FOE_MODEL = {
  blob(b, p) {
    const c = 0x4632a0, d = 0x2b1d6e, hi = 0x7d68e0; add(b, orb(), c, [0, 0.52, 0], [0.62, 0.55, 0.62]); add(b, orb(), hi, [0, 0.36, 0.17], [0.44, 0.32, 0.48]); ring(9, (x, z, i) => add(b, ball(), d, [x * 0.52, 0.1, z * 0.52], [0.17 + (i % 3) * 0.04, 0.11, 0.17]));
    for (const [x, y, z, r] of [[-0.28, 0.93, 0.2, 0.1], [-0.42, 0.78, 0.22, 0.05], [0.34, 0.86, -0.2, 0.07]]) add(b, ball(), 0xcfc4ff, [x, y, z], r, null, 0.7);
    const t = sway(p, node(b, 0, 0.98, -0.05), 'x', 0.22, 5); add(t, cone(0.26, 0.42, 8), c, [0, 0.12, 0], null, [-0.2, 0, 0]); add(t, cone(0.12, 0.4, 7), c, [0, 0.38, -0.16], null, [-0.9, 0, 0]); add(t, ball(), 0x8ff0ff, [0, 0.46, -0.36], [0.09, 0.12, 0.09], null, 1);
    for (const s of [-1, 1]) { const a = sway(p, node(b, 0.55 * s, 0.5, 0.12), 'z', 0.35, 7, s); add(a, ball(), c, [0.1 * s, 0, 0.05], [0.17, 0.12, 0.14]); add(a, cone(0.05, 0.16, 4), IVORY, [0.24 * s, 0, 0.1], null, [0.5, 0, -1.4 * s]); }
    stare(p, b, 0.72, 0.53, 0.2, 0.105, 0xffe27a, d); maw(b, 0.42, 0.62, 0.25, 0.11, 5);
  },
  beetle(b, p) {
    const c = 0xe0602c, d = 0xa33a1c, k = 0x4a1c28, g = 0xffc463; add(b, orb(), k, [0, 0.42, -0.1], [0.62, 0.3, 0.8]);
    for (const s of [-1, 1]) { const w = sway(p, node(b, 0, 0.62, -0.05), 'z', 0.05, 9, s); w.rotation.z = -0.1 * s; p.sway[p.sway.length - 1].base = w.rotation.z; add(w, orb(), c, [0.27 * s, 0.03, -0.12], [0.44, 0.44, 0.82]); for (let i = 0; i < 4; i++) add(w, ball(), i % 2 ? d : g, [(0.42 + (i % 2) * 0.12) * s, 0.36 - i * 0.03, 0.28 - i * 0.28], [0.11, 0.06, 0.12]); for (let i = 0; i < 4; i++) add(w, cone(0.055, 0.22, 5), g, [0.66 * s, 0.1, 0.35 - i * 0.28], null, [0, 0, -1.3 * s]); }
    for (let i = 0; i < 5; i++) add(b, cone(0.075, 0.3 - Math.abs(i - 1.5) * 0.03, 5), g, [0, 1.08 - Math.abs(i - 1.5) * 0.07, 0.42 - i * 0.26], null, [-0.5, 0, 0]);
    add(b, orb(), d, [0, 0.62, 0.52], [0.5, 0.36, 0.24]); add(b, geo('Torus', 0.4, 0.05, 5, 12), g, [0, 0.6, 0.62], [1.1, 0.85, 1]); add(b, orb(), k, [0, 0.52, 0.8], [0.34, 0.3, 0.3]);
    add(b, cyl(0.1, 0.16, 0.34, 7), k, [0, 0.8, 0.98], null, [0.9, 0, 0]); add(b, cyl(0.06, 0.1, 0.36, 7), IVORY, [0, 0.98, 1.2], null, [0.75, 0, 0]); add(b, cone(0.07, 0.42, 6), IVORY, [0, 1.24, 1.36], null, [0.25, 0, 0]); add(b, geo('Torus', 0.1, 0.03, 4, 9), g, [0, 0.89, 1.08], null, [-0.7, 0, 0]);
    for (const s of [-1, 1]) { const m = sway(p, node(b, 0.13 * s, 0.36, 1.0), 'y', 0.3, 8, s > 0 ? Math.PI : 0); add(m, cone(0.07, 0.34, 5), IVORY, [0.06 * s, 0, 0.15], null, [1.5, 0, 0.35 * s]); }
    stare(p, b, 0.6, 1.0, 0.21, 0.085, 0x9dff6a, k); p.legs = [-1, 1].flatMap((s) => [-0.5, 0, 0.45].map((z) => limb(b, 0.46 * s, 0.38, z, s, k, g, 0.95)));
  },
  candle(b, p) {
    const c = 0x8c3a5c, d = 0x5a2240, w = 0xffeccd, g = 0xffc46a; add(b, cyl(0.26, 0.52, 1.05, 11), c, [0, 0.56, 0]); ring(8, (x, z, i) => add(b, cone(0.11, 0.85, 4), i % 2 ? d : c, [x * 0.42, 0.42, z * 0.42], null, [-z * 0.22, 0, x * 0.22])); add(b, cyl(0.55, 0.57, 0.09, 11), g, [0, 0.07, 0]);
    add(b, geo('Torus', 0.33, 0.045, 5, 12), g, [0, 0.8, 0], null, [Math.PI / 2, 0, 0]); add(b, geo('Box', 0.15, 0.5, 0.04), g, [0, 0.52, 0.42], null, [-0.25, 0, 0]); add(b, gem(), 0xff7a3c, [0, 0.8, 0.36], [0.08, 0.11, 0.06], null, 1); add(b, cyl(0.2, 0.46, 0.3, 10), d, [0, 1.12, 0]);
    add(b, cyl(0.27, 0.3, 0.62, 10), w, [0, 1.46, 0]); add(b, geo('Torus', 0.25, 0.06, 5, 11), w, [0, 1.76, 0], null, [Math.PI / 2, 0, 0]); ring(9, (x, z, i) => { const h = 0.12 + (i * 7 % 5) * 0.05; add(b, ball(), 0xfff8e6, [x * 0.29, 1.74 - h * 0.7, z * 0.29], [0.06, h, 0.05]); }); add(b, cyl(0.2, 0.2, 0.03, 10), 0xffb84a, [0, 1.77, 0], null, null, 0.9);
    p.flame = add(b, gem(), 0xffa53a, [0, 2.02, 0], [0.13, 0.27, 0.13], null, 1); add(b, cone(0.06, 0.2, 5), 0xfff6c0, [0, 1.95, 0.1], null, null, 1); stare(p, b, 1.5, 0.27, 0.12, 0.065, 0xff6a2c, d, 0.35); maw(b, 1.31, 0.29, 0.1, 0.05, 4);
    for (const s of [-1, 1]) { add(b, cyl(0.09, 0.16, 0.5, 7), c, [0.36 * s, 0.95, 0.14], null, [-0.8, 0, 0.7 * s]); add(b, ball(), w, [0.47 * s, 0.8, 0.32], 0.08); }
    add(b, cyl(0.035, 0.04, 1.85, 6), 0x6b3a2a, [0.5, 0.95, 0.34]); add(b, geo('Torus', 0.17, 0.035, 5, 11, 4.4), g, [0.5, 1.95, 0.34], null, [0, 0, -0.6]); const cs = sway(p, node(b, 0.62, 1.83, 0.34), 'z', 0.35, 3); add(cs, cyl(0.012, 0.012, 0.22, 3), g, [0, -0.1, 0]); add(cs, gem(), 0xff8f3a, [0, -0.28, 0], [0.09, 0.12, 0.09], null, 1); add(cs, cone(0.12, 0.09, 6), g, [0, -0.17, 0]); add(cs, cyl(0.09, 0.05, 0.05, 6), g, [0, -0.4, 0]);
  },
  spore(b, p) {
    const st = 0xf0dcc0, c = 0x2fa593, d = 0x1f7468, k = 0xff8fb0; add(b, cyl(0.34, 0.48, 0.66, 10), st, [0, 0.36, 0]); ring(6, (x, z) => add(b, cone(0.12, 0.42, 5), 0xd9bf9c, [x * 0.48, 0.12, z * 0.48], null, [z * 1.2, 0, -x * 1.2]));
    add(b, cyl(0.76, 0.4, 0.2, 14), 0xffd9c0, [0, 0.76, 0]); ring(14, (x, z, i, a) => add(b, geo('Box', 0.03, 0.16, 0.36), 0xd99a90, [x * 0.55, 0.75, z * 0.55], null, [0, a, 0])); add(b, orb(), c, [0, 0.93, 0], [0.86, 0.46, 0.86]); add(b, geo('Torus', 0.82, 0.055, 5, 16), d, [0, 0.88, 0], null, [Math.PI / 2, 0, 0]);
    ring(7, (x, z, i) => { add(b, ball(), 0xd4ffe8, [x * 0.62, 1.18, z * 0.62], [0.12 + (i % 2) * 0.05, 0.06, 0.12 + (i % 2) * 0.05], null, 0.6); add(b, ball(), 0x8ff0d0, [x * 0.8 + 0.05, 1.0, z * 0.8], [0.06, 0.05, 0.06], null, 0.6); });
    add(b, cyl(0.27, 0.36, 0.42, 10), k, [0, 1.42, 0]); add(b, geo('Torus', 0.29, 0.075, 6, 12), 0xffb8cc, [0, 1.64, 0], null, [Math.PI / 2, 0, 0]); add(b, cyl(0.23, 0.23, 0.02, 10), 0x7dffd0, [0, 1.66, 0], null, null, 1); for (const y of [1.32, 1.48]) add(b, geo('Torus', 0.32, 0.03, 4, 12), 0xc2557a, [0, y, 0], null, [Math.PI / 2, 0, 0]);
    for (const [x, z, h] of [[0.62, -0.32, 0.4], [-0.66, 0.1, 0.32]]) { const m = sway(p, node(b, x, 0.02, z), 'z', 0.12, 4, x); add(m, cyl(0.05, 0.07, h, 6), st, [0, h / 2, 0]); add(m, cone(0.17, 0.17, 8), k, [0, h + 0.04, 0]); }
    stare(p, b, 0.52, 0.42, 0.16, 0.08, 0xffc04a, 0xb08a70); maw(b, 0.28, 0.47, 0.17, 0.07, 4);
  },
  crab(b, p) {
    const pot = 0xb8643c, d = 0x7d3d26, sh = 0xe0455a, tl = 0x3f9cac; add(b, cyl(0.56, 0.86, 0.75, 12), pot, [0, 1.25, -0.15]); add(b, cyl(0.86, 0.66, 0.45, 12), pot, [0, 0.68, -0.15]); add(b, cyl(0.7, 0.58, 0.16, 12), 0xe89a5c, [0, 1.68, -0.15]); add(b, cyl(0.58, 0.58, 0.03, 12), INK, [0, 1.77, -0.15]);
    for (const [y, r, c] of [[0.92, 0.87, tl], [1.12, 0.79, 0xffd08a], [1.45, 0.64, tl]]) add(b, geo('Torus', r, 0.05, 5, 16), c, [0, y, -0.15], null, [Math.PI / 2, 0, 0]); ring(12, (x, z) => add(b, gem(), 0xffd08a, [x * 0.76, 1.28, z * 0.76 - 0.15], [0.08, 0.1, 0.08]));
    for (const [x, y, r] of [[0.3, 1.35, 0.5], [0.42, 1.12, -0.6], [0.3, 0.92, 0.5]]) add(b, geo('Box', 0.05, 0.27, 0.1), 0xffa04a, [x, y, 0.5 + (1.35 - y) * 0.18], null, [-0.3, 0, r], 1); for (const [x, z, h] of [[0.15, -0.3, 0.5], [-0.2, -0.05, 0.4], [0.25, 0.05, 0.32]]) add(b, cone(0.12, h, 5), 0x5fd0a0, [x, 1.8 + h / 2, z - 0.1], null, [0, 0, -x]);
    add(b, orb(), sh, [0, 0.46, 0.32], [0.76, 0.32, 0.6]); add(b, ball(), 0xffb0a0, [0, 0.36, 0.52], [0.52, 0.2, 0.42]); for (let i = 0; i < 5; i++) add(b, cone(0.06, 0.18, 5), IVORY, [(i - 2) * 0.24, 0.68, 0.7 - Math.abs(i - 2) * 0.08], null, [0.4, 0, 0]);
    for (const s of [-1, 1]) add(b, cyl(0.05, 0.07, 0.3, 6), sh, [0.23 * s, 0.76, 0.8]); stare(p, b, 0.95, 0.83, 0.23, 0.11, 0xfff07a, 0x9c2438); maw(b, 0.44, 0.9, 0.22, 0.08, 5);
    p.claws = [-1, 1].map((s) => { const c = node(b, 0.82 * s, 0.58, 0.45); add(c, cyl(0.12, 0.15, 0.4, 7), sh, [0.05 * s, 0, 0.12], null, [1.4, 0, 0]); add(c, orb(), sh, [0.08 * s, 0.05, 0.5], [0.33, 0.3, 0.4]); add(c, cone(0.17, 0.62, 6), 0xff7a7a, [0.2 * s, 0.1, 1.0], null, [1.55, 0, 0.28 * s]); add(c, cone(0.11, 0.48, 6), IVORY, [-0.09 * s, 0.02, 0.94], null, [1.55, 0, -0.25 * s]); for (let i = 0; i < 3; i++) add(c, cone(0.06, 0.17, 5), IVORY, [0.2 * s, 0.32, 0.35 + i * 0.17], null, [0.2, 0, -0.4 * s]); return c; });
    p.legs = [-1, 1].flatMap((s) => [-0.55, -0.15, 0.22].map((z) => limb(b, 0.55 * s, 0.4, z, s, sh, IVORY, 1.15)));
  },
  wisp(b, p) {
    p.fly = 1; add(b, ball(), 0x4a1c24, [0, 0.6, 0], [0.26, 0.24, 0.24]); ring(5, (x, z, i) => add(b, rock(), i % 2 ? 0x6a2a2a : 0x36141c, [x * 0.2, 0.47, z * 0.2], 0.12)); for (const [r, h, y, c, z] of [[0.27, 0.62, 0.92, 0xff5a24, -0.08], [0.19, 0.5, 0.94, 0xffa53a, -0.02], [0.11, 0.34, 0.9, 0xfff2a0, 0.06]]) add(b, cone(r, h, 7), c, [0, y, z], null, [-0.18, 0, 0], 1);
    ring(5, (x, z, i) => { const f = sway(p, node(b, x * 0.2, 0.66, z * 0.2 - 0.03), 'x', 0.3, 11, i * 2); add(f, cone(0.09, 0.4, 5), i % 2 ? 0xff7a2c : 0xffc04a, [0, 0.2, 0], null, [z * 0.3 - 0.2, 0, -x * 0.4], 1); });
    const o = spin(p, node(b, 0, 0.55, 0)); ring(3, (x, z) => add(o, gem(), 0xffd84a, [x * 0.45, 0, z * 0.45], [0.05, 0.09, 0.05], null, 1)); stare(p, b, 0.66, 0.23, 0.105, 0.065, 0xfff8c0, 0x36141c, 0.55); maw(b, 0.52, 0.24, 0.12, 0.05, 4, 0xffd84a);
  },
  urchin(b, p) {
    add(b, orb(), 0x6a7a34, [0, 0.62, -0.06], 0.5); add(b, orb(), 0x7a4426, [0, 0.6, 0.1], [0.42, 0.42, 0.42]); add(b, ball(), 0xb87a48, [0, 0.47, 0.36], [0.24, 0.17, 0.16]); const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < 70; i++) { const y = 1 - (i + 0.5) / 35, r = Math.sqrt(1 - y * y), a = i * 2.4, v = new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r); if (v.z > 0.62 || v.y < -0.8) continue; const L = i % 3 ? 0.36 : 0.56, m = add(b, cone(0.055, L, 4), [0xf0f0a0, 0xa8c85a, 0x86a844][i % 3], [v.x * (0.46 + L / 2), 0.62 + v.y * (0.46 + L / 2), v.z * (0.46 + L / 2) - 0.06]); m.quaternion.setFromUnitVectors(up, v); }
    ring(14, (x, y) => add(b, cone(0.07, 0.24, 4), 0xc8dc74, [x * 0.43, 0.62 + y * 0.43, 0.28], null, [0.9 * y, 0, -Math.atan2(x, y)])); for (const s of [-1, 1]) add(b, ball(), 0x5a3020, [0.22 * s, 0.09, 0.18], [0.14, 0.1, 0.2]); stare(p, b, 0.7, 0.48, 0.17, 0.095, 0xffb03a, 0x4a2614); maw(b, 0.47, 0.5, 0.18, 0.07, 5);
  },
  mantis(b, p) {
    const c = 0xf4ead8, d = 0xcdbb9c, k = 0xd8455e, k2 = 0x8c2440; add(b, cone(0.24, 0.8, 6), c, [0, 1.02, 0], null, [0.2, 0, 0]); add(b, cyl(0.2, 0.12, 0.35, 6), c, [0, 1.36, 0.08], null, [0.2, 0, 0]); for (let i = 0; i < 4; i++) add(b, gem(), i % 2 ? d : c, [0, 0.74 - i * 0.04, -0.22 - i * 0.24], [0.27 - i * 0.045, 0.23 - i * 0.04, 0.24], [-0.2, 0, 0]); add(b, cone(0.05, 0.35, 4), k, [0, 0.62, -1.2], null, [-1.7, 0, 0]);
    for (const s of [-1, 1]) { const w = sway(p, node(b, 0.1 * s, 1.1, -0.12), 'z', 0.12, 13, s > 0 ? 0 : Math.PI); add(w, gem(), 0xffc4c0, [0.2 * s, -0.12, -0.45], [0.2, 0.04, 0.62], [-0.35, 0.3 * s, 0.5 * s], 0.15); add(w, gem(), k, [0.24 * s, -0.07, -0.55], [0.07, 0.045, 0.3], [-0.35, 0.3 * s, 0.5 * s]); }
    ring(6, (x, z) => add(b, cone(0.1, 0.32, 3), k, [x * 0.17, 1.46, 0.08 + z * 0.17], [1, 1, 0.4], [z * 1.9, 0, -x * 1.9])); add(b, gem(), c, [0, 1.68, 0.16], [0.33, 0.2, 0.22]); add(b, cone(0.12, 0.25, 4), c, [0, 1.52, 0.26], null, [2.7, 0, 0]); add(b, gem(), k, [0, 1.82, 0.24], [0.07, 0.13, 0.05]);
    for (const s of [-1, 1]) { const a = sway(p, node(b, 0.1 * s, 1.82, 0.16), 'x', 0.2, 6, s); add(a, cone(0.02, 0.5, 3), k2, [0.09 * s, 0.22, 0], null, [0.1, 0, -0.45 * s]); add(a, gem(), k, [0.2 * s, 0.46, 0.02], 0.05); } stare(p, b, 1.72, 0.29, 0.18, 0.095, 0xff4a6a, k2, 0.6);
    p.claws = [-1, 1].map((s) => { const c1 = node(b, 0.26 * s, 1.25, 0.1); add(c1, cyl(0.055, 0.08, 0.5, 5), c, [0.06 * s, 0, 0.24], null, [1.3, 0, 0]); add(c1, ball(), k, [0.08 * s, 0.04, 0.48], 0.09); add(c1, cone(0.14, 1.15, 4), k, [0.09 * s, -0.18, 0.86], [0.35, 1, 1], [2.25, 0, 0], 0.2); add(c1, cone(0.08, 1.02, 4), IVORY, [0.09 * s, -0.24, 0.8], [0.4, 1, 1], [2.25, 0, 0], 0.3); for (let i = 0; i < 4; i++) add(c1, cone(0.04, 0.14, 3), IVORY, [0.09 * s, -0.12 - i * 0.12, 0.55 + i * 0.13], null, [3.4, 0, 0]); return c1; });
    p.legs = [-1, 1].flatMap((s) => [-0.55, -0.1].map((z) => limb(b, 0.12 * s, 0.62, z, s, d, k, 1.25)));
  },
  moth(b, p) {
    p.fly = 1; const f = 0xf6e6c4, k = 0x7d3350, g = 0xffc46a; for (let i = 0; i < 4; i++) add(b, orb(), i % 2 ? k : f, [0, 1.32 - i * 0.16, -0.05 - i * 0.07], [0.32 - i * 0.05, 0.16, 0.3 - i * 0.05]); add(b, cone(0.1, 0.25, 6), g, [0, 0.72, -0.3], null, [2.7, 0, 0]); ring(10, (x, z, i) => add(b, ball(), i % 2 ? 0xffffff : f, [x * 0.24, 1.55, z * 0.22], [0.13, 0.15, 0.13]));
    add(b, orb(), k, [0, 1.82, 0.06], [0.27, 0.25, 0.25]); add(b, ball(), f, [0, 1.98, 0], [0.18, 0.12, 0.18]); stare(p, b, 1.84, 0.29, 0.13, 0.085, 0xffe27a, 0x4a1a30, 0.3);
    for (const s of [-1, 1]) { const a = sway(p, node(b, 0.1 * s, 2.02, 0.1), 'z', 0.15, 5, s); add(a, cone(0.025, 0.5, 4), f, [0.1 * s, 0.22, 0.03], null, [0.1, 0, -0.45 * s]); for (let i = 0; i < 4; i++) add(a, cone(0.025, 0.18 - i * 0.025, 3), g, [(0.12 + i * 0.045) * s, 0.12 + i * 0.09, 0.02], null, [0, 0, -1.6 * s]); }
    add(b, cyl(0.33, 0.33, 0.3, 12), 0xe0455a, [0, 1.12, 0.45]); for (const y of [0.98, 1.26]) add(b, geo('Torus', 0.335, 0.035, 5, 14), g, [0, y, 0.45], null, [Math.PI / 2, 0, 0]); add(b, cyl(0.31, 0.31, 0.03, 12), IVORY, [0, 1.29, 0.45]); ring(8, (x, z) => add(b, gem(), g, [x * 0.34, 1.12, 0.45 + z * 0.34], [0.045, 0.1, 0.045]));
    for (const s of [-1, 1]) { const a = sway(p, node(b, 0.28 * s, 1.5, 0.15), 'x', 0.5, 9, s > 0 ? 0 : Math.PI); add(a, cyl(0.035, 0.045, 0.36, 5), k, [0.04 * s, -0.05, 0.16], null, [1.3, 0, 0]); add(a, cyl(0.02, 0.02, 0.4, 5), 0x8a5a3a, [-0.02 * s, 0.05, 0.42], null, [1.0, 0, 0.3 * s]); add(a, ball(), IVORY, [-0.07 * s, 0.13, 0.6], 0.06); }
    p.wings = [-1, 1].map((s) => { const w = node(b, 0.2 * s, 1.5, -0.12); const q = (c, x, y, z, a, h, gl) => add(w, orb(), c, [x * s, y, z], [a, h, 0.035], [0, 0, 0.35 * s], gl); q(0xb8603a, 0.62, 0.2, 0, 0.64, 0.44); q(g, 0.58, 0.2, 0.02, 0.54, 0.35); q(0xb8603a, 0.48, -0.36, -0.02, 0.42, 0.34); q(0xf09a5a, 0.46, -0.35, 0, 0.33, 0.26); q(INK, 0.72, 0.26, 0.05, 0.17, 0.17); q(0x8ff0ff, 0.72, 0.26, 0.075, 0.1, 0.1, 1); q(IVORY, 0.52, -0.38, 0.03, 0.1, 0.1, 0.6); for (let i = 0; i < 4; i++) add(w, cone(0.05, 0.2, 4), g, [(1.12 - i * 0.05) * s, 0.5 - i * 0.2, 0], [1, 1, 0.4], [0, 0, (-1.0 - i * 0.25) * s]); return w; });
  },
  morel(b, p) {
    const st = 0xf0dcc0, c = 0xa8527f, d = 0x5a2350, pk = 0xff8fb0, tq = 0x7dffd8; add(b, cyl(0.72, 1.2, 1.7, 14), st, [0, 0.85, 0]); ring(12, (x, z, i) => add(b, cone(0.22, 1.5, 5), i % 2 ? 0xe0c4a4 : st, [x * 0.98, 0.7, z * 0.98], null, [-z * 0.2, 0, x * 0.2])); ring(9, (x, z) => add(b, cone(0.2, 0.8, 5), 0xc9a688, [x * 1.25, 0.14, z * 1.25], null, [z * 1.35, 0, -x * 1.35]));
    ring(18, (x, z, i) => add(b, ball(), i % 2 ? pk : 0xffc0d4, [x * 1.08, 1.66 - (i % 2) * 0.1, z * 1.08], [0.24, 0.16, 0.24])); add(b, geo('Torus', 0.95, 0.12, 6, 18), 0xffd98a, [0, 1.84, 0], null, [Math.PI / 2, 0, 0]);
    add(b, geo('Icosahedron', 1, 2), c, [0, 2.95, 0], [1.22, 1.5, 1.22]); for (let i = 0; i < 46; i++) { const y = -0.82 + i * 0.037, a = i * 2.4, r = Math.sqrt(1 - y * y), k = 0.2 - Math.abs(y) * 0.05; add(b, ball(), d, [Math.sin(a) * r * 1.2, 2.95 + y * 1.48, Math.cos(a) * r * 1.2], k); if (i % 3 === 0) add(b, ball(), tq, [Math.sin(a) * r * 1.33, 2.95 + y * 1.62, Math.cos(a) * r * 1.33], k * 0.45, null, 1); }
    ring(9, (x, z, i) => { add(b, cone(0.13, i % 2 ? 0.6 : 0.95, 5), 0xffd24a, [x * 0.55, 4.45 + (i % 2 ? 0 : 0.14), z * 0.55], null, [z * 0.3, 0, -x * 0.3], 0.25); add(b, gem(), i % 2 ? pk : tq, [x * 0.6, 4.24, z * 0.6], [0.09, 0.12, 0.09], null, 1); }); add(b, geo('Torus', 0.55, 0.09, 6, 16), 0xffd24a, [0, 4.2, 0], null, [Math.PI / 2, 0, 0], 0.2);
    stare(p, b, 1.3, 0.92, 0.36, 0.19, 0xffe27a, d, 0.5); maw(b, 0.8, 1.08, 0.42, 0.18, 7);
    for (const s of [-1, 1]) { const a = sway(p, node(b, 0.95 * s, 1.35, 0.2), 'x', 0.25, 2.4, s); add(a, cyl(0.12, 0.2, 0.9, 7), st, [0.26 * s, -0.2, 0.2], null, [-0.6, 0, 0.9 * s]); add(a, ball(), pk, [0.55 * s, -0.44, 0.5], 0.2); for (let i = -1; i < 2; i++) add(a, cone(0.06, 0.34, 5), d, [0.6 * s + i * 0.1, -0.52, 0.74], null, [1.6, 0, -i * 0.3]); }
    ring(4, (x, z, i) => { const m = sway(p, node(b, x * 1.5, 0, z * 1.5), 'z', 0.1, 3, i); add(m, cyl(0.07, 0.1, 0.5, 6), st, [0, 0.25, 0]); add(m, cone(0.24, 0.26, 8), i % 2 ? tq : pk, [0, 0.56, 0], null, null, i % 2 ? 0.5 : 0); }, 0.8); const o = spin(p, node(b, 0, 2.6, 0)); ring(8, (x, z, i) => add(o, ball(), tq, [x * 1.75, Math.sin(i * 2) * 0.7, z * 1.75], 0.06, null, 1));
  },
  gate(b, p) {
    const c = 0x2c7888, d = 0x1c5262, l = 0x54a8b4, w = 0x7a4a2a, g = 0xe8a24a, cr = 0xff7a5c; add(b, geo('Dodecahedron', 1, 1), c, [0, 1.6, -0.1], [1.45, 1.2, 1.2]); for (const s of [-1, 1]) { add(b, rock(), l, [1.15 * s, 2.4, -0.1], [0.62, 0.45, 0.6]); for (let i = 0; i < 4; i++) add(b, cone(0.09, 0.55 - i * 0.07, 5), cr, [(0.95 + i * 0.17) * s, 2.95 - i * 0.05, -0.2 + (i % 2) * 0.3], null, [0, 0, (-0.1 - i * 0.2) * s]); }
    add(b, cyl(1.08, 1.08, 0.3, 16), d, [0, 1.55, 1.0], null, [Math.PI / 2, 0, 0]); add(b, geo('Torus', 1.05, 0.13, 6, 18), g, [0, 1.55, 1.14]); ring(12, (x, y) => add(b, ball(), 0xffd98a, [x * 1.05, 1.55 + y * 1.05, 1.27], 0.07)); for (let i = -2; i < 3; i++) add(b, geo('Box', 0.3, 1.85 - Math.abs(i) * 0.35, 0.08), i % 2 ? 0x8a5a34 : w, [i * 0.34, 1.55, 1.17]);
    p.wheel = node(b, 0, 1.55, 1.32); add(p.wheel, geo('Torus', 0.62, 0.09, 6, 16), g, [0, 0, 0]); for (let i = 0; i < 4; i++) add(p.wheel, cyl(0.05, 0.05, 1.55, 6), g, [0, 0, 0], null, [0, 0, i * 0.785]); add(p.wheel, gem(), 0x7df0ff, [0, 0, 0.08], [0.18, 0.18, 0.14], null, 1); ring(8, (x, y) => add(p.wheel, ball(), 0xffd98a, [x * 0.78, y * 0.78, 0], 0.08));
    add(b, geo('Dodecahedron', 1, 1), l, [0, 2.95, 0.15], [0.62, 0.5, 0.52]); add(b, geo('Box', 1.1, 0.18, 0.35), d, [0, 3.2, 0.5], null, [0.15, 0, 0]); for (const s of [-1, 1]) { add(b, cone(0.13, 0.7, 6), IVORY, [0.55 * s, 3.4, 0.1], null, [0, 0, -0.7 * s]); add(b, geo('Box', 0.06, 0.4, 0.06), 0x7df0ff, [0.62 * s, 2.35, 0.95], null, [0, 0, 0.5 * s], 1); } stare(p, b, 2.98, 0.6, 0.23, 0.14, cr, d, 0.4); maw(b, 2.68, 0.62, 0.3, 0.11, 6);
    ring(10, (x, z, i) => add(b, ball(), i % 2 ? 0x5fc08a : 0x3f9a70, [x * 1.1, 2.45 + (i % 3) * 0.1, z * 0.75 - 0.35], [0.28, 0.12, 0.25]));
    p.claws = [-1, 1].map((s) => { const a = node(b, 1.65 * s, 2.0, 0.2); add(a, rock(), l, [0, 0, 0], 0.5); add(a, geo('Torus', 0.42, 0.08, 5, 12), g, [0.05 * s, -0.28, 0.08], null, [1.3, 0, 0]); add(a, cyl(0.28, 0.42, 0.9, 9), c, [0.1 * s, -0.75, 0.22]); add(a, geo('Torus', 0.4, 0.06, 5, 12), cr, [0.1 * s, -1.05, 0.22], null, [1.57, 0, 0]); add(a, geo('Dodecahedron', 1, 0), d, [0.1 * s, -1.4, 0.3], [0.5, 0.42, 0.5]); for (let i = -1; i < 2; i++) add(a, rock(), l, [0.1 * s + i * 0.27, -1.55, 0.68], 0.19); return a; });
    p.legs = [-1, 1].map((s) => { const n = node(b, 0.7 * s, 0.75, 0); add(n, cyl(0.38, 0.46, 0.6, 9), d, [0, -0.25, 0]); add(n, geo('Torus', 0.42, 0.07, 5, 12), g, [0, -0.2, 0], null, [1.57, 0, 0]); add(n, rock(), c, [0, -0.55, 0.15], [0.5, 0.24, 0.62]); return n; });
  },
  bell(b, p) {
    p.fly = 1; p.swing = node(b, 0, 3.6, 0); const w = p.swing, br = 0xd9973a, hi = 0xffd58a, dk = 0x7a3a22, hot = 0xff5a24; add(w, cyl(0.45, 0.78, 0.45, 18), br, [0, -0.42, 0]); add(w, cyl(0.78, 1.02, 1.1, 18), br, [0, -1.18, 0]); add(w, cyl(1.02, 1.55, 0.65, 18), 0xe8ae4a, [0, -2.04, 0]); add(w, cyl(1.62, 1.55, 0.16, 18), hi, [0, -2.4, 0]);
    for (const [y, r] of [[-0.66, 0.82], [-1.72, 1.06], [-2.2, 1.44]]) add(w, geo('Torus', r, 0.055, 5, 22), hi, [0, y, 0], null, [Math.PI / 2, 0, 0]); ring(14, (x, z, i) => { add(w, gem(), i % 2 ? hi : dk, [x * 1.24, -1.95, z * 1.24], [0.1, 0.14, 0.1]); if (z < 0.5) add(w, geo('Box', 0.08, 0.7, 0.06), dk, [x * 0.92, -1.2, z * 0.92], null, [0, Math.atan2(x, z), 0]); });
    add(w, geo('Torus', 0.33, 0.12, 7, 14), dk, [0, 0.05, 0]); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) add(w, cyl(0.17 - i * 0.03, 0.2 - i * 0.03, 0.34, 7), i % 2 ? IVORY : 0xd9c4a0, [(0.55 + Math.sin(i * 0.65) * 0.42) * s, -0.28 + i * 0.2, 0], null, [0, 0, (-1.2 + i * 0.42) * s]); }
    for (const [a, y, r] of [[0.85, -0.7, 0.4], [1.0, -1.05, -0.5], [0.85, -1.4, 0.45], [1.02, -1.78, -0.5], [0.9, -2.12, 0.5]]) { const R = y > -1.72 ? 0.8 + (-0.63 - y) * 0.22 : 1.04 + (-1.72 - y) * 0.82, n = node(w, Math.sin(a) * R, y, Math.cos(a) * R); n.rotation.y = a; add(n, geo('Box', 0.2, 0.5, 0.06), dk, [0, 0, 0], null, [-0.25, 0, r]); add(n, geo('Box', 0.09, 0.5, 0.12), hot, [0, 0, 0.02], null, [-0.25, 0, r], 1); }
    stare(p, w, -1.18, 0.98, 0.32, 0.18, 0xfff2a0, dk, 0.5); maw(w, -1.62, 1.12, 0.42, 0.15, 7, hi); add(w, cyl(0.06, 0.06, 0.4, 6), dk, [0, -2.5, 0]); add(w, orb(), dk, [0, -2.72, 0], 0.4); add(w, geo('Torus', 0.4, 0.06, 5, 14), hot, [0, -2.72, 0], null, [Math.PI / 2, 0, 0], 1);
    ring(8, (x, z, i) => { const f = sway(p, node(b, x * 1.15, 1.05, z * 1.15), 'x', 0.3, 8, i); add(f, cone(0.12, 0.5, 5), i % 2 ? hot : 0xffb03a, [0, -0.25, 0], null, [Math.PI, 0, 0], 1); });
    p.claws = [-1, 1].map((s) => { const c = node(b, 2.0 * s, 1.8, 0.4); add(c, geo('Dodecahedron', 1, 0), dk, [0, 0, 0], [0.45, 0.5, 0.45]); add(c, geo('Torus', 0.42, 0.09, 5, 12), hi, [0, 0.24, 0], null, [Math.PI / 2, 0, 0]); for (let i = 0; i < 3; i++) add(c, geo('Torus', 0.12, 0.04, 5, 9), br, [-0.18 * i * s, 0.55 + i * 0.19, -0.05 * i], null, [0, i % 2 ? 1.57 : 0, 0.5 * s]); add(c, gem(), hot, [0, 0.02, 0.43], [0.13, 0.17, 0.08], null, 1); for (let i = -1; i < 2; i++) { add(c, cyl(0.1, 0.13, 0.26, 6), br, [i * 0.25, -0.42, 0.14]); add(c, cone(0.1, 0.4, 6), hi, [i * 0.25, -0.7, 0.2], null, [Math.PI - 0.2, 0, 0]); } return c; });
  },
};
const foeMold = {};
function foeModel(kind) {
  let m = foeMold[kind];
  if (!m) { const g = new THREE.Group(), p = {}; p.body = node(g); FOE_MODEL[kind](p.body, p); bake(g, SKIN, new Set([p.flame])); m = foeMold[kind] = { g, p }; }
  const g = m.g.clone(), a = [], b = [], map = new Map(); m.g.traverse((o) => a.push(o)); g.traverse((o) => b.push(o)); a.forEach((o, i) => map.set(o, b[i]));
  const re = (v) => Array.isArray(v) ? v.map(re) : v && v.isObject3D ? map.get(v) : v && v.o ? { ...v, o: map.get(v.o) } : v, p = {}; for (const k in m.p) p[k] = re(m.p[k]); return { g, p };
}
function liveFoe(e, t) { // 숨쉬기, 눈 깜빡임, 더듬이와 팔의 흔들림
  const p = e.p; if (p.sway) for (const s of p.sway) s.o.rotation[s.ax] = s.base + Math.sin(t * s.sp + s.ph) * s.amp * (e.act ? 1.6 : 1);
  if (p.spin) for (const o of p.spin) o.rotation.y = t * 2.2; if (p.wheel) p.wheel.rotation.z = e.act ? t * 6 : t * 0.6;
  const k = t % 3.1 < 0.11 ? 0.12 : e.act ? 1.18 : 1; if (p.eyes) for (const o of p.eyes) o.scale.y = k;
}
