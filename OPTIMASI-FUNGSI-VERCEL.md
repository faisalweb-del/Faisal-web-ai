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
