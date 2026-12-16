# Optimasi jumlah Serverless Function (Vercel Hobby, batas 12)

Sebelum: 15 fungsi di `api/` (`persona.js` yang hanya berisi teks ikut terhitung). Sesudah: 9.

- `api/persona.js` -> `api/_persona.js` (modul data; awalan `_` = bukan fungsi). `scripts/gen-persona.js` ikut diperbarui.
- `admin`, `assetlinks`, `config`, `links`, `quota`, `sync` -> modul `api/_<nama>.js` (`links` menjadi `_links_public.js`) dan dilayani satu router `api/[...path].js`.
  URL tetap sama (`/api/admin`, `/api/config`, ...). Isi handler tidak diubah.
- `chat`, `assist`, `tts`, `imagine`, `contacts`, `channels`, `feedback`, `security` tetap file sendiri.

Cek sebelum deploy:  `node scripts/count-functions.js`  (gagal kalau > 12)
Tes:  `node tests/security.test.js`, `node tests/links-feedback.test.js`, `node tests/router.test.js`
Rollback: kembalikan folder `api/`, `scripts/gen-persona.js`, `README.md`, `tests/links-feedback.test.js` ke versi lama (atau `git apply -R optimasi-fungsi.patch`).

Catatan: fitur tautan chat, tautan nomor +07, dan Bantuan & Umpan Balik tidak menambah fungsi baru. Endpoint publik tautan ada di `api/_links_public.js` (lewat router, URL `/api/links`). Jumlah tetap 9; jalankan `node scripts/count-functions.js` setiap menambah file di `api/`.

## Kuota Hobby yang bisa "penuh" (selain jumlah fungsi)
Jumlah fungsi sudah aman (9 dari 12; dicek memakai `@vercel/fs-detectors`, paket yang sama dengan Vercel, tanpa error/peringatan). Penyebab "penuh lagi" berikutnya adalah KUOTA pemakaian:
- Function Invocations (sekitar 1 juta/bulan), Provisioned Memory (GB-jam), dan Active CPU, semua naik tiap kali aplikasi memanggil server.
- Firestore paket gratis (Spark): sekitar 50 ribu baca dan 20 ribu tulis per hari.
Sumber terbesar dulu: chat teman di-polling tiap 1 detik (sekitar 3.600 panggilan + 3.600 baca per jam per pengguna), ditambah ping 20 dtk, kehadiran 15 dtk, dan penyegaran daftar 15 dtk.

Perbaikan (index.html + api/contacts.js):
- `pollDelay()`: 1,5 dtk hanya saat aktif ngobrol / lawan mengetik, lalu melambat bertahap (3, 6, 12, 15 dtk, plus bertahap hingga maks 20 dtk), 45 dtk saat aplikasi di latar. Push masuk tetap memicu ambil pesan seketika; kembali ke aplikasi juga langsung ambil.
- Ping online 20 dtk menjadi 45 dtk (batas online server 55 dtk menjadi 100 dtk), kehadiran 15 menjadi 30 dtk, penyegaran daftar 15 menjadi 45 dtk.
- Hasil simulasi `node tests/polling.test.js` (per jam): chat terbuka diam 1.513 menjadi 199 (87% hemat), chat ramai 3.600 menjadi 1.503 (58%), sesekali 2.342 menjadi 420 (82%), di latar 900 menjadi 80 (91%).
- Konsekuensi: tanpa push aktif, pesan baru bisa terlihat terlambat sampai sekitar 19 dtk saat chat sedang sepi. Dengan push aktif (aplikasi terpasang + izin notifikasi) tetap seketika.
- `.vercelignore` mengeluarkan tests, scripts, android, dan dokumen dari deploy.

Cara memastikan penyebab di akunmu: Vercel > Project > Usage (lihat mana yang mendekati 100%), dan Vercel > Deployments > deploy yang gagal > pesan error. Batas lain Hobby: 100 deploy per hari, jadi gabungkan beberapa perubahan dalam satu deploy.

## Versi 2: SATU fungsi saja (15 Des 2026)
Masalah berulang: tiap kali berkas dari ZIP lain disalin, file `api/<nama>.js` (tanpa `_`) muncul lagi dan menimpa penamaan `_nama.js`, sehingga jumlah fungsi naik lagi dan deploy gagal. Sekarang SEMUA handler (chat, assist, tts, imagine, contacts, channels, feedback, security, dan yang ringan) berawalan `_` dan dilayani router `api/[...path].js`.
- Jumlah Serverless Function: 1 (dicek dengan `@vercel/fs-detectors`: tanpa error/peringatan). `vercel.json` memakai `"functions": {"api/[...path].js": {"maxDuration": 60}}` (batas 60 dtk berlaku untuk semua endpoint; sebelumnya hanya imagine).
- URL tidak berubah (`/api/chat`, `/api/contacts`, dst.). Nama berawalan `_` atau tak dikenal dijawab 404.
- Endpoint baru: buat `api/_nama.js` + satu baris di `ROUTES` pada `api/[...path].js`. Jangan membuat file tanpa `_`.
- Kalau ada file tanpa `_` muncul lagi: `node scripts/fix-underscore.js` (ganti nama + tambah rute). Isi sama = duplikat dihapus; isi beda = berhenti dan minta pilih `--timpa` (pakai file baru) atau `--simpan` (pakai versi `_`). `--check` hanya memeriksa.
- Tes penjaga: `node tests/structure.test.js` (hanya router yang menjadi fungsi, semua endpoint yang dipanggil aplikasi punya rute, modul bisa dimuat) dan `node tests/fix-underscore.test.js`.

