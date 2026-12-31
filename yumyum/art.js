// 그림: 음식, 햄찌, 꿀벌. 음식은 반지름 100짜리 좌표로 그립니다.
const INK = '#5a3226', TAU = Math.PI * 2;

function shape(c, fill, path, line = 6) {
  c.beginPath(); path(c); c.fillStyle = fill; c.fill();
  if (line) { c.lineWidth = line; c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round'; c.stroke(); }
}
const oval = (x, y, rx, ry = rx, rot = 0) => c => { c.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot)); c.ellipse(x, y, rx, ry, rot, 0, TAU); };
const box = (x, y, w, h, r) => c => c.roundRect(x, y, w, h, r);
function curve(c, color, width, path) { c.beginPath(); path(c); c.lineWidth = width; c.strokeStyle = color; c.lineCap = c.lineJoin = 'round'; c.stroke(); }

// 음식 얼굴: 눈이 낮고 서로 멀수록 귀엽다
function face(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  for (const d of [-1, 1]) {
    shape(c, '#ff8f8f99', oval(d * 38, 11, 10, 7), 0);
    shape(c, INK, oval(d * 24, 0, 6.5, 8), 0);
    shape(c, '#fff', oval(d * 24 - 2, -3, 2.6), 0);
  }
  curve(c, INK, 4, c => { c.moveTo(-7, 5); c.quadraticCurveTo(-3.5, 11, 0, 5); c.quadraticCurveTo(3.5, 11, 7, 5); });
  c.restore();
}
const shine = (c, x, y, rx, ry, rot = -.5) => shape(c, '#ffffffb0', oval(x, y, rx, ry, rot), 0);
function sprinkles(c, list) { list.forEach(([x, y, a, col]) => curve(c, col, 8, c => { c.moveTo(x - 6 * Math.cos(a), y - 6 * Math.sin(a)); c.lineTo(x + 6 * Math.cos(a), y + 6 * Math.sin(a)); })); }
function berry(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  shape(c, '#f4504e', c => { c.moveTo(0, 90); c.bezierCurveTo(-50, 75, -100, 0, -72, -40); c.bezierCurveTo(-50, -68, 50, -68, 72, -40); c.bezierCurveTo(100, 0, 50, 75, 0, 90); });
  [[-52, -14], [0, -26], [52, -14], [-28, 50], [28, 50], [0, 68]].forEach(([a, b]) => shape(c, '#ffe08a', oval(a, b, 4, 6), 0));
  shape(c, '#64b95a', c => { c.moveTo(0, -78); c.quadraticCurveTo(20, -72, 62, -62); c.quadraticCurveTo(48, -40, 26, -42); c.quadraticCurveTo(12, -20, 0, -36); c.quadraticCurveTo(-12, -20, -26, -42); c.quadraticCurveTo(-48, -40, -62, -62); c.quadraticCurveTo(-20, -72, 0, -78); });
  c.restore();
}

