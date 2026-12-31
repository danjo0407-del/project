'use strict';
// 방과 통로로 된 층을 매번 새로 만듭니다. grid: 0 벽, 1 바닥, 2 기둥
const GX = 5, GZ = 4, SW = 17, SH = 15;
class World {
  constructor(theme, camp) {
    this.theme = theme; this.W = GX * SW; this.H = GZ * SH; this.grid = new Uint8Array(this.W * this.H); this.roomOf = new Int8Array(this.W * this.H).fill(-1);
    this.closed = new Set(); this.flow = new Int16Array(this.W * this.H); this.group = new THREE.Group(); this.lamps = []; this.rooms = []; this.spin = [];
    camp ? this.addRoom(2, 1, 'camp') : this.layout();
    this.carve(); this.build();
  }
  idx(x, z) { return z * this.W + x; }
  tile(x, z) { return this.idx(Math.floor(x / TILE), Math.floor(z / TILE)); }
  pos(i) { return [((i % this.W) + 0.5) * TILE, (Math.floor(i / this.W) + 0.5) * TILE]; }
  addRoom(gx, gz, role, from) {
    const r = { i: this.rooms.length, gx, gz, role, from, state: 0, seen: false, tiles: [], gates: [], tx: gx * SW + 8, tz: gz * SH + 7, hw: rint(4, 6), hh: rint(4, 5), round: Math.random() < 0.4 };
    if (role === 'boss') { r.hw = 7; r.hh = 6; r.round = true; } if (role === 'camp') { r.hw = 7; r.hh = 6; r.round = true; }
    if (role === 'side') { r.hw = 4; r.hh = 3; }
    r.x = (r.tx + 0.5) * TILE; r.z = (r.tz + 0.5) * TILE; this.rooms.push(r); return r;
  }
  layout() {
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]], n = 6; let path;
    do {
      path = [[rint(0, GX - 1), rint(0, GZ - 1)]];
      while (path.length < n) {
        const [x, z] = path[path.length - 1], o = dirs.map(([a, b]) => [x + a, z + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < GX && b < GZ && !path.some((q) => q[0] === a && q[1] === b));
        if (!o.length) break; path.push(pick(o));
      }
    } while (path.length < n);
    path.forEach(([x, z], i) => this.addRoom(x, z, i === 0 ? 'start' : i === n - 1 ? 'boss' : 'fight', i ? this.rooms[i - 1] : null));
    const used = (x, z) => this.rooms.some((r) => r.gx === x && r.gz === z); let sides = 0;
    for (const r of this.rooms.slice(1, n - 1).sort(() => Math.random() - 0.5)) {
      const o = dirs.map(([a, b]) => [r.gx + a, r.gz + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < GX && b < GZ && !used(a, b));
      if (o.length && sides < 2) { sides++; this.addRoom(...pick(o), 'side', r); }
    }
  }
  carve() {
    const { W, grid } = this;
    for (const r of this.rooms) for (let z = -r.hh; z <= r.hh; z++) for (let x = -r.hw; x <= r.hw; x++) {
      if (r.round ? (x / (r.hw + 0.4)) ** 2 + (z / (r.hh + 0.4)) ** 2 > 1 : Math.abs(x) + Math.abs(z) > r.hw + r.hh - 2) continue;
      const i = this.idx(r.tx + x, r.tz + z); grid[i] = 1; this.roomOf[i] = r.i;
    }
    for (const r of this.rooms) if (r.from) {
      const a = r.from, dx = Math.sign(r.tx - a.tx), dz = Math.sign(r.tz - a.tz); let x = a.tx, z = a.tz;
      while (x !== r.tx || z !== r.tz) { x += dx; z += dz; for (let k = -1; k <= 1; k++) grid[this.idx(x + dz * k, z + dx * k)] = 1; }
    }
    for (const r of this.rooms) {
      const near = [1, -1, W, -W];
      for (let z = -r.hh; z <= r.hh; z++) for (let x = -r.hw; x <= r.hw; x++) {
        const i = this.idx(r.tx + x, r.tz + z); if (this.roomOf[i] !== r.i) continue;
        r.tiles.push(i); for (const d of near) if (grid[i + d] === 1 && this.roomOf[i + d] === -1 && !r.gates.includes(i + d)) r.gates.push(i + d);
      }
      if (r.role === 'fight') for (let k = 0; k < rint(2, 5); k++) {
        const x = rint(-r.hw + 2, r.hw - 2), z = rint(-r.hh + 2, r.hh - 2); if (Math.abs(x) < 2 || Math.abs(z) < 2) continue;
        let ok = true; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (grid[this.idx(r.tx + x + a, r.tz + z + b)] !== 1) ok = false;
        if (ok) grid[this.idx(r.tx + x, r.tz + z)] = 2;
      }
      r.tiles = r.tiles.filter((i) => grid[i] === 1);
    }
  }
  inst(g, color, list, shadow, glow) {
    if (!list.length) return;
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.9, color: glow ? 0x444444 : 0xffffff, emissive: glow ? color : 0, emissiveIntensity: glow || 0 }), list.length), o = new THREE.Object3D(), c = new THREE.Color();
    list.forEach((l, i) => { o.position.set(l.x, l.y, l.z); o.rotation.set(l.rx || 0, l.ry || 0, l.rz || 0); o.scale.set(l.sx, l.sy, l.sz || l.sx); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setHex(glow ? 0xffffff : l.c || color)); });
    m.castShadow = !!shadow; m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); return m;
  }
  build() {
    const t = this.theme, floors = [], walls = [], tops = [], stems = [], caps = [], posts = [], gl = [], { W, H, grid } = this;
    const at = (x, z) => x < 0 || z < 0 || x >= W || z >= H ? 0 : grid[z * W + x];
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const v = at(x, z), px = (x + 0.5) * TILE, pz = (z + 0.5) * TILE;
      if (v) {
        floors.push({ x: px + rnd(-0.08, 0.08), y: -0.15 + rnd(-0.03, 0.03), z: pz + rnd(-0.08, 0.08), ry: rnd(TAU), sx: rnd(0.95, 1.05), sy: 1, c: pick(t.floor) });
        if (v === 2) { posts.push({ x: px, y: 1.1, z: pz, ry: rnd(TAU), sx: 0.85, sy: 1, c: t.wall[1] }); tops.push({ x: px, y: 2.35, z: pz, ry: rnd(TAU), sx: 0.8, sy: 0.35, c: t.wall[1] }); }
        else if (Math.random() < 0.13 && (!at(x - 1, z) || !at(x + 1, z) || !at(x, z - 1))) for (let k = 0; k < rint(1, 3); k++) {
          const h = rnd(0.3, 0.9), qx = px + rnd(-0.8, 0.8), qz = pz + rnd(-0.8, 0.8); stems.push({ x: qx, y: h / 2, z: qz, sx: 0.07, sy: h, c: 0xf0dcc0 }); (Math.random() < 0.6 ? caps : gl).push({ x: qx, y: h, z: qz, sx: h * 0.42, sy: h * 0.26, c: t.prop2 });
        }
      } else {
        let near = false; for (let a = -2; a <= 2 && !near; a++) for (let b = -2; b <= 2; b++) if (at(x + a, z + b)) { near = true; break; }
        if (!near) continue;
        const front = at(x, z - 1) || at(x, z - 2) || at(x - 1, z - 1) || at(x + 1, z - 1), h = front ? rnd(0.5, 0.85) : rnd(2.1, 3.3);
        walls.push({ x: px + rnd(-0.12, 0.12), y: h / 2 - 0.1, z: pz + rnd(-0.12, 0.12), ry: rnd(TAU), sx: rnd(1, 1.12), sy: h, c: pick(t.wall) });
        if (Math.random() < 0.35) tops.push({ x: px, y: h, z: pz, ry: rnd(TAU), rx: rnd(1), sx: rnd(0.5, 0.95), sy: 0.35, c: t.wall[1] });
      }
    }
    const plane = new THREE.Mesh(geo('Plane', W * TILE + 80, H * TILE + 80), new THREE.MeshStandardMaterial({ color: t.base, roughness: 1, emissive: t.base, emissiveIntensity: 0.25 })); plane.rotation.x = -Math.PI / 2; plane.position.set(W, -0.12, H); plane.receiveShadow = true; this.group.add(plane);
    this.inst(cyl(1.08, 1.14, 0.3, 7), 0, floors); this.inst(cyl(0.95, 1.3, 1, 6), 0, walls, 1); this.inst(rock(), 0, tops, 1); this.inst(cyl(0.7, 0.95, 2.4, 7), 0, posts, 1);
    this.inst(cyl(1, 1.3, 1, 5), 0, stems, 1); this.inst(geo('Sphere', 1, 8, 4, 0, TAU, 0, Math.PI / 2), t.prop2, caps, 1); this.inst(geo('Sphere', 1, 8, 4, 0, TAU, 0, Math.PI / 2), t.prop, gl, 0, 0.9);
    for (const r of this.rooms) {
      if (r.role !== 'camp') for (const s of [-1, 1]) this.lamp(r, r.x + s * (r.hw - 2) * TILE, r.z - (r.hh - 2.2) * TILE, r.role === 'start');
      r.gateMesh = r.gates.map((i) => { const [x, z] = this.pos(i), g = new THREE.Group(); for (let k = 0; k < 3; k++) add(g, cone(0.4, rnd(2, 2.7), 5), t.prop, [rnd(-0.6, 0.6), 1, rnd(-0.6, 0.6)], null, [rnd(-0.3, 0.3), rnd(3), rnd(-0.3, 0.3)], 0.35); g.position.set(x, -3, z); g.visible = false; this.group.add(g); return g; });
    }
  }
  lamp(r, x, z, lit) {
    const g = new THREE.Group(); add(g, cyl(0.16, 0.3, 1.1, 6), 0x5a3140, [0, 0.55, 0]); add(g, cyl(0.45, 0.25, 0.3, 7), 0xffd08a, [0, 1.2, 0]);
    const f = add(g, gem(), LIGHT, [0, 1.75, 0], [0.24, 0.45, 0.24], null, 1.4); f.visible = lit; g.position.set(x, 0, z); this.group.add(g); this.lamps.push({ x, z, r, lit, f });
  }
  gates(r, shut) { r.gates.forEach((i, k) => { shut ? this.closed.add(i) : this.closed.delete(i); r.gateMesh[k].visible = true; r.gateMesh[k].userData.y = shut ? 0 : -3; }); r.moving = 1; }
  solid(x, z) { const i = this.tile(x, z); return this.grid[i] !== 1 || this.closed.has(i); }
  blocked(x, z, r) { return this.solid(x - r, z - r) || this.solid(x + r, z - r) || this.solid(x - r, z + r) || this.solid(x + r, z + r); }
  move(e, dx, dz) {
    const r = Math.min(e.r, 0.9) * 0.9; let hit = false; const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.5) || 1;
    for (let k = 0; k < n; k++) { if (!this.blocked(e.x + dx / n, e.z, r)) e.x += dx / n; else hit = true; if (!this.blocked(e.x, e.z + dz / n, r)) e.z += dz / n; else hit = true; }
    return hit;
  }
  los(x0, z0, x1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.7); for (let i = 1; i < n; i++) if (this.solid(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)) return false; return true; }
  computeFlow(x, z) {
    this.flow.fill(-1); const q = [this.tile(x, z)]; this.flow[q[0]] = 0;
    for (let h = 0; h < q.length; h++) { const i = q[h], d = this.flow[i]; if (d > 40) break; for (const k of [1, -1, this.W, -this.W]) { const j = i + k; if (this.flow[j] < 0 && this.grid[j] === 1 && !this.closed.has(j)) { this.flow[j] = d + 1; q.push(j); } } }
  }
  dispose() { this.group.traverse((o) => { if (o.isInstancedMesh) { o.material.dispose(); o.dispose(); } }); }
}
