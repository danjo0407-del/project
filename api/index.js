'use strict';
// 이름 · 친구 · 클라우드 저장 서버 (Vercel Function + Upstash Redis REST)
//   u:<코드>  이름, 이어하기 열쇠의 해시, 친구에게 보이는 요약
//   s:<코드>  저장 데이터와 버전(rev)
//   f:<코드>  친구 목록      r:<코드>  받은 친구 요청
//   w:<이름>  이 이름과 비밀번호로 들어갈 수 있는 계정 (한 이름에 하나)
//   n:<이름>  그 이름을 쓰는 사람들의 코드 (이름으로 찾기용. 바뀐 이름이 남을 수 있어 찾을 때 다시 확인)
//   o:<주문>  상점 주문 (누가, 무엇을, 얼마에, 상태)
//   q:<코드>  결제 확인이 덜 끝난 주문들      b:<코드>  지금까지 돈을 내고 산 코인·SP의 합계
// 대전 초대(inv)와 연결 정보(sig)는 u:<코드> 안의 우편함 칸에 잠깐 넣어 두고, 상대가 poll로 가져감
const crypto = require('node:crypto');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 헷갈리는 0/O, 1/I 제외
const NAME_RE = /^[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9_]{2,10}$/;
const CODE_RE = /^[A-HJ-NP-Z2-9]{8}$/;
const MAIL_TTL = 60000, MAX_SIGNAL = 12000;
const MATCH_KINDS = ['party'], SIGNALS = ['accept', 'decline', 'answer', 'cancel'];
const MAX_SAVE = 24000, MAX_FRIENDS = 50, MAX_REQUESTS = 50;

const k = (type, id) => `csa:${type}:${id}`;
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const randomCode = (n) => Array.from(crypto.randomBytes(n), (b) => ALPHABET[b % 32]).join('');

class ApiError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}
const need = (ok, status, code) => { if (!ok) throw new ApiError(status, code); };

// 여러 명령을 한 트랜잭션으로 실행
async function redis(...cmds) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  need(url && token, 503, 'not_configured');
  const res = await fetch(`${url.replace(/\/$/, '')}/multi-exec`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds),
    signal: AbortSignal.timeout(8000),
  });
  const out = await res.json();
  if (!res.ok || !Array.isArray(out)) throw new Error(`redis ${res.status}: ${out && out.error}`);
  return out.map((r) => { if (r.error) throw new Error(`redis: ${r.error}`); return r.result; });
}

async function limit(name, id, max, seconds) {
  const key = k('l', `${name}:${id}`);
  const [, n] = await redis(['SET', key, 0, 'EX', seconds, 'NX'], ['INCR', key]);
  need(n <= max, 429, 'too_many');
}

const cleanName = (v) => {
  const name = typeof v === 'string' ? v.normalize('NFC').trim() : '';
  need(NAME_RE.test(name), 400, 'bad_name');
  return name;
};
const cleanCode = (v) => {
  const code = typeof v === 'string' ? v.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
  need(CODE_RE.test(code), 400, 'bad_code');
  return code;
};
function cleanSave(save) {
  need(save && typeof save === 'object' && !Array.isArray(save), 400, 'bad_save');
  const data = JSON.stringify(save);
  need(Buffer.byteLength(data) <= MAX_SAVE, 413, 'bad_save');
  const nums = save.trophies && typeof save.trophies === 'object' ? Object.values(save.trophies) : [];
  const trophies = nums.reduce((a, b) => a + Math.min(99999, Math.max(0, Math.floor(Number(b)) || 0)), 0);
  const hero = typeof save.hero === 'string' && /^[a-z0-9_-]{1,24}$/i.test(save.hero) ? save.hero : 'luna';
  return { data, trophies, hero };
}

async function auth(body, ...fields) {
  const uid = cleanCode(body.uid);
  const [name, hash, ...rest] = (await redis(['HMGET', k('u', uid), 'name', 'hash', ...fields]))[0];
  const given = Buffer.from(sha(String(body.key || '')));
  need(hash && crypto.timingSafeEqual(Buffer.from(hash), given), 401, 'unauthorized');
  return { uid, name, rest };
}
const mail = (raw) => {
  const m = raw ? JSON.parse(raw) : null;
  return m && Date.now() - m.at < MAIL_TTL ? m : null;
};
const nameKey = (name) => k('n', name.toLowerCase());
async function needFriend(uid, code) {
  const [ok] = await redis(['SISMEMBER', k('f', uid), code]);
  need(ok, 403, 'not_friend');
}

