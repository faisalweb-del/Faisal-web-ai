# Daftar perubahan (versi 1.4 / package 2.4.0)

## Baru di 1.4: kepadatan layar dan menu titik tiga
- **Ukuran mengikuti kepadatan layar** (`density.css` + skrip kecil di `<head>`): variabel `--u` dihitung dari lebar layar dalam CSS px (dp), dibatasi 0,90 sampai 1,08.
  Contoh: layar 720 px di DPI 360 = 320 dp -> `--u` 0,90; 360 dp -> 1,00; 393 dp ke atas -> 1,08. Tidak ada angka DPI yang dikunci dan isi pesan/teks chat tidak diskalakan.
  Dipakai untuk "kerangka" saja: bar atas dan bawah, ikon, kolom cari, chip, avatar daftar chat, header percakapan, FAB, Pengaturan, dan menu. Area sentuh tidak pernah di bawah 44 px.
  Ada penyesuaian layar sempit (< 340 dp) dan landscape (label nav disembunyikan, menu bisa digulir). Tidak ada elemen yang dikunci ke angka tertentu.
- **Menu titik tiga dua halaman**: halaman 1 berisi 6 pilihan yang paling sering dipakai (Tandai semua dibaca, Pesan berbintang, Catatan saya, Ajak teman, Akun saya, Pengaturan) + "Lainnya".
  "Lainnya" mengganti isi popup dengan 5 pilihan sisanya (Alat seru, Pengingat, Pencapaian, Mode jangan ganggu, Folder chat) dan tombolnya jadi "Kembali"; "Kembali" mengembalikan halaman 1 tanpa menutup popup.
  Kesebelas pilihan lama tetap ada dan memanggil fungsi aslinya. Popup gelap bersih, lebar menyesuaikan isi (±55% layar), posisi diukur dari tombol pemicunya dan selalu di dalam layar (bisa digulir bila layar pendek).
  Dua pemicu (titik tiga di Chat dan di Temukan) memakai menu yang sama. Transisi 160 ms tanpa blur. Selalu mulai dari halaman 1 saat dibuka.

## Baru dan diperbaiki (1.3)
1. **Animasi dan performa**: daftar chat tidak lagi berkedip tiap sinkron (dulu setiap baris memutar animasi masuk berulang); chip reaksi hanya beranimasi saat baru;
   pesan masuk/keluar geser tipis tanpa pantulan; shimmer skeleton pakai transform (GPU); animasi berat (wallpaper Pro, orb) berhenti saat scroll atau app di latar;
   `overscroll-behavior` mencegah tarik-untuk-muat-ulang tak sengaja; landing page di bawah layar chat tidak dirender; gambar landing lazy; font Google tidak memblokir render;
   keyboard memakai `interactive-widget=resizes-content`; Liquid Glass lebih ringan (blur lebih kecil, tanpa backdrop-filter bersarang, mode hemat untuk HP RAM <= 3 GB).
   Animasi "sihir" Faisal AI tidak diubah. Pengaturan "Kurangi animasi" kini juga mematikan animasi tambahan.
2. **Hapus background**: model tetap RMBG-1.4. Inferensi pindah ke Web Worker (halaman tidak terkunci, bisa scroll dan pindah chat), pra/pasca-proses pakai OffscreenCanvas,
   WebGPU bila ada (cadangan otomatis ke WASM), model dimuat sekali dan dipakai ulang, worker dimatikan setelah 4 menit idle, tombol Batal, status jelas (unduh/memuat/memotong),
   hasil dikirim ke chat Faisal AI walau kamu sudah pindah chat (muncul notifikasi kecil). Jalur lama tetap ada sebagai cadangan.
3. **Reaksi 8 emoji** 👍 ❤️ 😂 😮 😢 🙏 🔥 💯 + tombol (+): chat pribadi, grup, saluran, menu tekan lama. Server saluran (`EMOJI_OK`) ikut diperbarui. Penyimpanan reaksi tidak berubah.
4. **Pengaturan baru**: pencarian + 8 kategori (Akun, Privasi, Chat, Notifikasi dan suara, Tampilan, Penyimpanan dan data, Aksesibilitas, Bantuan dan informasi), submenu, toggle ON/OFF,
   daftar pilihan. Semua 28 pengaturan lama dipertahankan dengan kunci penyimpanan yang sama (tidak ada yang ter-reset). Tambahan: hapus model AI di perangkat.
5. **OpenRouter saja**: `api/chat.js` tanpa jalur Gemini; `api/imagine.js` memakai OpenRouter Images API (model gratis bawaan `sourceful/riverflow-v2.5-fast:free`, model Pro opsional, cadangan opsional).
6. **APK tanpa address bar**: penyebabnya `assetlinks.json` tidak ada di repo. Ditambah `api/assetlinks.js` + rewrite, manifest dilengkapi, ikon maskable, panduan `PANDUAN-ANDROID.md`, template Bubblewrap.
7. Dari sesi sebelumnya (tetap ada): tombol back HP mundur satu layar, Liquid Glass (Android 16+, developer bisa menguji di versi lama), cincin status di header chat, privasi undangan grup,
   Faisal AI tidak nyelonong (aturan BATAS), perbaikan keamanan (akun developer harus verified, SSRF push, pembatas laju di Firestore, header keamanan, CSP mode lapor).

## File baru
`api/imagine.js`, `api/assetlinks.js`, `settings.css`, `glass.css`, `polish.css`, `PANDUAN-ANDROID.md`, `PANDUAN-DEPLOY.md`, `HASIL-PENGUJIAN.md`, `android/twa-manifest.template.json`,
`scripts/gen-persona.js`, `img/pm-maskable-192.png`, `img/pm-maskable-512.png`.

## File dihapus
`emoji.js` (set emoji gambar sudah dihapus dari aplikasi).

## Tidak diubah (sengaja)
Firebase/Firestore (struktur data dan aturan), autentikasi, sistem akun, `api/tts.js` (Suara Faisal masih memakai ReplicaVox atau Gemini TTS; lihat README), pembayaran Pro.
