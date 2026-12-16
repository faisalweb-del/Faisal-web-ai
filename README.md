# Partical Message (Faisal AI): cara pasang

Website + server kecil (Vercel Functions). Semua API key disimpan di server (Vercel), tidak pernah ada di file website.
Panduan lengkap: **PANDUAN-DEPLOY.md** (pasang dan env), **PANDUAN-ANDROID.md** (APK tanpa address bar), **CHANGELOG.md** (daftar perubahan).

## Isi folder
- `index.html`, `polish.css`, `glass.css`, `settings.css`: aplikasi dan tampilannya
- `api/_chat.js`: Faisal AI (percakapan) lewat OpenRouter
- `api/_imagine.js`: generate gambar dan wallpaper lewat OpenRouter Images API
- `api/_persona.js`: kepribadian dan aturan Faisal AI (dibangun dari `index.html`)
- `api/_contacts.js`, `_channels.js`, `_tts.js`, `_assist.js`, `_feedback.js`, `_security.js`: akun, chat teman, saluran, suara, laporan, sesi perangkat
- `api/[...path].js`: SATU-SATUNYA Serverless Function. Semua endpoint (`/api/<nama>`) dilayani lewat router ini; modulnya `api/_<nama>.js` (awalan `_` = bukan fungsi). Jangan membuat file di `api/` tanpa `_`. Kalau tertimpa: `node scripts/fix-underscore.js`. Lihat OPTIMASI-FUNGSI-VERCEL.md
- `api/_assetlinks.js`: Digital Asset Links untuk APK (TWA), lewat router
- `android/`: template Bubblewrap

## Penyedia AI: OpenRouter
Chat dan generate gambar memakai **OpenRouter saja**. Tidak memakai Gemini / Google AI Studio.
1. Buat key di openrouter.ai (diawali `sk-or-`).
2. Di Vercel: Settings → Environment Variables → `OPENROUTER_API_KEY`, lalu Redeploy.
3. Model chat bawaan (gratis, dicoba berurutan): `minimax/minimax-m3.1-flash:free` lalu `nvidia/nemotron-3.5-super-vl:free`.
   Model gratis sering berganti; isi `FAISAL_MODELS` (dipisah koma) untuk mengganti.
4. Model gambar bawaan (gratis): `sourceful/riverflow-v2.5-fast:free`. Ganti dengan `FAISAL_IMAGE_MODEL`. Lihat tabel env di PANDUAN-DEPLOY.md.

Catatan: fitur **Suara Faisal** (`api/_tts.js`) tidak termasuk perubahan ini dan masih memakai penyedia suaranya sendiri
(ReplicaVox, atau Gemini TTS kalau `GEMINI_API_KEY` diisi). Untuk benar-benar bebas Gemini, jangan isi `GEMINI_API_KEY` dan pakai ReplicaVox.

## Keamanan dan biaya
- Jangan tempel API key di `index.html`, di chat, atau tempat umum. Kalau bocor, hapus di dashboard penyedia dan buat baru.
- Server punya pembatas laju di Firestore (chat, gambar, pesan, lampiran, grup). Pasang juga batas pengeluaran di OpenRouter.
- Mengubah kepribadian: edit RULES di `index.html`, lalu jalankan `node scripts/gen-persona.js` (atau salin ke `api/_persona.js`).
