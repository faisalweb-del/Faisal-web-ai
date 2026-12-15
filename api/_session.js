'use strict';
// Sesi per perangkat: tiap perangkat punya sesi sendiri (rahasia acak, hanya hash SHA-256 yang disimpan di server).
// Sesi bisa dicabut kapan saja. Dokumen: sessions/{uid}/s/{sid}. Riwayat: sessions/{uid}/log/{auto}.
const crypto = require('crypto');
const L = require('./_lib');
const TTL = 30000;            // cache status sesi di memori server (pencabutan berlaku paling lambat ~30 detik)
const cache = new Map();

const hash = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
function eq(a, b) { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); }
function parse(req) {
  const m = /^([A-Za-z0-9_-]{16,40})\.([A-Za-z0-9_-]{30,64})$/.exec(String((req.headers && req.headers['x-session']) || ''));
  return m ? { sid: m[1], secret: m[2] } : null;
}
const col = (db, uid) => db.collection('sessions').doc(uid).collection('s');

// 'ok' | 'pending' | 'revoked' | 'none'
async function state(req, uid, force) {
  const p = parse(req); if (!p) return { st: 'none' };
  const db = L.admin().firestore(), key = uid + '|' + p.sid + '|' + hash(p.secret).slice(0, 8), now = Date.now(), c = cache.get(key);
  if (!force && c && now - c.t < TTL) return c.v;
  const snap = await col(db, uid).doc(p.sid).get();
  let v = { st: 'revoked', sid: p.sid };                 // tidak ada / rahasia salah = tidak sah
  if (snap.exists) {
    const d = snap.data();
    if (d.hash && eq(d.hash, hash(p.secret))) {
      v = { st: d.status === 'active' ? 'ok' : (d.status === 'pending' ? 'pending' : 'revoked'), sid: p.sid };
      if (v.st === 'ok' && now - (d.last || 0) > 300000) { try { await snap.ref.update({ last: now }); } catch (e) {} } // aktivitas terakhir
    }
  }
  cache.set(key, { t: now, v }); if (cache.size > 3000) cache.clear();
  return v;
}
function forget(uid, sid) { for (const k of [...cache.keys()]) if (k.startsWith(uid + '|' + (sid || ''))) cache.delete(k); }

// Dipanggil getUser: 'ok' atau 'block'. Tanpa header sesi: diizinkan (klien lama) kecuali SESSION_ENFORCE=1.
async function gate(req, uid) {
  if (!parse(req)) return process.env.SESSION_ENFORCE === '1' ? 'block' : 'ok';
  return (await state(req, uid)).st === 'ok' ? 'ok' : 'block';
}
module.exports = { parse, hash, eq, col, state, forget, gate };
