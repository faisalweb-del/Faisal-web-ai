# Hasil pengujian

Semua tes dijalankan terhadap kode final di lingkungan tanpa internet dan tanpa perangkat Android. Jujur soal batasnya ada di bawah.

| Area | Cara uji | Hasil |
|---|---|---|
| Tombol back HP (termasuk submenu Pengaturan) | simulasi riwayat browser, 16 skenario | 16/16 lulus (diulang pada kode final) |
| Deteksi permintaan gambar vs alat HD/hapus background | 28 kalimat nyata | 28/28 lulus |
| Generate gambar OpenRouter (format request, model Pro, cadangan, ulang minimal, refund, moderasi, kuota) dan chat hanya lewat OpenRouter | 18 pemeriksaan dengan OpenRouter palsu | 18/18 lulus |
| Undangan grup | 3 mode + kasus kosong | lulus |
| Worker hapus background (resize, mask, transparansi, warna asli, GPU float16, cadangan WASM, mask rusak) | Chromium asli, model TIRUAN | 9/9 lulus |
| Pengaturan baru (8 kategori, pencarian, toggle, picker, Pro, PIN, regresi 17 kunci penyimpanan lama, 8 navigasi) | Chromium, fungsi app di-stub | 29/29 lulus |
| Boot `index.html` asli | Chromium, internet diblokir | 0 error JavaScript |
| Integrasi fungsi asli (Pengaturan 8 kategori, deteksi alat, job hapus background jalur gagal) | Chromium, hook sementara | 15/15 lulus |
| Kepadatan layar dan menu titik tiga: 6 ukuran layar (320 dp = layar 720 px di DPI 360, 360, 393, 412, tablet 600, landscape 780x360), menu 1 dan 2, Kembali tidak menutup popup, popup di dalam layar, baris >= 44 px, 11 pilihan = fungsi asli, 7 pilihan dibuka lewat ketukan nyata, mode terang (kontras 13,5:1) | Chromium emulasi layar sentuh, `index.html` asli | 76/76 lulus |
| Endpoint assetlinks (kosong, env JSON, env package+SHA256, SHA salah) | Node | lulus |
| Sintaks semua API dan JavaScript klien | `node --check` | lulus |

## Yang TIDAK bisa diuji di sini
- **Model RMBG-1.4 sungguhan** (butuh unduh dari internet): pipeline diuji dengan model tiruan, jadi kecepatan nyata belum terukur. Cek Console dan waktu "(N dtk)" di chat.
- **Panggilan OpenRouter sungguhan** (tidak ada key/internet): format request mengikuti dokumentasi OpenRouter Images API, diuji dengan server palsu.
- **APK**: tidak ada Android SDK, internet, atau keystore. Verifikasi domain TWA harus dicek di HP.
- **WebGPU di HP**, Liquid Glass di Android 16, notifikasi push, kamera/mikrofon, login Google: butuh perangkat asli.
- Kecepatan membuka aplikasi dan penggunaan memori di HP: tidak terukur di sini; perbaikannya berdasarkan audit kode.
