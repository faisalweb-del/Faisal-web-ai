'use strict';
// Bantuan & Umpan Balik: laporan bug dan saran, pelacakan status, dashboard admin.
// Koleksi: reports/{id} (+ reports/{id}/att/main untuk lampiran). Pengguna hanya bisa membaca laporan miliknya; admin ditentukan backend (ADMIN_EMAILS).
const crypto = require('crypto');
const L = require('./_lib');
const push = require('./_push');

const BUG_CATS = ['crash', 'chat_gagal', 'pesan_hilang', 'media_gagal', 'notifikasi', 'login', 'faisal_ai', 'tampilan', 'lambat', 'fitur', 'lainnya'];
const IDEA_CATS = ['fitur_baru', 'desain', 'pengalaman', 'performa', 'lainnya'];
const STATUS = ['diterima', 'ditinjau', 'diperbaiki', 'selesai', 'tidak_reproduksi', 'ditolak'];
const STATUS_TXT = { diterima: 'Diterima', ditinjau: 'Sedang ditinjau', diperbaiki: 'Sedang diperbaiki', selesai: 'Selesai', tidak_reproduksi: 'Tidak dapat direproduksi', ditolak: 'Ditolak' };
const MAX_ATT = 380000;                 // karakter base64 (~280 KB gambar)
const DIAG_KEYS = ['app', 'android', 'model', 'browser', 'page', 'code', 'tz', 'lang'];

