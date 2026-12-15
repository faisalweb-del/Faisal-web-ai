# Keamanan akun: langkah deploy dan batasan

## Urutan aman
1. Timpa file dari ZIP di GitHub, tunggu Vercel selesai. Fitur sesi langsung aktif, tapi belum memaksa (klien lama tanpa header sesi masih bisa masuk).
2. Buka aplikasi di semua HP kamu satu per satu. Perangkat pertama otomatis dipercaya; perangkat berikutnya yang login ulang (password/Google) otomatis aktif dan memicu peringatan; yang hanya membuka sesi lama (tanpa login ulang) menunggu persetujuan dari perangkat lain.
3. Setelah semua pengguna memakai versi baru, set `SESSION_ENFORCE=1` di Vercel. Sejak itu permintaan tanpa sesi sah ditolak.
4. Di Firebase Console, Firestore Rules: pastikan semua akses klien ditolak (`allow read, write: if false;`). Aplikasi hanya memakai Firestore lewat server (Admin SDK, tidak terkena rules). Koleksi baru: `sessions/{uid}/s` dan `sessions/{uid}/log`.

## Cara kerja singkat
- Tiap perangkat punya sesi sendiri: rahasia acak 256 bit, hanya hash SHA-256 yang disimpan di server. Pencabutan berlaku paling lambat sekitar 30 detik (cache server).
- Lokasi hanya negara/wilayah/kota perkiraan dari header Vercel. Alamat IP tidak disimpan. Riwayat 90 hari, sesi dicabut dihapus setelah 30 hari.
- Maks 6 login baru per jam per akun (429 kalau lebih).

## Belum ada / batasan jujur
- E2EE belum diterapkan (lihat laporan). Server masih bisa membaca isi pesan.
- Isi push notifikasi masih memuat potongan teks pesan (120 karakter).
- Riwayat chat Faisal AI dan pesan lain di IndexedDB belum terenkripsi (hanya cache pesan teman yang terenkripsi).
- Login pertama sesudah update: perangkat pertama yang terbuka dipercaya otomatis.
- Belum diuji dengan Firebase asli dan beberapa HP sungguhan; yang sudah diuji: logika server dengan database tiruan dan tampilan klien dengan DOM tiruan.
