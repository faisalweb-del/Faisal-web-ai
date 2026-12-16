'use strict';
// Perangkat & Aktivitas Login: sesi per perangkat, deteksi login baru, riwayat, pencabutan sesi.
// Tidak menyimpan alamat IP; lokasi hanya negara/wilayah/kota perkiraan dari header Vercel.
const crypto = require('crypto');
const L = require('./_lib');
const S = require('./_session');

const FRESH_SEC = 900;        // login interaktif (password/Google) dalam 15 menit terakhir = pemilik memegang kredensial
const KEEP_LOG_MS = 90 * 86400000, KEEP_REVOKED_MS = 30 * 86400000;
const PUSH_HOSTS = /^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w-]+\.push\.apple\.com|web\.push\.apple\.com|[\w.-]*\.notify\.windows\.com)$/;

const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
function loc(req) {
  const h = (req.headers) || {}, dec = (v) => { try { return decodeURIComponent(String(v || '')); } catch (e) { return ''; } };
  const cc = clean(h['x-vercel-ip-country'], 2).toUpperCase(), reg = clean(dec(h['x-vercel-ip-country-region']), 40), city = clean(dec(h['x-vercel-ip-city']), 60);
  let country = '';
  try { country = cc ? (new Intl.DisplayNames(['id'], { type: 'region' }).of(cc) || cc) : ''; } catch (e) { country = cc; }
  return { cc, country, region: reg, city };
}
const locText = (d) => [d.city, d.region && d.region !== d.city ? d.region : '', d.country].filter(Boolean).join(', ') || 'Tidak diketahui';
function describe(info, req) {
  const ua = String((req.headers && req.headers['user-agent']) || '');
  const i = info && typeof info === 'object' ? info : {};
  let os = clean(i.os, 20), osv = clean(i.osv, 20), model = clean(i.model, 40), browser = clean(i.browser, 30), bv = clean(i.bv, 20);
  if (!os) os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iOS/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : '';
  if (!osv) { const m = /Android (\d+[\d.]*)/.exec(ua) || /OS (\d+[_\d]*)/.exec(ua); if (m) osv = m[1].replace(/_/g, '.'); }
  if (!browser) { const m = /(Edg|Firefox|Chrome|Safari)\/([\d.]+)/.exec(ua); if (m) { browser = m[1] === 'Edg' ? 'Edge' : m[1]; bv = bv || m[2].split('.')[0]; } }
  if (!model && /Android/i.test(ua)) { const m = /Android [\d.]+; ([^;)]+)/.exec(ua); if (m && m[1] !== 'K') model = clean(m[1], 40); }
  const app = clean(i.app, 20), standalone = !!i.pwa;
  const name = model || ((os || 'Perangkat') + (osv ? ' ' + osv : ''));
  return { name, model, os, osv, browser, bv, app, pwa: standalone, tz: clean(i.tz, 50) };
}
const view = (id, d, me) => ({ sid: id, me: id === me, name: d.name, model: d.model || '', os: d.os || '', osv: d.osv || '', browser: d.browser || '', bv: d.bv || '', app: d.app || '', pwa: !!d.pwa, country: d.country || '', city: d.city || '', region: d.region || '', loc: locText(d), tz: d.tz || '', created: d.created || 0, last: d.last || 0, status: d.status, acked: !!d.acked, fresh: !!d.fresh });

