# Tautan chat (obrolan.chat) dan Bantuan & Umpan Balik: pengaturan

## Status domain (jujur)
`.chat` adalah domain level atas yang terbuka untuk umum, tetapi ketersediaan `obrolan.chat` BELUM terverifikasi (cek di registrar: Porkbun, Dynadot, GoDaddy, Hostinger, dll).
Selama domain belum dimiliki/dihubungkan, semua tautan memakai alamat situs Vercel kamu. Tidak ada yang menganggap obrolan.chat sudah aktif.

## Mengaktifkan obrolan.chat (setelah domain dibeli)
1. Vercel > Project > Settings > Domains > tambahkan `obrolan.chat`, ikuti instruksi DNS dari Vercel.
2. Environment Variable: `LINK_DOMAIN=obrolan.chat` (tanpa https://), lalu redeploy. Setelah itu semua tautan di aplikasi berganti otomatis.
3. `/.well-known/assetlinks.json` sudah dilayani proyek ini di semua domain yang terhubung.
4. Agar tautan obrolan.chat langsung membuka aplikasi Android (App Links), APK harus mendeklarasikan intent-filter untuk host `obrolan.chat` lalu dibangun ulang (Bubblewrap/PWABuilder). Tanpa itu, tautan tetap jalan lewat browser: halaman pembuka muncul lalu tombol "Buka di Partical Message". BELUM diuji.

## Tautan nomor Partical (+07)
Nomor Partical Message tampil dengan awalan **+07** (contoh: `+07 5266 4998 2083`). +07 hanya tanda bahwa ini nomor Partical, BUKAN nomor HP. Nomor yang tersimpan tetap 12 digit, jadi kontak lama tidak berubah.
- Bentuk tautan yang valid: `https://obrolan.chat/+07<nomor 12 digit>` (wajib ada garis miring setelah domain).
- Bentuk `https://obrolan.chat+07...` (tanpa garis miring) BUKAN alamat web yang bisa dibuka: tanda `+` tidak boleh ada di nama domain. Kalau bentuk itu ditempel di kolom nomor/tambah kontak di aplikasi, aplikasi tetap mengenalinya.
- Di kolom nomor, boleh mengetik/menempel dengan atau tanpa `+07`, dengan spasi, atau seluruh tautan.
- Halaman pembuka tautan nomor TIDAK mencari profil ke server (tidak membocorkan apakah nomor itu ada). Setelah masuk, aplikasi memakai alur Tambah kontak yang sudah ada.
- Tautan nomormu sendiri: tab Saya > Tautan & Username.

## Video panduan
`video/cara-tautan.mp4`: 1280x720 (16:9), 10 detik, H.264 High, yuv420p, 30 fps, tanpa audio (sekitar 650 KB). Dibuka dari tab Saya > Cara membuat tautan, dan dari halaman Tautan & Username. Semua nama dan nomor di video hanya contoh. Poster: `video/cara-tautan.jpg`.

## Faisal AI
Faisal AI tahu fitur ini dan menjawab dengan CONTOH saja (tidak menyebut username/nomor asli siapa pun). Sumbernya `index.html` (RULES + KB); setelah mengubahnya jalankan `node scripts/gen-persona.js .` untuk memperbarui `api/_persona.js`.

## Format tautan yang didukung
- `/username` atau `/@username`: profil
- `/send?to=username` dan `/send?to=username&text=pesan`: mulai chat (teks hanya mengisi kolom, tidak terkirim)
- `/invite/KODE`: undangan
- `/+07<nomor>`: tautan nomor Partical (lihat di bawah)
Rewrite ada di `vercel.json`; halaman pembuka: `link.html`; data publik: `api/_links_public.js` (dilayani router `api/[...path].js` di URL `/api/links`, jadi TIDAK menambah jumlah Serverless Function).

## Privasi dan keamanan
- Halaman publik hanya menampilkan nama tampilan, username, dan foto (kalau pemilik mengizinkan). Nomor telepon dan ID internal tidak pernah ikut.
- Tidak ditemukan / dimatikan / diblokir menjawab sama (tidak bisa dipakai menebak akun). Batas 60 permintaan/menit/IP (publik), 20 chat baru lewat tautan/hari/pengguna.
- Kontak yang dibuat lewat tautan disimpan TANPA nomor telepon di kedua sisi.
- Username disimpan di koleksi `usernames` (unik lewat transaksi), kode undangan di `invites`.

## Laporan & umpan balik
- Koleksi baru: `reports/{id}` dan `reports/{id}/att/main` (lampiran gambar, maks sekitar 280 KB, diperiksa tanda file asli).
- Admin = email di `ADMIN_EMAILS` (yang sudah dipakai panel admin lama), diperiksa di server. Menu "Kelola laporan" hanya tampil untuk admin, dan semua operasi admin ditolak server (403) untuk akun lain.
- Batas: 5 laporan/jam dan 20/hari per pengguna. Informasi teknis dan screenshot hanya terkirim kalau pengguna mencentang/memilih.
- Dashboard memuat 300 laporan terbaru (cukup untuk skala sekarang; kalau laporan ribuan, perlu paginasi).
- Firestore Rules: tolak semua akses klien (`allow read, write: if false;`). Server memakai Admin SDK.

## Pengujian
Jalankan dari folder proyek: `node tests/security.test.js` (22), `node tests/links-feedback.test.js` (53), `node tests/router.test.js` (10), `node tests/nomor-pm.test.js` (26; bagian halaman butuh `npm i --no-save jsdom`). Keduanya memakai database tiruan di memori.
Belum diuji: Firebase asli, domain obrolan.chat sungguhan, App Links di HP, dan alur tautan saat belum login di perangkat nyata.
