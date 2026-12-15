// Tes router: (1) kalau BASELINE_DIR diisi, bandingkan endpoint ASLI vs router (status, isi, header); (2) perilaku router. Jalankan: node tests/router.test.js
// Membandingkan status, isi respons, dan header untuk tiap skenario.
const Module = require('module'), path = require('path');
const NEW = path.resolve(__dirname, '..'), OLD = process.env.BASELINE_DIR; // BASELINE_DIR = folder proyek ASLI (sebelum optimasi) untuk perbandingan; tanpa itu hanya perilaku router yang diuji
const store = new Map();
const ref = (p) => ({ path: p, collection: (n) => col(p + '/' + n),
  async get() { const d = store.get(p); return { exists: d !== undefined, id: p.split('/').pop(), data: () => d, ref: ref(p) }; },
  async set(v) { store.set(p, JSON.parse(JSON.stringify(v))); }, async update(v) { store.set(p, Object.assign({}, store.get(p), v)); }, async delete() { store.delete(p); } });
function col(p) { let flt = [], ord = null, lim = 1e9; const q = {
  doc: (id) => ref(p + '/' + id), async add(v) { const id = 'L' + store.size; await ref(p + '/' + id).set(v); return ref(p + '/' + id); },
  where(f, o, v) { flt.push([f, o, v]); return q; }, orderBy(f, d) { ord = [f, d]; return q; }, limit(n) { lim = n; return q; },
  async get() { let docs = [...store.keys()].filter((k) => k.startsWith(p + '/') && k.slice(p.length + 1).indexOf('/') < 0).sort().map((k) => ({ id: k.split('/').pop(), data: () => store.get(k), ref: ref(k), exists: true }));
    flt.forEach(([f, o, v]) => { docs = docs.filter((d) => o === '>' ? d.data()[f] > v : d.data()[f] === v); });
    if (ord) docs.sort((a, b) => ord[1] === 'desc' ? b.data()[ord[0]] - a.data()[ord[0]] : a.data()[ord[0]] - b.data()[ord[0]]);
    docs = docs.slice(0, lim); return { docs, size: docs.length, empty: !docs.length, forEach: (f) => docs.forEach(f) }; } }; return q; }
const db = { collection: (n) => col(n), async runTransaction(fn) { return fn({ get: (r) => r.get(), set: (r, v) => r.set(v), update: (r, v) => r.update(v) }); } };
const USERS = { 'known@x': { uid: 'kn1' } };
const auth = { async verifyIdToken(t) { if (t === 'bad') { const e = new Error('x'); e.code = 'auth/invalid-id-token'; throw e; } const [uid, email, ver] = t.split('|'); return { uid, email, email_verified: ver === '1', auth_time: 1 }; },
  async getUserByEmail(e) { if (USERS[e]) return USERS[e]; throw new Error('no user'); } };
const fake = { 'firebase-admin/app': { initializeApp: () => ({}), getApps: () => [], getApp: () => ({}), cert: (x) => x }, 'firebase-admin/auth': { getAuth: () => auth }, 'firebase-admin/firestore': { getFirestore: () => db } };
const orig = Module._load; Module._load = function (r, ...a) { return fake[r] || orig.call(this, r, ...a); };
Date.now = () => 1800000000000; const _origErr = console.error; console.error = () => {};

const ENV_ON = { FIREBASE_SERVICE_ACCOUNT: '{"private_key":"-----BEGIN PRIVATE KEY-----x","project_id":"p","client_email":"a@b"}', FIREBASE_WEB_CONFIG: '{"apiKey":"K","projectId":"p"}', ADMIN_EMAILS: 'admin@x', CHECK_KEY: 'ck', LOGIN_GOOGLE: '1', LINK_DOMAIN: 'obrolan.chat' };
const ENV_KEYS = [...Object.keys(ENV_ON), 'ANDROID_ASSETLINKS_JSON', 'ANDROID_PACKAGE_NAME', 'ANDROID_SHA256_FINGERPRINTS', 'SESSION_ENFORCE'];
function setEnv(e) { ENV_KEYS.forEach((k) => delete process.env[k]); Object.assign(process.env, e); }
function fresh(root) { Object.keys(require.cache).forEach((k) => { if (k.startsWith(root + '/api/')) delete require.cache[k]; }); }
function mkRes() { const r = { code: 200, headers: {}, body: undefined, sent: false };
  r.setHeader = (k, v) => { r.headers[String(k).toLowerCase()] = v; }; r.status = (c) => { r.code = c; return r; };
  r.json = (j) => { r.body = j; r.sent = true; return r; }; r.send = (s) => { r.body = s; r.sent = true; return r; }; r.end = (s) => { r.body = s; r.sent = true; return r; }; return r; }