// 다른 기기가 먼저 저장했으면(rev 불일치) 덮어쓰지 않고 그쪽 데이터를 돌려줌
const SAVE_LUA = `
local rev = tonumber(redis.call('HGET', KEYS[1], 'rev') or '0')
if rev ~= tonumber(ARGV[1]) then return {0, rev, redis.call('HGET', KEYS[1], 'data')} end
redis.call('HSET', KEYS[1], 'rev', rev + 1, 'data', ARGV[2])
redis.call('HSET', KEYS[2], 'trophies', ARGV[3], 'hero', ARGV[4], 'seen', ARGV[5])
return {1, rev + 1}`;

async function profiles(ids) {
  if (!ids.length) return [];
  const rows = await redis(...ids.map((id) => ['HMGET', k('u', id), 'name', 'trophies', 'hero', 'seen']));
  return rows.map(([name, trophies, hero, seen], i) => ({ code: ids[i], name, trophies: Number(trophies) || 0, hero, seen: Number(seen) || 0 }));
}
async function friendList(uid) {
  const [friends, requests] = await redis(['SMEMBERS', k('f', uid)], ['SMEMBERS', k('r', uid)]);
  const people = await profiles([...friends, ...requests]);
  return {
    friends: people.slice(0, friends.length).filter((p) => p.name).sort((a, b) => b.trophies - a.trophies),
    requests: people.slice(friends.length).filter((p) => p.name),
  };
}

const link = (a, b) => redis(['SREM', k('r', a), b], ['SREM', k('r', b), a], ['SADD', k('f', a), b], ['SADD', k('f', b), a]);

// 이름 + 비밀번호로 들어가기: 계정 열쇠를 비밀번호로 잠가 두고(pw 칸), 비밀번호가 맞으면 풀어서 돌려줌
const loginKey = (name) => k('w', name.toLowerCase());
const cleanPassword = (v) => {
  const pw = typeof v === 'string' ? v.normalize('NFC').trim() : '';
  need(pw.length >= 4 && pw.length <= 20, 400, 'bad_password');
  return pw;
};
const stretch = (pw, salt) => new Promise((ok, no) => crypto.scrypt(pw, salt, 32, (e, key) => (e ? no(e) : ok(key))));
async function lock(key, pw) {
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', await stretch(pw, salt), iv);
  const data = Buffer.concat([c.update(key, 'utf8'), c.final()]);
  return [salt, iv, c.getAuthTag(), data].map((b) => b.toString('base64')).join('.');
}
async function unlock(locked, pw) {
  const [salt, iv, tag, data] = locked.split('.').map((s) => Buffer.from(s, 'base64'));
  const d = crypto.createDecipheriv('aes-256-gcm', await stretch(pw, salt), iv, { authTagLength: 16 });
  d.setAuthTag(tag);
  try { return Buffer.concat([d.update(data), d.final()]).toString('utf8'); } catch (_) { return null; }
}
async function claimName(uid, name) {
  const [, owner] = await redis(['SET', loginKey(name), uid, 'NX'], ['GET', loginKey(name)]);
  need(owner === uid, 409, 'name_taken');
}

