'use strict';
// Tautan chat (obrolan.chat): username unik, kode undangan, buka chat lewat tautan.
// Prinsip: tidak membocorkan nomor telepon / ID internal, tidak mengirim pesan otomatis, hormati blokir dan pengaturan penemuan.
const crypto = require('crypto');

const UN = /^[a-z][a-z0-9._]{2,29}$/;
const RESERVED = new Set(['send', 'invite', 'api', 'admin', 'login', 'register', 'daftar', 'masuk', 'help', 'bantuan', 'support', 'settings', 'pengaturan', 'about', 'privacy', 'privasi', 'terms', 'partical', 'particalmessage', 'faisal', 'faisalai', 'owner', 'root', 'system', 'sistem', 'null', 'undefined', 'www', 'app', 'android', 'ios', 'static', 'img', 'assets', 'manifest', 'sw', 'index', 'link', 'links', 'profile', 'profil', 'user', 'users', 'me', 'you', 'feedback', 'umpanbalik', 'laporan']);
const CODE = /^[A-Z2-9]{10}$/;
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function normUser(s) { return String(s == null ? '' : s).trim().toLowerCase().replace(/^@/, ''); }
function checkUsername(u, mine, me) {
  if (!UN.test(u)) return 'Username 3–30 karakter: huruf kecil, angka, titik, atau garis bawah, dan diawali huruf.';
  if (/\.\.|__|\._|_\.|[._]$/.test(u)) return 'Username tidak boleh diakhiri simbol atau memuat dua simbol berurutan.';
  if (RESERVED.has(u) || RESERVED.has(u.replace(/[._]/g, ''))) return 'Username itu dipakai sistem. Pilih yang lain.';
  if (/\d{8,}/.test(u)) return 'Jangan pakai deretan angka panjang (mirip nomor telepon).';
  if (mine && mine.number && u.indexOf(String(mine.number)) >= 0) return 'Username tidak boleh memuat nomor Partical kamu.';
  if (u === String(me).toLowerCase() || (u.length >= 20 && /^[a-z0-9]+$/.test(u))) return 'Username tidak boleh berupa ID.';
  return '';
}
function newCode() { let s = ''; const r = crypto.randomBytes(10); for (let i = 0; i < 10; i++) s += ALPHA[r[i] % ALPHA.length]; return s; }

// Cari pemilik tautan. Mengembalikan null untuk SEMUA kasus gagal (tidak ada / dimatikan / tidak valid) supaya tidak bisa dipakai menebak akun.
async function resolve(db, o) {
  let uid = null;
  if (o.code) { const c = String(o.code).toUpperCase(); if (!CODE.test(c)) return null; const s = await db.collection('invites').doc(c).get(); uid = s.exists ? s.data().uid : null; }
  else { const u = normUser(o.username); if (!UN.test(u)) return null; const s = await db.collection('usernames').doc(u).get(); uid = s.exists ? s.data().uid : null; }
  if (!uid) return null;
  const p = await db.collection('profiles').doc(uid).get();
  if (!p.exists) return null; const d = p.data();
  if (!d.linkOn || !d.username) return null;
  return { uid, p: d };
}
async function publicCard(db, hit) {
  const d = hit.p; let photo = '';
  if (d.linkPhoto) { try { const f = await db.collection('photos').doc(hit.uid).get(); if (f.exists && typeof f.data().data === 'string' && f.data().data.length < 120000 && /^data:image\/(jpeg|png|webp);base64,/.test(f.data().data)) photo = f.data().data; } catch (e) {} }
  return { name: d.name || 'Pengguna Partical', username: d.username, photo };
}