const FP = Array(32).fill('AB').join(':');
const AUTH = (u) => ({ authorization: 'Bearer ' + u });
// [nama, metode, url, header, body]
const S = (m, url, headers, body) => ({ m, url, h: headers || {}, b: body });
const longChat = { id: 'chat-123', title: 'Judul', recs: [{ t: 'me', text: 'halo', ts: 5 }, { t: 'zzz', text: 'x'.repeat(5000) }], turns: [{ role: 'user', content: 'a' }, { role: 'x', content: 'b' }] };
const SEEDS = () => { store.clear(); store.set('usernames/faisal', { uid: 'u9' }); store.set('profiles/u9', { linkOn: true, username: 'faisal', name: 'Faisal' }); store.set('invites/ABCDEFGHJK', { uid: 'u9' }); };
const GROUPS = [
  { env: ENV_ON, steps: [
    // admin
    S('GET', '/api/admin'), S('GET', '/api/admin', { authorization: 'Bearer bad' }), S('GET', '/api/admin', AUTH('u1|u1@x|1')), S('GET', '/api/admin', AUTH('a1|admin@x|1')), S('GET', '/api/admin', AUTH('a1|admin@x|0')),
    S('POST', '/api/admin', AUTH('a1|admin@x|1'), { email: 'bukan-email', plan: 'pro' }), S('POST', '/api/admin', AUTH('a1|admin@x|1'), { email: 'known@x', plan: 'gold' }),
    S('POST', '/api/admin', AUTH('a1|admin@x|1'), { email: 'nobody@x', plan: 'pro' }), S('POST', '/api/admin', AUTH('a1|admin@x|1'), { email: 'known@x', plan: 'pro', days: 9999 }),
    S('POST', '/api/admin', AUTH('a1|admin@x|1'), { email: 'KNOWN@x ', plan: 'check' }), S('POST', '/api/admin', AUTH('a1|admin@x|1'), { email: 'known@x', plan: 'free' }), S('PUT', '/api/admin', AUTH('a1|admin@x|1')),
    // quota
    S('GET', '/api/quota'), S('GET', '/api/quota', AUTH('u1|u1@x|1')), S('PUT', '/api/quota', AUTH('u1|u1@x|1')), S('POST', '/api/quota', AUTH('u1|u1@x|1'), { kind: 'zzz' }), S('POST', '/api/quota', AUTH('u1|u1@x|1')),
    ...Array(6).fill(0).map(() => S('POST', '/api/quota', AUTH('u1|u1@x|1'), { kind: 'photo' })), S('GET', '/api/quota', AUTH('u1|u1@x|1')),
    // sync
    S('GET', '/api/sync'), S('GET', '/api/sync', AUTH('u2|u2@x|1')), S('POST', '/api/sync', AUTH('u2|u2@x|1'), { chat: longChat }), S('GET', '/api/sync', AUTH('u2|u2@x|1')),
    S('POST', '/api/sync', AUTH('u2|u2@x|1'), { chat: { id: '!!' } }), S('POST', '/api/sync', AUTH('u2|u2@x|1'), {}), S('POST', '/api/sync', AUTH('u2|u2@x|1'), { op: 'delete', id: 'x' }),
    S('POST', '/api/sync', AUTH('u2|u2@x|1'), { op: 'delete', id: 'chat-123' }), S('GET', '/api/sync', AUTH('u2|u2@x|1')), S('DELETE', '/api/sync', AUTH('u2|u2@x|1')),
    // config
    S('GET', '/api/config', {}, undefined), { m: 'GET', url: '/api/config?check=1', q: { check: '1' } }, { m: 'GET', url: '/api/config?check=1&key=ck', q: { check: '1', key: 'ck' } }, { m: 'GET', url: '/api/config?check=1&key=salah', q: { check: '1', key: 'salah' } },
    { m: 'POST', url: '/api/config', q: {} },
    // links publik
    { m: 'GET', url: '/api/links?u=faisal', q: { u: 'faisal' } }, { m: 'GET', url: '/api/links?code=abcdefghjk', q: { code: 'abcdefghjk' } }, { m: 'GET', url: '/api/links?u=tidakada', q: { u: 'tidakada' } },
    { m: 'GET', url: '/api/links', q: {} }, { m: 'POST', url: '/api/links', q: {} }, { m: 'GET', url: '/api/links?u=@faisal', q: { u: '@faisal' } },
    ...Array(62).fill(0).map(() => ({ m: 'GET', url: '/api/links?u=faisal', q: { u: 'faisal' }, h: { 'x-forwarded-for': '9.9.9.9' } })),
    // assetlinks
    S('GET', '/api/assetlinks'),
  ] },
  { env: Object.assign({}, ENV_ON, { ANDROID_ASSETLINKS_JSON: '[{"relation":["x"],"target":{"a":1}}]' }), steps: [S('GET', '/api/assetlinks')] },
  { env: Object.assign({}, ENV_ON, { ANDROID_PACKAGE_NAME: 'com.faisal.app', ANDROID_SHA256_FINGERPRINTS: FP + ', ZZ' }), steps: [S('GET', '/api/assetlinks'), S('POST', '/api/assetlinks')] },
  { env: Object.assign({}, ENV_ON, { ANDROID_PACKAGE_NAME: 'bukan paket', ANDROID_SHA256_FINGERPRINTS: 'AA:BB' }), steps: [S('GET', '/api/assetlinks')] },
  // login dimatikan (tanpa env Firebase)
  { env: {}, steps: [S('GET', '/api/admin'), S('GET', '/api/quota'), S('GET', '/api/sync'), S('GET', '/api/config'), { m: 'GET', url: '/api/config?check=1&key=x', q: { check: '1', key: 'x' } }, { m: 'GET', url: '/api/links?u=faisal', q: { u: 'faisal' } }, S('POST', '/api/links'), S('GET', '/api/assetlinks')] },
  { env: Object.assign({}, ENV_ON, { SESSION_ENFORCE: '1' }), steps: [S('GET', '/api/quota', AUTH('u1|u1@x|1')), S('GET', '/api/sync', AUTH('u1|u1@x|1'))] },
];
async function run(root, viaRouter, g) {
  setEnv(g.env); fresh(root); SEEDS();
  const router = viaRouter ? require(root + '/api/[...path].js') : null; const out = [];
  for (const s of g.steps) {
    const name = s.url.split('?')[0].split('/').pop(); const req = { method: s.m, url: s.url, headers: s.h || {}, body: s.b, query: s.q || {} };
    const res = mkRes(); let err = null;
    try { await (viaRouter ? router(req, res) : require(root + '/api/' + name + '.js')(req, res)); } catch (e) { err = String(e && e.message).slice(0, 80); }
    out.push(JSON.stringify({ step: s.m + ' ' + s.url, code: res.code, body: res.body, headers: res.headers, err }));
  }
  return out;
}
(async () => {
  let ok = 0, bad = 0, n = 0;
  for (const g of GROUPS) {
    if (!OLD) continue; const a = await run(OLD, false, g), b = await run(NEW, true, g);
    a.forEach((x, i) => { n++; if (x === b[i]) ok++; else { bad++; console.log('BEDA:\n  asli  ', x.slice(0, 300), '\n  router', b[i].slice(0, 300)); } });
  }
  console.log(`Perbandingan asli vs router: ${ok}/${n} identik, ${bad} beda`);
  // --- perilaku khusus router ---
  setEnv(ENV_ON); fresh(NEW); SEEDS(); const router = require(NEW + '/api/[...path].js'); let rk = 0, rb = 0;
  const t = async (nm, req, want) => { const res = mkRes(); await router(Object.assign({ method: 'GET', headers: {}, query: {} }, req), res); const good = res.code === want; good ? rk++ : rb++; console.log((good ? '  OK   ' : '  GAGAL ') + nm + ' -> ' + res.code); };
  await t('/api/tidakada -> 404', { url: '/api/tidakada' }, 404);
  await t('/api/constructor -> 404 (bukan properti prototipe)', { url: '/api/constructor' }, 404);
  await t('/api/__proto__ -> 404', { url: '/api/__proto__' }, 404);
  await t('/api/config/extra -> 404', { url: '/api/config/extra' }, 404);
  await t('/api/ (kosong) -> 404', { url: '/api/' }, 404);
  await t('/api/config/ (slash akhir) -> 200', { url: '/api/config/' }, 200);
  await t('/api/%63onfig (di-encode) -> 200', { url: '/api/%63onfig' }, 200);
  await t('/.well-known/assetlinks.json -> 200', { url: '/.well-known/assetlinks.json' }, 200);
  await t('cadangan req.query.path=[config] -> 200', { url: '/x', query: { path: ['config'] } }, 200);
  await t('cadangan req.query.path=[config,x] -> 404', { url: '/x', query: { path: ['config', 'x'] } }, 404);
  console.log(`Perilaku router: ${rk} OK, ${rb} gagal`);
  process.exit(bad || rb ? 1 : 0);
})();
