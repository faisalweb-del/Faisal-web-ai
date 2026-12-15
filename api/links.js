'use strict';
// Data publik untuk halaman pembuka tautan (obrolan.chat/...). Tanpa login. Hanya nama tampilan, username, dan foto (kalau diizinkan).
const L = require('./_lib');
const K = require('./_links');
module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return L.bad(res, 405, 'Gunakan GET.');
  if (!L.enabled()) return res.status(200).json({ found: false });
  const ip = String((req.headers['x-forwarded-for'] || '').split(',')[0] || 'x').trim();
  if (await L.rateLimit('lnkpub:' + ip, 60, 60 * 1000)) return L.bad(res, 429, 'Terlalu banyak permintaan.');
  try {
    const q = req.query || {}, hit = await K.resolve(L.admin().firestore(), { username: q.u, code: q.code });
    if (!hit) return res.status(200).json({ found: false });   // tidak ada / dimatikan / tidak valid: jawaban sama
    return res.status(200).json(Object.assign({ found: true }, await K.publicCard(L.admin().firestore(), hit)));
  } catch (e) { console.error('links', e && e.message); return res.status(200).json({ found: false }); }
};
