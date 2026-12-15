# Tautan chat (obrolan.chat) dan Bantuan & Umpan Balik: pengaturan

## Status domain (jujur)
`.chat` adalah domain level atas yang terbuka untuk umum, tetapi ketersediaan `obrolan.chat` BELUM terverifikasi (cek di registrar: Porkbun, Dynadot, GoDaddy, Hostinger, dll).
Selama domain belum dimiliki/dihubungkan, semua tautan memakai alamat situs Vercel kamu. Tidak ada yang menganggap obrolan.chat sudah aktif.

## Mengaktifkan obrolan.chat (setelah domain dibeli)
1. Vercel > Project > Settings > Domains > tambahkan `obrolan.chat`, ikuti instruksi DNS dari Vercel.
2. Environment Variable: `LINK_DOMAIN=obrolan.chat` (tanpa https://), lalu redeploy. Setelah itu semua tautan di aplikasi berganti otomatis.
3. `/.well-known/assetlinks.json` sudah dilayani proyek ini di semua domain yang terhubung.
4. Agar tautan obrolan.chat langsung membuka aplikasi Android (App Links), APK harus mendeklarasikan intent-filter untuk host `obrolan.chat` lalu dibangun ulang (Bubblewrap/PWABuilder). Tanpa itu, tautan tetap jalan lewat browser: halaman pembuka muncul lalu tombol "Buka di Partical Message". BELUM diuji.

## Format tautan yang didukung
- `/username` atau `/@username`: profil
- `/send?to=username` dan `/send?to=username&text=pesan`: mulai chat (teks hanya mengisi kolom, tidak terkirim)
- `/invite/KODE`: undangan
Rewrite ada di `vercel.json`; halaman pembuka: `link.html`; data publik: `api/links.js`.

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
Jalankan dari folder proyek: `node tests/security.test.js` (22 tes) dan `node tests/links-feedback.test.js` (53 tes). Keduanya memakai database tiruan di memori.
Belum diuji: Firebase asli, domain obrolan.chat sungguhan, App Links di HP, dan alur tautan saat belum login di perangkat nyata.