async function handle(c) {
  const { op, b, res, db, me, mine, prof, cl, bl, hit, clean, L } = c;
  const bad = (code, msg, extra) => L.bad(res, code, msg, extra);

  if (op === 'lnkget') {
    return res.status(200).json({ username: mine.username || '', on: !!mine.linkOn, photo: !!mine.linkPhoto, invite: mine.invite || '' });
  }
  if (op === 'lnkset') {
    if (hit('lnkset' + me, 8, 24 * 3600 * 1000)) return bad(429, 'Terlalu sering mengubah. Coba lagi besok.');
    const up = {};
    if (b.on !== undefined) up.linkOn = !!b.on;
    if (b.photo !== undefined) up.linkPhoto = !!b.photo;
    if (b.username !== undefined) {
      const u = normUser(b.username), err = checkUsername(u, mine, me);
      if (err) return bad(400, err);
      if (u !== mine.username) {
        try {
          await db.runTransaction(async (tx) => {
            const nref = db.collection('usernames').doc(u), s = await tx.get(nref);
            if (s.exists && s.data().uid !== me) throw new Error('taken');
            tx.set(nref, { uid: me, t: Date.now() });
            if (mine.username) tx.delete(db.collection('usernames').doc(mine.username));
          });
        } catch (e) { if (e.message === 'taken') return bad(409, 'Username itu sudah dipakai.'); throw e; }
        up.username = u;
      }
    }
    if (up.linkOn && !(up.username || mine.username)) return bad(400, 'Buat username dulu sebelum mengaktifkan tautan.');
    await prof(me).set(up, { merge: true });
    const now = Object.assign({}, mine, up);
    return res.status(200).json({ ok: true, username: now.username || '', on: !!now.linkOn, photo: !!now.linkPhoto });
  }
  if (op === 'lnkinvite') {
    if (hit('lnkinv' + me, 10, 24 * 3600 * 1000)) return bad(429, 'Terlalu sering. Coba lagi besok.');
    if (mine.invite && !b.renew) return res.status(200).json({ invite: mine.invite });
    const code = newCode();
    await db.collection('invites').doc(code).set({ uid: me, t: Date.now() });
    if (mine.invite) { try { await db.collection('invites').doc(mine.invite).delete(); } catch (e) {} }
    await prof(me).set({ invite: code }, { merge: true });
    return res.status(200).json({ invite: code });
  }
  if (op === 'lnkpeek' || op === 'lnkadd') {
    if (hit('lnkq' + me, 60, 3600 * 1000)) return bad(429, 'Terlalu banyak permintaan. Coba lagi nanti.');
    const t = await resolve(db, b), nf = () => bad(404, 'Pengguna tidak ditemukan atau tautan tidak tersedia.', { code: 'not_found' });
    if (!t) return nf();
    if (t.uid === me) return res.status(200).json({ self: true, username: t.p.username, name: t.p.name || '' });
    if ((await bl(t.uid).doc(me).get()).exists) return nf();                 // diblokir olehnya: tampil sama seperti tidak ada
    const mineBlocked = (await bl(me).doc(t.uid).get()).exists;
    const ex = await cl(me).doc(t.uid).get(), already = ex.exists && ex.data().status === 'ok';
    const card = await publicCard(db, t);
    if (op === 'lnkpeek') return res.status(200).json({ id: t.uid, name: card.name, username: card.username, photo: card.photo, already, blocked: mineBlocked });
    // lnkadd: hanya dijalankan setelah pengguna menekan tombol Mulai chat. Tidak ada pesan yang dikirim.
    if (mineBlocked) return bad(400, 'Kamu memblokir pengguna ini. Buka blokir dulu kalau ingin chat.', { code: 'blocked_by_me' });
    if (already) return res.status(200).json({ ok: true, id: t.uid, name: card.name, already: true });
    if (hit('lnkadd' + me, 20, 24 * 3600 * 1000)) return bad(429, 'Batas memulai chat lewat tautan hari ini sudah habis.');
    if ((await cl(me).get()).size >= (c.MAX || 100)) return bad(400, 'Kontak sudah penuh.');
    const now = Date.now();
    await cl(me).doc(t.uid).set({ first: '', last: '', number: '', name: card.name, status: 'ok', created: now, via: 'link' });   // tanpa nomor
    const theirs = await cl(t.uid).doc(me).get();
    if (!theirs.exists) await cl(t.uid).doc(me).set({ first: '', last: '', number: '', name: mine.name || 'Pengguna Partical', status: 'ok', created: now, via: 'link' });
    else if (theirs.data().status !== 'ok') await cl(t.uid).doc(me).set({ status: 'ok' }, { merge: true });
    return res.status(200).json({ ok: true, id: t.uid, name: card.name });
  }
  if (op === 'lnkof') { // tautan profil milik kontak (kalau ia mengizinkan)
    const id = String(b.id || ''); if (!/^[\w-]{1,80}$/.test(id)) return bad(400, 'Kontak tidak valid.');
    const e = await cl(me).doc(id).get(); if (!e.exists || e.data().status !== 'ok') return bad(404, 'Tidak tersedia.');
    if ((await bl(id).doc(me).get()).exists) return bad(404, 'Tidak tersedia.');
    const p = await prof(id).get(); const d = p.exists ? p.data() : {};
    if (!d.linkOn || !d.username) return bad(404, 'Kontak ini belum mengaktifkan tautan.', { code: 'off' });
    return res.status(200).json({ username: d.username });
  }
  return bad(400, 'Operasi tidak dikenal.');
}
module.exports = { handle, resolve, publicCard, checkUsername, normUser, UN };