async function pushSecurity(db, uid, payload) {
  let w; try { w = require('web-push'); } catch (e) { return; }
  try {
    const pcol = db.collection('profiles').doc(uid).collection('push'), snap = await pcol.get(); if (!snap.size) return;
    const k = await db.collection('config').doc('vapid').get(); if (!k.exists || !k.data().publicKey) return;
    const h = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
    w.setVapidDetails(h ? 'https://' + h : 'mailto:admin@example.com', k.data().publicKey, k.data().privateKey);
    const body = JSON.stringify(payload);
    await Promise.all(snap.docs.filter((d) => { try { const u = new URL(String((d.data().sub || {}).endpoint || '')); return u.protocol === 'https:' && PUSH_HOSTS.test(u.hostname); } catch (e) { return false; } }).slice(0, 5).map(async (d) => {
      try { await w.sendNotification(d.data().sub, body, { TTL: 86400, urgency: 'high' }); } catch (e) { if (e && (e.statusCode === 404 || e.statusCode === 410)) { try { await pcol.doc(d.id).delete(); } catch (x) {} } }
    }));
  } catch (e) { console.error('push keamanan gagal', e && e.message); }
}
async function addLog(db, uid, o) { try { await db.collection('sessions').doc(uid).collection('log').add(Object.assign({ t: Date.now() }, o)); } catch (e) {} }

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return L.bad(res, 405, 'Gunakan POST.');
  const b = (req.body && typeof req.body === 'object') ? req.body : {}, op = String(b.op || '');
  if (op === 'session' || op === 'status') req._skipSession = true;   // dua operasi ini harus bisa jalan sebelum sesi sah
  let user; try { user = await L.getUser(req); } catch (e) { return L.bad(res, 500, 'Server login bermasalah.'); }
  if (!user) return L.bad(res, 401, 'Harus login.', { code: 'login_required' });
  const uid = user.id, db = L.admin().firestore(), cur = S.parse(req), now = Date.now();

  try {
    if (op === 'status') {  // klien menanyakan keadaan sesinya setelah menerima 401
      const v = await S.state(req, uid, true);
      return res.status(200).json({ state: v.st });
    }

    if (op === 'session') {  // buat sesi untuk perangkat ini (atau perbarui kalau sudah ada)
      const v = await S.state(req, uid, true);
      const info = describe(b.info, req), where = loc(req);
      if (v.st === 'ok' || v.st === 'pending') { // sesi sudah ada: perbarui info, jangan buat baru
        await S.col(db, uid).doc(cur.sid).update(Object.assign({ last: now }, info, { country: where.country, region: where.region, city: where.city, cc: where.cc }));
        S.forget(uid, cur.sid);
      } else {
        if (v.st === 'revoked' && cur) return L.bad(res, 403, 'Sesi perangkat ini sudah diakhiri. Silakan masuk lagi.', { code: 'session_revoked' });
        // perlindungan percobaan berulang: maks 6 sesi baru per jam
        const recent = await db.collection('sessions').doc(uid).collection('log').where('t', '>', now - 3600000).get();
        if (recent.docs.filter((d) => d.data().kind === 'new').length >= 6) return L.bad(res, 429, 'Terlalu banyak login baru. Coba lagi nanti.', { code: 'too_many' });
        const all = await S.col(db, uid).get();
        const active = all.docs.filter((d) => d.data().status === 'active');
        const fresh = !!user.authTime && (now / 1000 - user.authTime) < FRESH_SEC;
        // akun belum pernah punya sesi: perangkat pertama dipercaya. Selain itu: login interaktif = aktif; tanpa login interaktif (token lama) = menunggu persetujuan
        const first = all.size === 0;
        const status = first || fresh ? 'active' : 'pending';
        const sid = crypto.randomBytes(16).toString('base64url'), secret = crypto.randomBytes(32).toString('base64url');
        await S.col(db, uid).doc(sid).set(Object.assign({ hash: S.hash(secret), created: now, last: now, status, fresh, acked: first, cc: where.cc, country: where.country, region: where.region, city: where.city }, info));
        await addLog(db, uid, { kind: 'new', sid, name: info.name, os: info.os, osv: info.osv, loc: locText(where), status, tz: info.tz });
        if (!first) pushSecurity(db, uid, { title: status === 'pending' ? 'Login baru menunggu persetujuan' : 'Login Baru Terdeteksi', body: 'Perangkat: ' + info.name + (info.os ? ' · ' + info.os + (info.osv ? ' ' + info.osv : '') : '') + ' · Lokasi perkiraan: ' + locText(where) + '. Kalau bukan Anda, periksa dan akhiri sesinya.', tag: 'sec-' + sid, url: '/?security=1' });
        return res.status(200).json({ sid, secret, status, isNew: !first, alert: null });
      }
      // peringatan untuk perangkat ini: login baru dari perangkat lain yang belum dikonfirmasi
      const all = await S.col(db, uid).get();
      const al = all.docs.filter((d) => d.id !== cur.sid && !d.data().acked && d.data().status !== 'revoked' && now - (d.data().created || 0) < 7 * 86400000).sort((a, c) => (c.data().created || 0) - (a.data().created || 0))[0];
      return res.status(200).json({ sid: cur.sid, status: v.st === 'pending' ? 'pending' : 'active', alert: al ? view(al.id, al.data(), cur.sid) : null });
    }

    // operasi berikut hanya untuk sesi yang aktif (getUser sudah memeriksa)
    if (op === 'devices') {
      const all = await S.col(db, uid).get(), me = cur ? cur.sid : '';
      const keep = [], rm = [];
      all.docs.forEach((d) => { const x = d.data(); if (x.status === 'revoked' && now - (x.revokedAt || 0) > KEEP_REVOKED_MS) rm.push(d.ref); else keep.push(view(d.id, x, me)); });
      rm.slice(0, 10).forEach((r) => r.delete().catch(() => {}));
      const lg = await db.collection('sessions').doc(uid).collection('log').orderBy('t', 'desc').limit(40).get();
      const old = lg.docs.filter((d) => now - (d.data().t || 0) > KEEP_LOG_MS); old.slice(0, 10).forEach((d) => d.ref.delete().catch(() => {}));
      return res.status(200).json({ me, devices: keep.filter((d) => d.status !== 'revoked').sort((a, c) => c.last - a.last), log: lg.docs.filter((d) => now - (d.data().t || 0) <= KEEP_LOG_MS).map((d) => d.data()) });
    }
    if (op === 'revoke' || op === 'approve' || op === 'deny') {
      const sid = String(b.sid || ''); if (!/^[A-Za-z0-9_-]{16,40}$/.test(sid)) return L.bad(res, 400, 'Perangkat tidak valid.');
      if (cur && sid === cur.sid && op !== 'revoke') return L.bad(res, 400, 'Tidak bisa pada perangkat ini.');
      if (cur && sid === cur.sid) return L.bad(res, 400, 'Untuk keluar dari perangkat ini, pakai Keluar dari akun.');
      const ref = S.col(db, uid).doc(sid), snap = await ref.get(); if (!snap.exists) return L.bad(res, 404, 'Perangkat tidak ditemukan.');
      const d = snap.data();
      if (op === 'approve') { if (d.status !== 'pending') return L.bad(res, 400, 'Perangkat ini tidak sedang menunggu.'); await ref.update({ status: 'active', acked: true }); await addLog(db, uid, { kind: 'approved', sid, name: d.name, loc: locText(d), tz: d.tz || '' }); }
      else { await ref.update({ status: 'revoked', revokedAt: now, acked: true }); await addLog(db, uid, { kind: op === 'deny' ? 'denied' : 'revoked', sid, name: d.name, loc: locText(d), tz: d.tz || '' }); }
      S.forget(uid, sid); return res.status(200).json({ ok: true });
    }
    if (op === 'revokeothers') {
      const all = await S.col(db, uid).get(); let n = 0;
      await Promise.all(all.docs.filter((d) => (!cur || d.id !== cur.sid) && d.data().status !== 'revoked').map(async (d) => { n++; await d.ref.update({ status: 'revoked', revokedAt: now, acked: true }); S.forget(uid, d.id); }));
      await addLog(db, uid, { kind: 'revoked_all', sid: cur ? cur.sid : '', name: String(n) });
      return res.status(200).json({ ok: true, count: n });
    }
    if (op === 'ack') {
      const all = await S.col(db, uid).get();
      await Promise.all(all.docs.filter((d) => !d.data().acked).map((d) => d.ref.update({ acked: true })));
      return res.status(200).json({ ok: true });
    }
    if (op === 'logout') {  // keluar dari perangkat ini: sesi dicabut di server
      if (cur) { try { await S.col(db, uid).doc(cur.sid).update({ status: 'revoked', revokedAt: now }); } catch (e) {} S.forget(uid, cur.sid); }
      return res.status(200).json({ ok: true });
    }
    return L.bad(res, 400, 'Operasi tidak dikenal.');
  } catch (e) {
    console.error('security gagal', e && e.message);
    return L.bad(res, 500, 'Gagal. Coba lagi.');
  }
};
