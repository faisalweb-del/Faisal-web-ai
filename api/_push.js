'use strict';
// Kirim notifikasi push ke semua perangkat milik satu pengguna (isi tidak boleh memuat rahasia).
const PUSH_HOSTS = /^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w-]+\.push\.apple\.com|web\.push\.apple\.com|[\w.-]*\.notify\.windows\.com)$/;
module.exports = async function push(db, uid, payload) {
  let w; try { w = require('web-push'); } catch (e) { return; }
  try {
    const pcol = db.collection('profiles').doc(uid).collection('push'), snap = await pcol.get(); if (!snap.size) return;
    const k = await db.collection('config').doc('vapid').get(); if (!k.exists || !k.data().publicKey) return;
    const h = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
    w.setVapidDetails(h ? 'https://' + h : 'mailto:admin@example.com', k.data().publicKey, k.data().privateKey);
    const body = JSON.stringify(payload);
    await Promise.all(snap.docs.filter((d) => { try { const u = new URL(String((d.data().sub || {}).endpoint || '')); return u.protocol === 'https:' && PUSH_HOSTS.test(u.hostname); } catch (e) { return false; } }).slice(0, 5).map(async (d) => {
      try { await w.sendNotification(d.data().sub, body, { TTL: 86400 }); } catch (e) { if (e && (e.statusCode === 404 || e.statusCode === 410)) { try { await pcol.doc(d.id).delete(); } catch (x) {} } }
    }));
  } catch (e) { console.error('push gagal', e && e.message); }
};