// t: 필요한 크기, r: 월드 반지름, crumb: 부스러기 색
const FOODS = [
  { name: '블루베리', t: 1, r: 12, crumb: '#6f7fe0', draw(c) {
    shape(c, '#6f7fe0', oval(0, 5, 86)); shape(c, '#4b58b8', c => { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = i % 2 ? 14 : 30; c.lineTo(Math.cos(a) * r, -58 + Math.sin(a) * r * .6); } c.closePath(); }); shine(c, -48, -28, 12, 20, .6); face(c, 0, 18, 1.15); } },
  { name: '딸기', t: 1, r: 15, crumb: '#f4504e', draw(c) { berry(c, 0, 0, 1.08); face(c, 0, 14, 1.05); } },
  { name: '마카롱', t: 2, r: 20, crumb: '#ffa9c6', draw(c) {
    shape(c, '#ff9dbf', box(-88, 14, 176, 56, 28)); shape(c, '#fff6e2', box(-80, 2, 160, 26, 13)); shape(c, '#ffb3cd', c => { c.moveTo(-90, 6); c.bezierCurveTo(-92, -90, 92, -90, 90, 6); c.quadraticCurveTo(0, 20, -90, 6); }); shine(c, -50, -40, 18, 9); face(c, 0, -16, 1.05); } },
  { name: '알사탕', t: 2, r: 21, crumb: '#ffcf4f', draw(c) {
    for (const d of [-1, 1]) shape(c, '#ff8a7a', c => { c.moveTo(d * 48, 0); c.lineTo(d * 98, -40); c.quadraticCurveTo(d * 82, 0, d * 98, 40); c.closePath(); });
    shape(c, '#ffd45e', oval(0, 0, 62)); curve(c, '#ffffffa0', 11, c => { c.moveTo(-34, -40); c.quadraticCurveTo(6, -56, 36, -34); }); face(c, 0, 8, 1); } },
  { name: '주먹밥', t: 3, r: 28, crumb: '#ffffff', draw(c) {
    shape(c, '#fffdf6', c => { c.moveTo(-26, -76); c.quadraticCurveTo(0, -100, 26, -76); c.lineTo(88, 40); c.quadraticCurveTo(96, 78, 58, 80); c.lineTo(-58, 80); c.quadraticCurveTo(-96, 78, -88, 40); c.closePath(); });
    shape(c, '#3d4b44', box(-34, 38, 68, 44, 6)); [[-12, -62], [14, -50], [-6, -38]].forEach(p => shape(c, '#d8a55b', oval(...p, 4, 6, .5), 0)); face(c, 0, 8, 1.15); } },
  { name: '초코쿠키', t: 3, r: 27, crumb: '#d9984f', draw(c) {
    shape(c, '#e5aa63', oval(0, 0, 88)); [[-50, -40, 13], [8, -62, 11], [54, -34, 14], [-62, 34, 10], [58, 44, 12], [-14, 60, 13], [0, -28, 8]].forEach(([x, y, r]) => shape(c, '#704232', oval(x, y, r, r * .85), 0)); face(c, 0, 8, 1.15); } },
  { name: '도넛', t: 4, r: 38, crumb: '#ff8fb5', draw(c) {
    shape(c, '#e9ad68', oval(0, 4, 92, 88));
    shape(c, '#ff94ba', c => { for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, r = 78 + 6 * Math.sin(a * 7); c.lineTo(Math.cos(a) * r, -5 + Math.sin(a) * r * .93); } c.closePath(); });
    sprinkles(c, [[-46, -40, .5, '#fff'], [0, -62, 2, '#ffe066'], [46, -38, 1, '#8fe0d2'], [-62, 0, 1.4, '#ffe066'], [62, 4, .3, '#fff'], [-20, 56, .2, '#8fe0d2'], [26, 54, 2.3, '#ffe066'], [-18, -40, 2.6, '#8fe0d2']]);
    shape(c, '#c6ecdf', oval(0, -14, 21, 18)); face(c, 0, 26, 1.05); } },
  { name: '달걀프라이', t: 4, r: 39, crumb: '#ffc93e', draw(c) {
    shape(c, '#fffef8', c => { c.moveTo(-60, -62); c.bezierCurveTo(-20, -106, 30, -70, 60, -62); c.bezierCurveTo(108, -44, 84, 6, 90, 36); c.bezierCurveTo(88, 90, 30, 74, 0, 84); c.bezierCurveTo(-50, 100, -80, 70, -84, 30); c.bezierCurveTo(-104, -10, -90, -40, -60, -62); });
    shape(c, '#ffca45', oval(0, 0, 52, 50)); shine(c, -24, -26, 12, 7); face(c, 0, 6, .95); } },
  { name: '푸딩', t: 5, r: 50, crumb: '#ffdb7a', draw(c) {
    shape(c, '#fff', oval(0, 70, 98, 20));
    shape(c, '#ffdf82', c => { c.moveTo(-54, -52); c.lineTo(-76, 58); c.quadraticCurveTo(0, 90, 76, 58); c.lineTo(54, -52); c.closePath(); });
    shape(c, '#9c5129', c => { c.moveTo(-56, -54); c.quadraticCurveTo(0, -78, 56, -54); c.lineTo(62, -24); c.quadraticCurveTo(46, -4, 34, -22); c.quadraticCurveTo(16, 2, 0, -20); c.quadraticCurveTo(-20, 4, -34, -20); c.quadraticCurveTo(-50, -4, -62, -24); c.closePath(); });
    shape(c, '#fff8ea', oval(0, -66, 28, 14)); shape(c, '#ef4444', oval(0, -84, 13)); face(c, 0, 24, 1.15); } },
  { name: '곰돌이 식빵', t: 5, r: 50, crumb: '#f0bd76', draw(c) {
    shape(c, '#c9803f', c => { oval(-56, -56, 30)(c); oval(56, -56, 30)(c); }); shape(c, '#c9803f', box(-88, -68, 176, 152, 42)); shape(c, '#ffe2ab', box(-73, -53, 146, 122, 32), 0);
    shape(c, '#ffc93f', box(-24, -44, 48, 34, 7), 4); face(c, 0, 20, 1.35); } },
  { name: '햄버거', t: 6, r: 66, crumb: '#e59a45', draw(c) {
    shape(c, '#e8a04c', box(-84, 40, 168, 44, 20)); shape(c, '#7b4430', box(-92, 18, 184, 34, 16));
    shape(c, '#ffd24d', c => { c.moveTo(-90, 12); c.lineTo(90, 12); c.lineTo(56, 26); c.lineTo(34, 48); c.lineTo(8, 24); c.closePath(); });
    shape(c, '#80c95c', c => { c.moveTo(-94, 2); for (let i = 0; i < 6; i++) c.quadraticCurveTo(-94 + i * 31.3 + 15, 34, -94 + (i + 1) * 31.3, 6); c.lineTo(80, -10); c.lineTo(-80, -10); c.closePath(); });
    shape(c, '#f0ac57', c => { c.moveTo(-90, 0); c.bezierCurveTo(-96, -110, 96, -110, 90, 0); c.closePath(); });
    [[-46, -52], [-14, -66], [22, -64], [52, -46]].forEach(p => shape(c, '#fff1c9', oval(...p, 5, 8, .5), 0)); face(c, 0, -26, 1.15); } },
  { name: '수박', t: 6, r: 68, crumb: '#ff6666', draw(c) {
    const cut = r => c => { c.moveTo(-r, -36); c.quadraticCurveTo(0, -52, r, -36); c.bezierCurveTo(r, r * .95, -r, r * .95, -r, -36); };
    shape(c, '#4fa757', cut(97)); shape(c, '#effbd0', cut(84), 0); shape(c, '#ff6b69', cut(75), 0);
    [[-52, -16], [-22, -30], [22, -30], [52, -16], [-18, 40], [18, 40]].forEach(p => shape(c, INK, oval(...p, 4, 7), 0)); face(c, 0, 4, 1.15); } },
  { name: '피자', t: 7, r: 90, crumb: '#ffc64d', draw(c) {
    shape(c, '#e09a4a', oval(0, 0, 94)); shape(c, '#ffd263', oval(0, 0, 77), 0);
    for (let i = 0; i < 4; i++) { const a = i * TAU / 8; curve(c, '#e5ab45', 4, c => { c.moveTo(Math.cos(a) * 77, Math.sin(a) * 77); c.lineTo(-Math.cos(a) * 77, -Math.sin(a) * 77); }); }
    shape(c, '#ffd263', oval(0, 8, 50, 30), 0);
    [[-44, -40], [4, -56], [48, -32], [-34, 52], [32, 52]].forEach(p => { shape(c, '#e8503f', oval(...p, 15), 4); shine(c, p[0] - 4, p[1] - 5, 5, 3); });
    [[-64, 6], [64, 14], [-14, -36], [0, 60]].forEach(p => shape(c, '#5eab4f', oval(...p, 9, 5, .7), 0)); face(c, 0, 6, 1.2); } },
  { name: '딸기 케이크', t: 8, r: 125, crumb: '#fff1f3', draw(c) {
    shape(c, '#fff', oval(0, 78, 99, 18)); shape(c, '#ffe6a8', box(-84, 0, 168, 80, 16)); shape(c, '#ff9aa9', box(-81, 42, 162, 12, 4), 0);
    shape(c, '#fff8f4', c => { c.moveTo(-86, -14); c.quadraticCurveTo(-86, -42, 0, -42); c.quadraticCurveTo(86, -42, 86, -14); c.lineTo(86, 10); for (let i = 0; i < 5; i++) c.quadraticCurveTo(86 - i * 34.4 - 17, i % 2 ? 24 : 44, 86 - (i + 1) * 34.4, 10); c.closePath(); });
    [-54, 0, 54].forEach((x, i) => { shape(c, '#fff', oval(x, -38, 25, 14), 5); berry(c, x, i === 1 ? -66 : -60, .3); }); face(c, 0, -4, 1.1); } },
];
const STAR = { name: '별사탕', r: 1, crumb: '#ffe066', draw(c) {
  shape(c, '#ffdc4e', c => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * TAU, r = i % 2 ? 58 : 92; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }, 22);
  shape(c, '#ffdc4e', c => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * TAU, r = i % 2 ? 58 : 92; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }, 0); face(c, 0, 6, 1.15); } };
