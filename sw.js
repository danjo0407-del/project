// 초이스 슈팅 아레나 앱: 한 번 열면 인터넷 없이도 혼자 플레이할 수 있게 파일을 저장해 둠
const CACHE = 'choice-arena-v1';
const CORE = ['./', './index.html', './src/game.js', './src/styles.css', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
const THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(CORE);
    try { await c.add(new Request(THREE, { mode: 'no-cors' })); } catch (_) { /* 나중에 다시 */ }
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.href === THREE) {
    // three.js는 바뀌지 않으니 저장본 먼저
    ev.respondWith(caches.match(THREE).then((hit) => hit || fetch(req).then((res) => { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(THREE, cp)); return res; })));
    return;
  }
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api')) return; // 서버 API는 항상 인터넷으로
  // 게임 파일은 새 버전 먼저, 인터넷이 없으면 저장본
  ev.respondWith(fetch(req).then((res) => {
    if (res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html'))));
});
