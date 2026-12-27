'use strict';
// 친구 대전 중계 서버: 두 기기를 바로 이을 수 없을 때(다른 와이파이, LTE 등) 경기 메시지를 서로에게 전달만 함.
// 첫 메시지로 누구인지(uid, key)와 어느 초대(id, peer)인지 확인한 뒤, 같은 초대의 두 사람을 짝지음.
// 서버가 여러 대로 나뉘면 짝이 안 맞을 수 있어, 짝이 없는 쪽은 게임이 잠시 뒤 다시 연결함.
const http = require('node:http');
const { WebSocketServer } = require('./vendor/ws');
const { checkPair } = require('./lib.js');

const MAX_PER_SECOND = 400;
const rooms = new Map(); // 초대 번호:두 코드 → Map(uid → 연결)

const server = http.createServer((req, res) => { res.setHeader('Content-Type', 'application/json'); res.end('{"ok":true}'); });
const wss = new WebSocketServer({ server, maxPayload: 65536, perMessageDeflate: false });

wss.on('connection', (ws) => {
  let room = null, key = '', uid = '', joining = false, count = 0, since = Date.now();
  const other = () => { if (room) for (const [id, s] of room) if (id !== uid) return s; return null; };
  const tell = (s, t) => { if (s && s.readyState === 1) s.send(JSON.stringify({ t })); };
  const timer = setTimeout(() => { if (!room) ws.close(4001, 'timeout'); }, 12000);

  ws.on('message', async (data, binary) => {
    const now = Date.now();
    if (now - since > 1000) { since = now; count = 0; }
    if (binary || ++count > MAX_PER_SECOND) { ws.close(4002, 'too_many'); return; }
    const text = data.toString();
    if (room) { const o = other(); if (o && o.readyState === 1 && text[0] !== '{') o.send(text); return; }
    if (joining) return;
    joining = true;
    try {
      const m = JSON.parse(text);
      if (!/^[A-Z0-9]{12}$/.test(m.id)) throw new Error('bad_signal');
      const pair = await checkPair(m);
      if (ws.readyState !== 1) return;
      uid = pair[0]; key = `${m.id}:${pair.slice().sort().join(':')}`;
      room = rooms.get(key);
      if (!room) rooms.set(key, room = new Map());
      const old = room.get(uid);
      room.set(uid, ws);
      if (old) old.close(4003, 'replaced');
      if (other()) { tell(ws, 'pair'); tell(other(), 'pair'); } else tell(ws, 'wait');
    } catch (e) {
      const known = Boolean(e.status);
      if (!known) console.error(e);
      ws.close(known && e.status < 500 ? 4000 : 4004, known ? e.code : 'server');
    }
  });
  ws.on('error', () => {});
  ws.on('close', () => {
    clearTimeout(timer);
    if (!room || room.get(uid) !== ws) return; // 이미 새 연결로 바뀜
    room.delete(uid);
    if (room.size) tell(other(), 'gone'); else rooms.delete(key);
  });
});

module.exports = server;