const CHILI = { name: '매운 고추', r: 1, crumb: '#ff5a36', draw(c) {
  shape(c, '#ee3d2f', c => { c.moveTo(-34, -56); c.bezierCurveTo(-4, -82, 60, -72, 62, -26); c.bezierCurveTo(66, 40, 16, 92, -66, 88); c.bezierCurveTo(-14, 62, -40, 0, -44, -26); c.quadraticCurveTo(-46, -46, -34, -56); });
  shape(c, '#58a94f', c => { c.moveTo(-42, -38); c.quadraticCurveTo(10, -30, 62, -44); c.quadraticCurveTo(52, -78, 20, -78); c.quadraticCurveTo(20, -98, 40, -100); c.quadraticCurveTo(4, -110, 2, -78); c.quadraticCurveTo(-32, -72, -42, -38); });
  shape(c, INK, oval(-12, 2, 7, 9), 0); shape(c, INK, oval(32, 0, 7, 9), 0);
  curve(c, INK, 6, c => { c.moveTo(-26, -18); c.lineTo(-6, -10); c.moveTo(46, -20); c.lineTo(26, -11); }); curve(c, INK, 5, c => { c.moveTo(2, 20); c.quadraticCurveTo(10, 12, 18, 19); }); } };

const HONEY = { name: '꿀단지', r: 1, crumb: '#ffbf2e', draw(c) {
  shape(c, '#e58a3c', c => { c.moveTo(-56, -48); c.bezierCurveTo(-104, -10, -92, 84, -40, 84); c.lineTo(40, 84); c.bezierCurveTo(92, 84, 104, -10, 56, -48); c.closePath(); });
  shape(c, '#ffc934', c => { c.moveTo(-64, -66); c.quadraticCurveTo(0, -92, 64, -66); c.lineTo(66, -30); c.quadraticCurveTo(52, -6, 40, -30); c.quadraticCurveTo(24, 14, 6, -24); c.quadraticCurveTo(-10, -4, -24, -26); c.quadraticCurveTo(-46, 2, -66, -30); c.closePath(); });
  shine(c, -34, -58, 14, 6); face(c, 0, 28, 1.15); } };

