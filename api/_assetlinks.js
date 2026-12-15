// Digital Asset Links untuk Trusted Web Activity (APK Android tanpa address bar).
// Chrome membuka alamat /.well-known/assetlinks.json (lewat rewrite di vercel.json) dan mencocokkan package name + sidik jari
// sertifikat (SHA-256) APK. Kalau cocok: aplikasi tampil layar penuh tanpa bar browser. Kalau tidak cocok / file kosong / tidak ada:
// Chrome menampilkan bar alamat dengan tombol X dan Share (Custom Tab). Itulah gejala yang terjadi kalau file ini tidak ada.
//
// Isi LEWAT ENV di Vercel (jangan ditulis di kode). Pilih salah satu cara:
//   Cara A (paling gampang): ANDROID_ASSETLINKS_JSON = isi file assetlinks.json persis seperti yang diberikan PWABuilder/Bubblewrap.
//   Cara B: ANDROID_PACKAGE_NAME = package ID APK (mis. dari PWABuilder),
//           ANDROID_SHA256_FINGERPRINTS = satu atau lebih sidik jari SHA-256 dipisah koma (format AA:BB:...:FF, 32 pasang).
//           Isi dua-duanya kalau APK juga diunggah ke Play Store: sidik jari kunci upload DAN kunci "Play App Signing".
// Tidak ada nilai bawaan: kalau belum diisi, file ini mengembalikan [] (tidak mengarang sidik jari).
const FP = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

function build() {
  const raw = String(process.env.ANDROID_ASSETLINKS_JSON || '').trim();
  if (raw) {
    try {
      const j = JSON.parse(raw);
      if (Array.isArray(j)) return j;
    } catch (e) { console.error('assetlinks: ANDROID_ASSETLINKS_JSON bukan JSON yang valid'); }
  }
  const pkg = String(process.env.ANDROID_PACKAGE_NAME || '').trim();
  const prints = String(process.env.ANDROID_SHA256_FINGERPRINTS || '').split(/[,\s;]+/).map((s) => s.trim().toUpperCase()).filter((s) => FP.test(s));
  if (!/^[A-Za-z][\w]*(\.[A-Za-z][\w]*)+$/.test(pkg) || !prints.length) return [];
  return [{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: pkg, sha256_cert_fingerprints: prints } }];
}

module.exports = function handler(req, res) {
  const out = build();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, max-age=300');
  if (!out.length) console.error('assetlinks: belum diatur (ANDROID_ASSETLINKS_JSON atau ANDROID_PACKAGE_NAME + ANDROID_SHA256_FINGERPRINTS). APK akan menampilkan address bar.');
  res.status(200).send(JSON.stringify(out, null, 2));
};
