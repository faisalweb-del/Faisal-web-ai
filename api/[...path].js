'use strict';
// Router tunggal untuk endpoint ringan, supaya jumlah Serverless Function tetap di bawah batas 12 paket Vercel Hobby.
// URL TIDAK berubah: /api/admin, /api/assetlinks, /api/config, /api/links, /api/quota, /api/sync tetap bekerja seperti semula.
// Setiap endpoint tetap berupa modul sendiri (api/_admin.js dst.; awalan "_" = bukan Serverless Function) dan dipanggil apa adanya,
// jadi metode HTTP, validasi, autentikasi, CORS, status, dan isi respons tidak diubah.
// Endpoint lain (chat, assist, tts, imagine, contacts, channels, feedback, security) tetap file sendiri karena berat / punya batas sendiri.
// Catatan: file spesifik (mis. api/chat.js) selalu didahulukan Vercel sebelum catch-all ini.
// Require memakai string literal supaya Vercel menyertakan modulnya saat build.
const ROUTES = {
  admin: () => require('./_admin.js'),
  assetlinks: () => require('./_assetlinks.js'),
  config: () => require('./_config.js'),
  links: () => require('./_links_public.js'),
  quota: () => require('./_quota.js'),
  sync: () => require('./_sync.js'),
};

// Nama endpoint dari URL. Hanya /api/<nama> (satu segmen) yang diterima; /api/config/x tetap 404 seperti dulu.
function routeName(req) {
  const p = String(req.url || '').split('?')[0].replace(/\/+$/, '');
  if (p === '/.well-known/assetlinks.json') return 'assetlinks';   // jaga-jaga kalau URL asli terbawa lewat rewrite vercel.json
  const m = /^\/api\/([^/]+)$/.exec(p);
  if (m) return m[1];
  if (!p.startsWith('/api/')) {                                    // cadangan: parameter catch-all dari Vercel
    const q = req.query && req.query.path;
    if (Array.isArray(q) && q.length === 1) return String(q[0]);
    if (typeof q === 'string') return q;
  }
  return '';
}

module.exports = async function router(req, res) {
  let name = '';
  try { name = decodeURIComponent(routeName(req)); } catch (e) { name = ''; }
  if (!Object.prototype.hasOwnProperty.call(ROUTES, name)) return res.status(404).json({ error: 'Tidak ditemukan.' });
  return ROUTES[name]()(req, res);
};