for (const f of [...FOODS, STAR, CHILI, HONEY]) {
  const k = f.img = document.createElement('canvas'); k.width = k.height = 320;
  const c = k.getContext('2d'); c.translate(160, 166); c.scale(1.36, 1.36); f.draw(c);
  // 한 입, 두 입 베어 문 모양
  f.bites = [k]; [[[78, -70, 40], [98, -18, 36], [36, -100, 34]], [[70, 40, 44], [30, -10, 44], [-6, -72, 42], [84, 92, 40]]].forEach(cuts => {
    const n = document.createElement('canvas'); n.width = n.height = 320; const b = n.getContext('2d'); b.drawImage(f.bites[f.bites.length - 1], 0, 0);
    b.translate(160, 166); b.scale(1.36, 1.36); b.globalCompositeOperation = 'destination-out'; for (const [x, y, r] of cuts) { b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill(); } f.bites.push(n);
  });
}
// r은 음식의 실제 반지름
const drawFood = (c, f, x, y, r, bite = 0) => c.drawImage(f.bites[bite], x - r * 1.18, y - r * 1.22, r * 2.36, r * 2.36);

const HATS = [
  { name: '맨머리', need: 0, draw() {} },
  { name: '새싹', need: 60, draw(c) { curve(c, INK, 5, c => { c.moveTo(0, 0); c.lineTo(0, -20); }); shape(c, '#7ccc5c', oval(-14, -26, 15, 8, .4), 4); shape(c, '#7ccc5c', oval(14, -26, 15, 8, -.4), 4); } },
  { name: '왕리본', need: 200, draw(c) { for (const d of [-1, 1]) shape(c, '#ff7898', c => { c.moveTo(0, -8); c.bezierCurveTo(d * 20, -42, d * 50, -30, d * 40, -6); c.bezierCurveTo(d * 48, 14, d * 20, 14, 0, -8); }, 4); shape(c, '#ff9db4', oval(0, -8, 10), 4); } },
  { name: '요리사', need: 450, draw(c) { shape(c, '#fff', c => { c.moveTo(-28, 4); c.lineTo(-28, -22); c.bezierCurveTo(-66, -34, -40, -72, -20, -58); c.bezierCurveTo(-10, -84, 24, -80, 22, -58); c.bezierCurveTo(50, -70, 62, -30, 28, -22); c.lineTo(28, 4); c.quadraticCurveTo(0, 10, -28, 4); }, 4); curve(c, '#d9cfc8', 4, c => { c.moveTo(-24, -14); c.quadraticCurveTo(0, -9, 24, -14); }); } },
  { name: '딸기 모자', need: 800, draw(c) { shape(c, '#f4504e', c => { c.moveTo(-54, 14); c.bezierCurveTo(-50, -52, 50, -52, 54, 14); c.quadraticCurveTo(0, -8, -54, 14); }, 4); [[-28, -8], [0, -18], [28, -8]].forEach(p => shape(c, '#ffe08a', oval(...p, 3, 5), 0)); shape(c, '#64b95a', c => { c.moveTo(0, -52); c.lineTo(24, -30); c.lineTo(8, -32); c.lineTo(0, -22); c.lineTo(-8, -32); c.lineTo(-24, -30); c.closePath(); }, 4); } },
  { name: '임금님', need: 1500, draw(c) { shape(c, '#ffd24a', c => { c.moveTo(-34, 4); c.lineTo(-40, -36); c.lineTo(-17, -20); c.lineTo(0, -46); c.lineTo(17, -20); c.lineTo(40, -36); c.lineTo(34, 4); c.quadraticCurveTo(0, 12, -34, 4); }, 4); shape(c, '#ef4d5a', oval(0, -8, 6), 3); } },
];

