# Daftar perubahan (versi 1.3 / package 2.3.0)

## Baru dan diperbaiki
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