// ───── 상점 (토스페이먼츠) ─────
// 가격은 반드시 서버가 정함. 열쇠는 Vercel 환경 변수에만 두고, 진짜 사이트에서는 실결제(live) 열쇠가 있어야 상점이 열림
const ITEMS = {
  coin: { name: '코인 1,000개', coin: 1000, sp: 0, price: 2000 },
  sp: { name: 'SP 1,000개', coin: 0, sp: 1000, price: 2000 },
};
function tossKeys() {
  const client = (process.env.TOSS_CLIENT_KEY || '').trim(), secret = (process.env.TOSS_SECRET_KEY || '').trim();
  const a = /^(test|live)_ck_/.exec(client), b = /^(test|live)_sk_/.exec(secret);
  if (!a || !b || a[1] !== b[1]) return null;
  const test = a[1] === 'test';
  return test && process.env.VERCEL_ENV === 'production' ? null : { client, secret, test };
}
async function toss(path, secret, body, idem) {
  const res = await fetch((process.env.TOSS_API || 'https://api.tosspayments.com') + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Basic ' + Buffer.from(secret + ':').toString('base64'), 'Content-Type': 'application/json', ...(idem ? { 'Idempotency-Key': idem } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  return { status: res.status, data: await res.json() };
}
// 한 주문은 몇 번을 확인해도 한 번만 지급
const PAID_LUA = `
redis.call('SREM', KEYS[3], ARGV[1])
if redis.call('HGET', KEYS[1], 'status') == 'paid' then return 0 end
redis.call('HSET', KEYS[1], 'status', 'paid', 'paidAt', ARGV[4])
redis.call('HINCRBY', KEYS[2], 'coin', ARGV[2])
redis.call('HINCRBY', KEYS[2], 'sp', ARGV[3])
return 1`;
// 토스에 최종 승인을 요청하고 지급. 'paid' 지급됨, 'failed' 돈이 안 나감, 'wait' 아직 모름(다음에 다시 확인)
async function settle(uid, orderId) {
  const keys = tossKeys();
  const [[owner, item, amount, payKey, status]] = await redis(['HMGET', k('o', orderId), 'uid', 'item', 'amount', 'payKey', 'status']);
  need(owner === uid && ITEMS[item], 404, 'no_order');
  if (status === 'paid' || status === 'failed') { await redis(['SREM', k('q', uid), orderId]); return status; }
  if (!keys || !payKey) return 'wait';
  const good = (r) => r.status === 200 && r.data.status === 'DONE' && r.data.orderId === orderId && r.data.totalAmount === Number(amount) && r.data.currency === 'KRW';
  try {
    let r = await toss('/v1/payments/confirm', keys.secret, { paymentKey: payKey, orderId, amount: Number(amount) }, orderId);
    const refused = r.status >= 400 && r.status < 500 && ![401, 408, 409, 429].includes(r.status);
    // 이미 승인된 주문을 다시 확인하는 경우도 있으니 실제 상태를 조회해서 판단
    if (!good(r)) r = await toss('/v1/payments/' + encodeURIComponent(payKey), keys.secret);
    if (good(r)) {
      await redis(['EVAL', PAID_LUA, 3, k('o', orderId), k('b', uid), k('q', uid), orderId, ITEMS[item].coin, ITEMS[item].sp, Date.now()]);
      return 'paid';
    }
    if (!refused || r.status >= 500 || (r.data.status === 'DONE' && r.data.orderId === orderId)) return 'wait';
  } catch (e) { console.error('toss', e.message); return 'wait'; }
  await redis(['HSET', k('o', orderId), 'status', 'failed'], ['SREM', k('q', uid), orderId]);
  return 'failed';
}
async function boughtBy(uid) {
  const [[coin, sp]] = await redis(['HMGET', k('b', uid), 'coin', 'sp']);
  return { coin: Number(coin) || 0, sp: Number(sp) || 0 };
}

const OPS = {
  // 상점 열기: 열렸는지, 가격, 지금까지 산 양. 확인이 덜 끝난 결제가 있으면 여기서 마저 확인
  async shop(body) {
    const { uid } = await auth(body), keys = tossKeys();
    const [waiting] = await redis(['SMEMBERS', k('q', uid)]);
    if (keys && waiting.length) { await limit('settle', uid, 60, 3600); await Promise.all(waiting.slice(0, 5).map((id) => settle(uid, id))); }
    return { open: !!keys, test: !!(keys && keys.test), items: Object.entries(ITEMS).map(([id, it]) => ({ id, ...it })), bought: await boughtBy(uid) };
  },
  async order(body) {
    const { uid } = await auth(body), keys = tossKeys();
    need(keys, 503, 'shop_closed');
    need(typeof body.item === 'string' && Object.hasOwn(ITEMS, body.item), 400, 'bad_item');
    await limit('order', uid, 20, 3600);
    const it = ITEMS[body.item], orderId = 'csa-' + randomCode(20);
    await redis(['HSET', k('o', orderId), 'uid', uid, 'item', body.item, 'amount', it.price, 'status', 'new', 'at', Date.now()], ['EXPIRE', k('o', orderId), 86400]);
    return { orderId, clientKey: keys.client, name: it.name, amount: it.price, customerKey: sha('toss:' + uid).slice(0, 40) };
  },
  // 결제창에서 돌아온 뒤: 금액을 주문과 맞춰 보고 최종 승인
  async pay(body) {
    const { uid } = await auth(body);
    need(/^csa-[A-Z0-9]{20}$/.test(body.orderId) && typeof body.paymentKey === 'string' && /^[\w=-]{1,200}$/.test(body.paymentKey), 400, 'no_order');
    await limit('settle', uid, 60, 3600);
    const id = body.orderId, [[owner, amount, payKey]] = await redis(['HMGET', k('o', id), 'uid', 'amount', 'payKey']);
    need(owner === uid, 404, 'no_order');
    need(Number(body.amount) === Number(amount), 400, 'bad_amount');
    if (!payKey) await redis(['HSETNX', k('o', id), 'payKey', body.paymentKey], ['PERSIST', k('o', id)], ['SADD', k('q', uid), id]);
    return { status: await settle(uid, id), bought: await boughtBy(uid) };
  },
  // 이 이름으로 들어갈 수 있는 계정이 있는지
  async lookup(body, ip) {
    const name = cleanName(body.name);
    await limit('look', sha(ip).slice(0, 16), 60, 3600);
    const [n] = await redis(['EXISTS', loginKey(name)]);
    return { login: n === 1 };
  },
  async login(body, ip) {
    const name = cleanName(body.name), pw = cleanPassword(body.password), id = sha(name.toLowerCase()).slice(0, 16);
    await limit('log', `${id}:${sha(ip).slice(0, 16)}`, 10, 3600);
    await limit('log', id, 30, 3600);
    const [uid] = await redis(['GET', loginKey(name)]);
    const [locked] = uid ? (await redis(['HGET', k('u', uid), 'pw'])) : [null];
    const key = locked && await unlock(locked, pw);
    need(key, 401, 'wrong_password');
    return { uid, key };
  },
  async setpw(body) {
    const me = await auth(body), pw = cleanPassword(body.password);
    await limit('setpw', me.uid, 20, 3600);
    await claimName(me.uid, me.name);
    await redis(['HSET', k('u', me.uid), 'pw', await lock(body.key, pw)]);
    return { ok: true };
  },
  async register(body, ip) {
    const name = cleanName(body.name), s = cleanSave(body.save);
    await limit('reg', sha(ip).slice(0, 16), 20, 3600);
    const uid = randomCode(8), key = randomCode(20);
    const [isNew] = await redis(['HSETNX', k('u', uid), 'hash', sha(key)]);
    need(isNew === 1, 503, 'try_again');
    await redis(
      ['HSET', k('u', uid), 'name', name, 'trophies', s.trophies, 'hero', s.hero, 'seen', Date.now()],
      ['HSET', k('s', uid), 'rev', 1, 'data', s.data], ['SADD', nameKey(name), uid],
    );
    return { uid, key, name, rev: 1 };
  },
  async load(body) {
    const me = await auth(body, 'pw');
    const [[rev, data], requests] = await redis(
      ['HMGET', k('s', me.uid), 'rev', 'data'], ['SCARD', k('r', me.uid)], ['HSET', k('u', me.uid), 'seen', Date.now()],
      ['SADD', nameKey(me.name), me.uid],
    );
    return { name: me.name, rev: Number(rev) || 0, save: data ? JSON.parse(data) : null, requests, pw: Boolean(me.rest[0]) };
  },
  async save(body) {
    const me = await auth(body), s = cleanSave(body.save);
    const [[ok, rev, data], requests] = await redis(
      ['EVAL', SAVE_LUA, 2, k('s', me.uid), k('u', me.uid), Math.floor(Number(body.rev)) || 0, s.data, s.trophies, s.hero, Date.now()],
      ['SCARD', k('r', me.uid)],
    );
    return ok ? { rev, requests } : { conflict: true, rev, save: data ? JSON.parse(data) : null, requests };
  },
  async rename(body) {
    const me = await auth(body, 'pw'), name = cleanName(body.name);
    if (me.rest[0] && loginKey(name) !== loginKey(me.name)) {
      await claimName(me.uid, name);
      await redis(['DEL', loginKey(me.name)]);
    }
    await redis(['HSET', k('u', me.uid), 'name', name], ['SREM', nameKey(me.name), me.uid], ['SADD', nameKey(name), me.uid]);
    return { name };
  },
  // 이름으로 찾기: 내 친구를 먼저, 없으면 같은 이름을 쓰는 다른 사람들
  async find(body) {
    const { uid } = await auth(body), name = cleanName(body.name).toLowerCase();
    await limit('find', uid, 60, 3600);
    const same = (p) => p.name && p.name.toLowerCase() === name;
    const friends = (await friendList(uid)).friends.filter(same);
    if (friends.length) return { people: friends.map((p) => ({ ...p, friend: true })) };
    const [ids] = await redis(['SRANDMEMBER', nameKey(name), 10]);
    return { people: (await profiles(ids.filter((id) => id !== uid))).filter(same).map((p) => ({ ...p, friend: false })) };
  },
  async friends(body) { return friendList((await auth(body)).uid); },
  async add(body) {
    const { uid } = await auth(body), code = cleanCode(body.code);
    need(code !== uid, 400, 'self');
    await limit('add', uid, 40, 3600);
    const [exists, already, theyAsked, mine, theirs, waiting] = await redis(
      ['EXISTS', k('u', code)], ['SISMEMBER', k('f', uid), code], ['SISMEMBER', k('r', uid), code],
      ['SCARD', k('f', uid)], ['SCARD', k('f', code)], ['SCARD', k('r', code)],
    );
    need(exists, 404, 'no_player');
    need(!already, 409, 'already');
    need(mine < MAX_FRIENDS && theirs < MAX_FRIENDS && waiting < MAX_REQUESTS, 409, 'full');
    if (theyAsked) await link(uid, code); else await redis(['SADD', k('r', code), uid], ['HSET', k('u', code), 'req', Date.now()]); // req: 로비에 새 요청을 바로 알림
    return { accepted: !!theyAsked, ...(await friendList(uid)) };
  },
  async accept(body) {
    const { uid } = await auth(body), code = cleanCode(body.code);
    const [asked, mine, theirs] = await redis(['SISMEMBER', k('r', uid), code], ['SCARD', k('f', uid)], ['SCARD', k('f', code)]);
    need(asked, 404, 'no_request');
    need(mine < MAX_FRIENDS && theirs < MAX_FRIENDS, 409, 'full');
    await link(uid, code);
    return friendList(uid);
  },
  async reject(body) {
    const { uid } = await auth(body);
    await redis(['SREM', k('r', uid), cleanCode(body.code)]);
    return friendList(uid);
  },
  async remove(body) {
    const { uid } = await auth(body), code = cleanCode(body.code);
    await redis(['SREM', k('f', uid), code], ['SREM', k('f', code), uid]);
    return friendList(uid);
  },
  // 로비에서 몇 초마다 부르므로 Redis 명령을 하나만 씀
  async poll(body) {
    const { uid, rest } = await auth(body, 'inv', 'sig', 'req');
    if (body.seen) await redis(['HSET', k('u', uid), 'seen', Date.now()]);
    return { inv: mail(rest[0]), sig: mail(rest[1]), req: Number(rest[2]) || 0 };
  },
  async invite(body) {
    const { uid, name } = await auth(body), code = cleanCode(body.code);
    need(MATCH_KINDS.includes(body.kind), 400, 'bad_kind');
    await needFriend(uid, code);
    await limit('inv', uid, 60, 3600);
    const id = randomCode(12);
    await redis(['HSET', k('u', code), 'inv', JSON.stringify({ id, from: uid, name, kind: body.kind, at: Date.now() })]);
    return { id };
  },
  async signal(body) {
    const { uid } = await auth(body), code = cleanCode(body.code);
    need(SIGNALS.includes(body.type) && /^[A-Z0-9]{12}$/.test(body.id), 400, 'bad_signal');
    const sdp = typeof body.sdp === 'string' ? body.sdp : '';
    need(sdp.length <= MAX_SIGNAL, 413, 'bad_signal');
    await needFriend(uid, code);
    await redis(['HSET', k('u', code), 'sig', JSON.stringify({ id: body.id, from: uid, type: body.type, sdp, at: Date.now() })],
      // 대답했거나 취소된 초대는 다시 뜨지 않게 지움 (답신 'answer'는 이미 지워진 뒤라 상관없음)
      ['HDEL', k('u', body.type === 'cancel' ? code : uid), 'inv']);
    return { ok: true };
  },
};

async function readBody(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  let raw = '';
  for await (const chunk of req) { raw += chunk; need(raw.length < 64000, 413, 'too_large'); }
  return JSON.parse(raw);
}

module.exports = async (req, res) => {
  const send = (status, obj) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(obj));
  };
  try {
    if (req.method === 'GET') { await redis(['PING']); return send(200, { ok: true }); } // 상태 확인
    need(req.method === 'POST', 405, 'method');
    let body;
    try { body = await readBody(req); } catch (e) { if (e instanceof ApiError) throw e; throw new ApiError(400, 'bad_json'); }
    need(body && typeof body === 'object' && Object.hasOwn(OPS, body.op), 400, 'bad_op');
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
    send(200, await OPS[body.op](body, ip));
  } catch (e) {
    if (e instanceof ApiError) return send(e.status, { error: e.code });
    console.error(e);
    send(500, { error: 'server' });
  }
};

// 중계 서버(api/ws)에서 씀: 본인이 맞고 서로 친구인지 한 번에 확인
module.exports.checkPair = async (body) => {
  const uid = cleanCode(body.uid), peer = cleanCode(body.peer);
  need(uid !== peer, 400, 'bad_code');
  const [[hash], friend] = await redis(['HMGET', k('u', uid), 'hash'], ['SISMEMBER', k('f', uid), peer]);
  need(hash && crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(sha(String(body.key || '')))), 401, 'unauthorized');
  need(friend, 403, 'not_friend');
  return [uid, peer];
};