// 손그림 얼굴: 받은 그림의 좌표를 그대로 옮겨 놓고 통째로 줄여서 그린다
function doodleFace(c, o) {
  const m = o.mouth || 0, K = '#15100c', LINE = 25;
  c.save(); c.translate(905, 500); c.scale(1.22, 1.22); c.translate(-905, -500); // 작은 화면에서도 보이게 얼굴만 조금 크게
  for (const [x, rx, ry, rot] of [[797, 74, 53, -.5], [1043, 91, 63, -.42]]) {
    if (o.sleep || o.happy) curve(c, K, LINE, c => { const k = o.sleep ? 50 : -60; c.moveTo(x - 65, 343); c.quadraticCurveTo(x, 343 + k, x + 65, 343); });
    else shape(c, K, oval(x, 343, rx, o.blink ? 13 : ry, rot), 0);
  }
  c.translate(905, 540); c.scale(1 + m * .12, 1 + m * .28); c.translate(-905, -540); // 먹을 때 입이 더 커진다
  const mouth = c => { c.moveTo(768, 535); c.quadraticCurveTo(850, 556, 910, 550); c.bezierCurveTo(990, 544, 1015, 552, 1034, 585); c.bezierCurveTo(1062, 640, 1040, 700, 1003, 745); c.quadraticCurveTo(980, 776, 945, 772); c.bezierCurveTo(850, 762, 800, 752, 775, 705); c.bezierCurveTo(745, 645, 760, 590, 768, 535); };
  shape(c, '#ffd592', mouth, 0);
  if (m > .15) { c.save(); c.beginPath(); mouth(c); c.clip(); shape(c, '#8f2f35', oval(905, 790, 165, 190 * Math.min(1, m)), 0); shape(c, '#ff8d92', oval(905, 800, 90, 80 * Math.min(1, m)), 0); c.restore(); }
  curve(c, K, LINE, mouth);
  curve(c, K, LINE, c => {
    c.moveTo(697, 468); c.bezierCurveTo(745, 470, 772, 490, 768, 535);
    c.moveTo(748, 635); c.bezierCurveTo(715, 710, 680, 770, 622, 782);
    c.moveTo(1036, 572); c.bezierCurveTo(1070, 525, 1105, 512, 1160, 514);
    c.moveTo(1050, 658); c.bezierCurveTo(1100, 680, 1155, 680, 1168, 715);
  });
  c.restore();
}

