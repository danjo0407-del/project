'use strict';
// 근접 무기 동작. 자세 = [팔 좌우, 팔 위아래(-가 위), 손목(0 세움, 1.6 뻗음), 몸통 비틀기, 숙이기, 뛰기, 내지르기]
// 준비(느리게) → 베기(점점 빠르게) → 버티기 → 회수. 판정은 CUT 시점에 들어갑니다.
const REST = [0.2, 0.12, 0.8, 0, 0, 0, 0], WIND = 0.24, CUT = 0.32, END = 0.42, HOLD = 0.62;
const MOVES = {
  sword: [
    { a: [1.5, -1.25, 0.05, 0.9, -0.14, 0, -0.08], b: [-1.45, 0.2, 1.62, -0.9, 0.26, 0, 0.16] }, // 오른쪽 위 → 왼쪽 아래
    { a: [-1.55, 0.15, 0.6, -0.9, 0.18, 0, -0.06], b: [1.5, -0.5, 1.62, 0.9, -0.04, 0, 0.16] }, // 되받아 올려 베기
    { a: [0.55, -2.35, -0.35, 0.45, -0.24, 0.34, -0.08], b: [-0.1, -0.02, 1.5, -0.35, 0.36, 0, 0.14] }, // 뛰어올라 내려치기
  ],
  hammer: [
    { a: [1.5, -0.7, 0.4, 0.95, -0.12, 0, 0], b: [-1.35, 0.15, 1.5, -0.95, 0.25, 0, 0.1] },
    { a: [-1.5, -0.3, 0.5, -0.95, 0, 0, 0], b: [1.4, 0.05, 1.5, 0.95, 0.2, 0, 0.1] },
    { a: [0.3, -2.5, -0.3, 0.35, -0.3, 0.45, 0], b: [0, -0.12, 1.45, -0.2, 0.4, 0, 0.1] },
  ],
  sickle: [
    { a: [1.0, -0.7, 0.3, 0.45, 0, 0, 0], b: [-0.9, 0.2, 1.5, -0.5, 0.2, 0, 0.1] },
    { a: [-0.9, 0, 0.4, -0.5, 0.1, 0, 0], b: [0.9, -0.3, 1.5, 0.5, 0.12, 0, 0.1] },
    { a: [1.2, -1.3, 0, 0, -0.15, 0.18, 0], b: [-0.8, 0.35, 1.5, 0, 0.35, 0, 0.18] },
  ],
  spear: [ // 팔 방향이 몸통 비틀기를 상쇄해 창끝이 곧게 나갑니다
    { a: [-0.6, 0.0, 1.45, 0.65, -0.06, 0, -0.4], b: [0.42, -0.3, 1.55, -0.45, 0.25, 0, 0.22] },
    { a: [1.35, -0.25, 1.35, 1.0, -0.08, 0, -0.1], b: [-1.3, -0.08, 1.6, -1.0, 0.2, 0, 0.18] }, // 크게 휩쓸기
    { a: [-0.85, -0.05, 1.45, 0.9, -0.14, 0.12, -0.5], b: [0.52, -0.36, 1.55, -0.55, 0.34, 0, 0.3] },
  ],
};
const BLADE = { sword: [0.4, 2.2], hammer: [0.75, 1.5], sickle: [0.5, 0.98], spear: [1.7, 3.1] }; // 궤적이 남는 날의 구간
const mixPose = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
function swingPose(A, u) {
  const m = MOVES[A.type][A.n];
  if (u < WIND) return mixPose(A.from, m.a, 1 - (1 - u / WIND) ** 2);
  if (u < END) { const k = (u - WIND) / (END - WIND), p = mixPose(m.a, m.b, k * k * (3 - 2 * k)); p[2] = m.a[2] + (m.b[2] - m.a[2]) * k * k; return p; } // 손목은 팔보다 늦게 풀림
  if (u < HOLD) { const k = (u - END) / (HOLD - END), p = m.b.slice(), o = Math.sin(k * Math.PI / 2) * 0.1; p[0] += Math.sign(m.b[0] - m.a[0]) * o; p[3] += Math.sign(m.b[3] - m.a[3]) * o; return p; }
  const k = (u - HOLD) / (1 - HOLD); return mixPose(m.b, REST, k * k * 0.7);
}
function applyPose(p, q, type, combat) {
  p.armR.rotation.set(q[1], q[0], 0); p.armR.position.z = 0.05 + q[6]; p.weapon.rotation.x = q[2];
  p.body.rotation.set(q[4], q[3], 0); p.head.rotation.set(-q[4] * 0.6, -q[3] * 0.75, 0); // 시선은 적에게 고정
  const hz = Math.sin(q[4]) * HIP, hy = Math.cos(q[4]) * HIP + q[5]; p.legL.position.set(-0.17, hy, hz); p.legR.position.set(0.17, hy, hz); // 숙여도 골반과 다리가 떨어지지 않게
  if (!combat) return;
  if (type === 'sickle') { p.armL.rotation.set(q[1], -q[0], 0); if (p.weaponL) p.weaponL.rotation.x = q[2]; }
  else if (type === 'sword') p.armL.rotation.set(-0.35 - q[4], -0.5 - q[0] * 0.35, 0); // 반대 팔로 균형
  else p.armL.rotation.set(q[1] * 0.85, 0.55 + q[0] * 0.45, 0); // 양손 무기
  const s = 0.35 + Math.abs(q[4]) * 1.2; p.legL.rotation.x = -s; p.legR.rotation.x = s;
}

// 칼끝이 지나간 자리에 남는 빛
const TN = 72, TL = 0.22, trailGeo = new THREE.BufferGeometry(), trail = [];
trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TN * 6), 3)); trailGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TN * 6), 3));
{ const ix = []; for (let i = 0; i < TN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); trailGeo.setIndex(ix); }
const trailMesh = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
trailMesh.frustumCulled = false; trailMesh.renderOrder = 3; const tc = new THREE.Color();
function trailPoint(h, type, color, age) {
  h.g.updateMatrixWorld(true); const [b, t] = BLADE[type], z = type === 'sickle' ? 0.4 : 0;
  trail.push({ b: h.p.weapon.localToWorld(new THREE.Vector3(0, b, z)), t: h.p.weapon.localToWorld(new THREE.Vector3(0, t, z)), l: TL - age, c: color }); if (trail.length > TN) trail.shift();
}
function stepTrail(dt) {
  for (const s of trail) s.l -= dt; while (trail.length && trail[0].l <= 0) trail.shift();
  const P = trailGeo.attributes.position, C = trailGeo.attributes.color;
  trail.forEach((s, i) => { const k = Math.max(0, s.l / TL) ** 1.4 * 0.5; P.setXYZ(i * 2, s.b.x, s.b.y, s.b.z); P.setXYZ(i * 2 + 1, s.t.x, s.t.y, s.t.z); tc.setHex(s.c); C.setXYZ(i * 2, tc.r * k * 0.08, tc.g * k * 0.08, tc.b * k * 0.08); C.setXYZ(i * 2 + 1, tc.r * k, tc.g * k, tc.b * k); });
  trailGeo.setDrawRange(0, Math.max(0, trail.length - 1) * 6); P.needsUpdate = C.needsUpdate = true;
}