const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f<>]/g, '').trim().slice(0, n);
function newId() { return 'PM-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + crypto.randomBytes(3).toString('hex').toUpperCase(); }
function gkey(cat, title) { const w = String(title).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter((x) => x.length > 3).slice(0, 4).sort(); return cat + '|' + w.join('-'); }
function attOk(du) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(du || '')); if (!m || du.length > MAX_ATT) return null;
  const h = Buffer.from(m[2].slice(0, 24), 'base64'), hex = h.toString('hex');
  const ok = (m[1] === 'image/jpeg' && hex.startsWith('ffd8ff')) || (m[1] === 'image/png' && hex.startsWith('89504e47')) || (m[1] === 'image/webp' && h.toString('ascii', 0, 4) === 'RIFF' && h.toString('ascii', 8, 12) === 'WEBP');
  return ok ? { mime: m[1], data: du } : null;
}
const own = (d) => ({ id: d.id, type: d.type, cat: d.cat, title: d.title, desc: d.desc, steps: d.steps || '', expected: d.expected || '', actual: d.actual || '', status: d.status, created: d.created, updated: d.updated, hist: d.hist || [], replies: d.replies || [], hasAtt: !!d.hasAtt, diag: d.diag || null });
const adm = (d) => Object.assign(own(d), { uid: d.uid, notes: d.notes || [], gkey: d.gkey, dupOf: d.dupOf || '' });

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return L.bad(res, 405, 'Gunakan POST.');
  const b = (req.body && typeof req.body === 'object') ? req.body : {}, op = String(b.op || '');
  let user; try { user = await L.getUser(req); } catch (e) { return L.bad(res, 500, 'Server login bermasalah.'); }
  if (!user) return L.bad(res, 401, 'Harus login.');
  const uid = user.id, db = L.admin().firestore(), now = Date.now(), isAdm = L.isAdmin(user), R = db.collection('reports');
  try {
    if (op === 'whoami') return res.status(200).json({ admin: isAdm });

    if (op === 'submit') {
      const type = b.type === 'idea' ? 'idea' : 'bug', cats = type === 'bug' ? BUG_CATS : IDEA_CATS;
      const cat = String(b.cat || ''), title = clean(b.title, 100), desc = clean(b.desc, 2000);
      if (!cats.includes(cat)) return L.bad(res, 400, 'Kategori tidak valid.');
      if (title.length < 4) return L.bad(res, 400, 'Judul minimal 4 karakter.');
      if (desc.length < 10) return L.bad(res, 400, 'Jelaskan masalahnya minimal 10 karakter.');
      if (await L.rateLimit('fb:' + uid, 5, 3600 * 1000) || await L.rateLimit('fbd:' + uid, 20, 24 * 3600 * 1000)) return L.bad(res, 429, 'Terlalu banyak laporan. Coba lagi nanti.');
      let att = null; if (b.att) { att = attOk(b.att); if (!att) return L.bad(res, 400, 'Lampiran harus gambar JPG/PNG/WebP maksimal sekitar 280 KB.'); }
      let diag = null; if (b.diag && typeof b.diag === 'object') { diag = {}; DIAG_KEYS.forEach((k) => { if (b.diag[k] != null) diag[k] = clean(b.diag[k], 80); }); diag.t = now; }
      const id = newId();
      const doc = { id, uid, type, cat, title, desc, steps: type === 'bug' ? clean(b.steps, 800) : '', expected: type === 'bug' ? clean(b.expected, 800) : '', actual: type === 'bug' ? clean(b.actual, 800) : '', status: 'diterima', created: now, updated: now, hist: [{ t: now, status: 'diterima', by: 'sistem' }], replies: [], notes: [], gkey: gkey(cat, title), hasAtt: !!att, diag };
      await R.doc(id).set(doc);
      if (att) await R.doc(id).collection('att').doc('main').set(att);
      return res.status(200).json({ ok: true, id, status: 'diterima' });
    }
    if (op === 'mine') {
      const s = await R.where('uid', '==', uid).get();
      return res.status(200).json({ reports: s.docs.map((d) => own(d.data())).sort((a, c) => c.created - a.created).slice(0, 100) });
    }
    if (op === 'get' || op === 'att') {
      const s = await R.doc(String(b.id || '')).get(); if (!s.exists || (s.data().uid !== uid && !isAdm)) return L.bad(res, 404, 'Laporan tidak ditemukan.');
      if (op === 'att') { const a = await R.doc(s.id).collection('att').doc('main').get(); return res.status(200).json({ data: a.exists ? a.data().data : '' }); }
      return res.status(200).json({ report: isAdm && s.data().uid !== uid ? adm(s.data()) : own(s.data()) });
    }

    // ---------- khusus admin (diperiksa backend) ----------
    if (!isAdm) return L.bad(res, 403, 'Khusus admin.');
    if (op === 'alist') {
      const s = await R.orderBy('created', 'desc').limit(300).get(); let rows = s.docs.map((d) => adm(d.data()));
      const q = clean(b.q, 60).toLowerCase();
      if (q) rows = rows.filter((r) => r.id.toLowerCase().includes(q) || r.title.toLowerCase().includes(q));
      if (b.status && STATUS.includes(b.status)) rows = rows.filter((r) => r.status === b.status);
      if (b.cat) rows = rows.filter((r) => r.cat === String(b.cat));
      if (b.type === 'bug' || b.type === 'idea') rows = rows.filter((r) => r.type === b.type);
      if (b.since) rows = rows.filter((r) => r.created >= Number(b.since));
      const g = {}; rows.forEach((r) => { (g[r.gkey] = g[r.gkey] || { key: r.gkey, count: 0, title: r.title, ids: [] }); g[r.gkey].count++; g[r.gkey].ids.push(r.id); });
      return res.status(200).json({ total: rows.length, reports: rows.slice(0, 100).map((r) => ({ id: r.id, type: r.type, cat: r.cat, title: r.title, status: r.status, created: r.created, updated: r.updated, gkey: r.gkey, dupOf: r.dupOf, hasAtt: r.hasAtt })), groups: Object.values(g).filter((x) => x.count > 1).sort((a, c) => c.count - a.count).slice(0, 20) });
    }
    if (op === 'aset') {
      const ref = R.doc(String(b.id || '')), s = await ref.get(); if (!s.exists) return L.bad(res, 404, 'Laporan tidak ditemukan.');
      const d = s.data(), up = { updated: now }; let notify = '';
      const status = b.status ? String(b.status) : d.status, reason = clean(b.reason, 400), reply = clean(b.reply, 1000), note = clean(b.note, 1000);
      if (!STATUS.includes(status)) return L.bad(res, 400, 'Status tidak valid.');
      if (status === 'ditolak' && status !== d.status && !reason) return L.bad(res, 400, 'Isi alasan penolakan.');
      if (status !== d.status) { up.status = status; up.hist = (d.hist || []).concat([{ t: now, status, by: 'admin', reason: status === 'ditolak' || status === 'tidak_reproduksi' ? reason : '' }]); notify = 'Status laporan ' + d.id + ': ' + STATUS_TXT[status]; }
      if (reply) { up.replies = (d.replies || []).concat([{ t: now, text: reply }]); notify = notify || 'Admin menanggapi laporan ' + d.id; }
      if (note) up.notes = (d.notes || []).concat([{ t: now, text: note }]);
      await ref.update(up);
      if (notify) push(db, d.uid, { title: 'Laporan Anda diperbarui', body: notify, tag: 'rep-' + d.id, url: '/?laporan=1' });   // tanpa isi sensitif
      return res.status(200).json({ ok: true });
    }
    if (op === 'adup') {
      const ref = R.doc(String(b.id || '')), of = String(b.of || ''), s = await ref.get(); if (!s.exists) return L.bad(res, 404, 'Laporan tidak ditemukan.');
      if (of) { const o = await R.doc(of).get(); if (!o.exists || of === s.id) return L.bad(res, 400, 'Laporan acuan tidak valid.'); }
      await ref.update({ dupOf: of, updated: now }); return res.status(200).json({ ok: true });
    }
    return L.bad(res, 400, 'Operasi tidak dikenal.');
  } catch (e) { console.error('feedback', e && e.message); return L.bad(res, 500, 'Gagal. Coba lagi.'); }
};