// 쿠키 몸 윤곽 (받은 그림의 좌표)
const COOKIE = [[545, 262], [830, 185], [1130, 75], [1260, 70], [1400, 90], [1490, 150], [1560, 290], [1690, 415], [1683, 620], [1672, 810], [1710, 900], [1712, 1160], [1760, 1240], [1850, 1330], [1855, 1460], [1810, 1530], [1690, 1590], [1630, 1630], [1480, 1630], [1430, 1580], [1400, 1450], [1320, 1355], [1080, 1340], [930, 1315], [830, 1315], [700, 1345], [620, 1410], [540, 1510], [460, 1565], [370, 1575], [290, 1545], [245, 1450], [210, 1310], [130, 1110], [115, 930], [125, 820], [165, 650], [215, 430], [290, 330], [400, 270]];
function cookiePath(c) {
  const n = COOKIE.length, mid = i => { const a = COOKIE[i % n], b = COOKIE[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  c.moveTo(...mid(n - 1)); for (let i = 0; i < n; i++) c.quadraticCurveTo(...COOKIE[i], ...mid(i)); c.closePath();
}

// 주인공 쿠키. r=몸 반지름, o: fx,fy 보는 방향 / walk 걸음 / mouth 0~1 / puff 볼 / sleep / hot / fat / hat
function drawHamster(c, x, y, r, o) {
  const s = r / 80, w = Math.sin(o.walk || 0), puff = o.puff || 0;
  const edge = o.hot ? '#a02a12' : o.edge || '#7d4300', dough = o.hot ? '#f0603a' : o.dough || '#d07008';
  c.save(); c.translate(x, y); c.scale(s, s);
  c.translate(0, 80); c.rotate(w * .09); c.scale(1 + Math.abs(w) * .03 + (o.sq || 0) + (o.fat || 0) * .08, 1 - Math.abs(w) * .03 - (o.sq || 0)); c.translate(0, -80); // 발을 딛고 뒤뚱뒤뚱
  c.scale(.108, .108); c.translate(-975, -870);
  c.beginPath(); cookiePath(c); c.fillStyle = dough; c.fill();
  curve(c, edge, 82, cookiePath);
  curve(c, edge, 82, c => { c.moveTo(512, 252); c.lineTo(486, 308); });
  // 설탕 장식: 초록 팔 줄, 보라 단추, 흰 다리 줄무늬와 점
  curve(c, '#62ee0a', 24, c => { c.moveTo(264, 762); c.quadraticCurveTo(268, 815, 290, 850); c.moveTo(1472, 714); c.lineTo(1487, 758); });
  shape(c, '#df5cf5', oval(910, 934, 36, 31, -.4), 0);
  shape(c, '#d352ea', c => { c.moveTo(874, 1118); c.quadraticCurveTo(910, 1128, 945, 1112); c.quadraticCurveTo(946, 1162, 905, 1163); c.quadraticCurveTo(874, 1158, 874, 1118); }, 0);
  curve(c, '#f7f3ea', 24, c => {
    c.moveTo(265, 1212); c.bezierCurveTo(335, 1215, 350, 1275, 420, 1278); c.bezierCurveTo(480, 1272, 500, 1305, 548, 1324);
    c.moveTo(275, 1310); c.bezierCurveTo(320, 1340, 345, 1380, 395, 1370); c.bezierCurveTo(450, 1350, 480, 1350, 506, 1406);
    c.moveTo(1420, 1314); c.bezierCurveTo(1480, 1300, 1480, 1240, 1676, 1177);
    c.moveTo(1456, 1378); c.bezierCurveTo(1540, 1415, 1550, 1325, 1630, 1322); c.bezierCurveTo(1655, 1300, 1650, 1270, 1684, 1260);
  });
  for (const p of [[350, 1441], [427, 1462], [1660, 1412], [1573, 1478]]) shape(c, '#f7f3ea', oval(...p, 11), 0);
  c.translate((o.fx || 0) * 85, (o.fy || 0) * 45);
  if (puff > .1) for (const d of [-1, 1]) shape(c, '#ffffff38', oval(905 + d * (230 + puff * 50), 640, (90 + puff * 90) * (1 + d * (o.chew || 0) * .35), (70 + puff * 75) * (1 + d * (o.chew || 0) * .35)), 0);
  doodleFace(c, o);
  c.translate((o.fx || 0) * -85, (o.fy || 0) * -45);
  c.translate(1010, 90); c.rotate(-.27); c.scale(9.3, 9.3); HATS[o.hat || 0].draw(c);
  c.restore();
}

// 쿠키 주먹: k는 0~1로 뻗은 정도
function drawPunch(c, x, y, r, a, k) {
  const L = r * (.5 + k * 1.9), X = x + Math.cos(a) * L, Y = y + Math.sin(a) * L, arm = c => { c.moveTo(x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5); c.lineTo(X, Y); };
  curve(c, '#7d4300', r * .5, arm); shape(c, '#7d4300', oval(X, Y, r * .43), 0); curve(c, '#d07008', r * .3, arm); shape(c, '#d07008', oval(X, Y, r * .33), 0);
  c.save(); c.translate(X, Y); c.rotate(a); curve(c, '#f7f3ea', r * .06, c => { for (const d of [-.42, -.6]) { c.moveTo(r * d, -r * .12); c.quadraticCurveTo(r * (d + .08), 0, r * d, r * .12); } }); c.restore();
}

function drawBee(c, x, y, r, t, flip, dizzy) {
  c.save(); c.translate(x, y); c.scale(r / 60 * flip, r / 60); c.rotate(Math.sin(t * 6) * .1);
  for (const d of [-1, 1]) shape(c, '#e9fbffd0', oval(-6 + d * 14, -52, 17, 28, d * .4 + Math.sin(t * 45) * .25), 4);
  shape(c, INK, c => { c.moveTo(-54, -6); c.lineTo(-74, 4); c.lineTo(-54, 14); }, 4);
  const body = oval(0, 0, 60, 46); shape(c, '#ffd24d', body, 0);
  c.save(); c.beginPath(); body(c); c.clip(); c.fillStyle = INK; c.fillRect(-42, -60, 16, 120); c.fillRect(-10, -60, 16, 120); c.restore();
  curve(c, INK, 5, body);
  for (const e of [18, 44]) dizzy ? curve(c, INK, 4, c => { c.moveTo(e - 6, -12); c.lineTo(e + 6, 0); c.moveTo(e + 6, -12); c.lineTo(e - 6, 0); }) : shape(c, INK, oval(e, -6, 5, 7), 0);
  if (!dizzy) curve(c, INK, 5, c => { c.moveTo(12, -22); c.lineTo(24, -17); c.moveTo(50, -20); c.lineTo(40, -17); });
  shape(c, '#ff8f8faa', oval(20, 9, 8, 5), 0); curve(c, INK, 4, c => { c.moveTo(27, 10); c.quadraticCurveTo(32, 15, 38, 9); });
  c.restore();
}
