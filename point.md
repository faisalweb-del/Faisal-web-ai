# point.md: catatan diskusi Partical Message (Faisal AI)

Terakhir diperbarui: 13 Desember 2026. Dibuat supaya diskusi bisa dilanjutkan di akun/chat lain tanpa kehilangan konteks.
Kalau chat ini sudah mendekati limit, minta: "perbarui point.md" lalu unduh file ini.

---
## 0. Cara melanjutkan di akun lain (tempel ini di chat baru)

> Aku melanjutkan proyek "Partical Message" (asisten "Faisal AI"). Baca file point.md terlampir sampai habis, lalu lanjutkan dari bagian
> "Belum selesai / langkah berikutnya". Kerjakan langsung di source code (upload juga partical-message-FULL.zip), jangan hanya memberi contoh.
> Aturan: AI chat dan generate gambar HANYA lewat OpenRouter (bukan Gemini), jangan ubah Firebase/Firestore/autentikasi tanpa alasan teknis,
> jangan hapus fitur lama, jangan buat ulang dari nol, jangan mengarang kredensial. Setiap poin diskusi baru dicatat ke point.md.

Lampirkan juga: `partical-message-FULL.zip` (project lengkap).

---
## 1. Konteks proyek
- **Aplikasi**: Partical Message, aplikasi chat ala WhatsApp/WeChat dengan asisten "Faisal AI". Web + PWA + APK (TWA).
- **Domain**: https://faisal-web-ai.vercel.app  | **Repo**: github.com/faisalweb-del/Faisal-web-ai
- **Stack**: satu file `index.html` (~680 KB, JS di dalam satu IIFE) + CSS tambahan, Vercel Functions di `api/*.js`, Firebase Auth + Firestore
  (hanya diakses server lewat Admin SDK; Rules "tolak semua" sudah aktif sejak 23 Okt 2026), Web Push, Service Worker.
- **Pengguna** adalah developer proyek; akun developer ditandai `ct.me.vf === 1` (hanya developer, bukan akun terverifikasi biasa).
- **HP tes**: Android 15, DPI 360 (layar 720 px = 320 dp). APK dibuat dengan PWABuilder.
- **Identitas desain**: biru-indigo, modern, minimalis, profesional, gaya aplikasi chat (WhatsApp/WeChat). Popup menu gelap.

## 2. Aturan dari pengguna (tetap berlaku)
1. AI chat dan generate gambar memakai **OpenRouter saja**. Tidak boleh Gemini API, Google AI Studio, atau Nano Banana. Key hanya di env Vercel.
2. Jangan ubah Firebase/Firestore/autentikasi/provider yang sudah jalan tanpa alasan teknis atau persetujuan.
3. Jangan hapus fitur lama, jangan rombak keseluruhan app, jangan buat menu/handler duplikat.
4. Kerjakan di source code asli, beri ZIP siap deploy, daftar perubahan, hasil tes, dan panduan. Jelaskan spesifik kalau butuh kredensial.
5. Liquid Glass otomatis hanya di Android 16+; akun developer boleh menguji di versi lebih lama.
6. Catat setiap poin diskusi di `point.md`, terutama sebelum limit token.
7. Jawaban dalam bahasa Indonesia santai; di layar HP jawaban sebaiknya ringkas.

---
## 3. Poin diskusi (kronologis) dan statusnya
1. **Review web awal** (landing "lihat perbedaan foto" + alat HD): ternyata repo adalah super-app chat. Status: selesai (hanya audit).
2. **Audit repo + keamanan**: akun developer wajib `emailVerified`; SSRF endpoint push (hanya host FCM/Mozilla/Apple/Windows, dicek saat daftar dan saat kirim);
   tombol balas notifikasi sekali pakai; error internal login tidak bocor; pembatas laju dipindah ke Firestore (`L.rateLimit`); `/api/config?check` dan GET `/api/chat`
   butuh `CHECK_KEY`; header keamanan + CSP mode lapor di `vercel.json`; `.gitignore`. Status: selesai.
3. **Tombol back HP**: dulu keluar aplikasi; sekarang stack layar (sheet, chat, tab, menu, dll), di layar utama harus dua kali tekan untuk keluar. Status: selesai (tes simulasi).
4. **Tema + animasi** (`polish.css`), skeleton shimmer, micro-interaction. Status: selesai; diaudit ulang di poin 11.
5. **Firebase "tolak semua"**: dicek di Console, aturan sudah benar dan aktif. Status: selesai.
6. **Liquid Glass** (`glass.css`): bar bawah pil kaca + lensa yang bisa digeser, Android 16+ otomatis lewat UA-CH, developer bisa menyalakan di versi lama. Status: selesai (tes Chromium, belum di Android 16 asli).
7. **Privasi undangan grup**: Semua / Kontak timbal balik / Tidak ada (`setginv`, `inviteOk`). Status: selesai.
8. **Generate gambar/wallpaper**: awalnya Gemini Nano Banana, lalu **diganti ke OpenRouter Images API** (`api/imagine.js`, model gratis bawaan `sourceful/riverflow-v2.5-fast:free`,
   model Pro opsional, cadangan opsional, jatah Free 2 / Pro 8 per hari, refund kalau gagal, moderasi kata kunci). Status: selesai di kode; belum dites dengan key OpenRouter asli.
9. **Cincin status di header chat** (ketuk = buka status), **reaksi gaya WhatsApp**, **hapus set emoji gambar** (`emoji.js` dihapus), **Faisal AI tidak nyelonong**
   (aturan BATAS di persona; saran balasan/ringkasan/terjemahan pakai system prompt netral). Status: selesai.
10. **Paket 9 poin** (animasi, hapus background, reaksi 8 emoji, Pengaturan baru, OpenRouter, APK, performa, docs, ZIP):
    - Hapus background: model tetap RMBG-1.4; pindah ke Web Worker + OffscreenCanvas + WebGPU (cadangan WASM), job latar belakang, tombol Batal, status jelas.
    - Reaksi 8 emoji 👍 ❤️ 😂 😮 😢 🙏 🔥 💯 + (+), termasuk saluran (`EMOJI_OK` di server).
    - Pengaturan baru: pencarian + 8 kategori + submenu + toggle (semua 28 pengaturan lama dan kunci `fz-*` dipertahankan).
    - OpenRouter-only: jalur Gemini dihapus dari `api/chat.js`.
    - APK tanpa address bar: **penyebab = `assetlinks.json` tidak ada di repo**. Ditambah `api/assetlinks.js` (+ rewrite), manifest dilengkapi, ikon maskable, `PANDUAN-ANDROID.md`.
    Status: selesai di kode; verifikasi domain TWA perlu data dari PWABuilder (lihat bagian 7).
11. **DPI + menu titik tiga** (terbaru): `density.css` + skrip di `<head>` menghitung `--u` (0,90..1,08) dari lebar layar dalam dp; bar, ikon, area sentuh >= 44 px, menu ikut skala.
    Menu 2 halaman: halaman 1 (Tandai semua dibaca, Pesan berbintang, Catatan saya, Ajak teman, Akun saya, Pengaturan, + Lainnya), halaman 2 (Alat seru, Pengingat, Pencapaian,
    Mode jangan ganggu, Folder chat, + Kembali). Status: selesai (76 pemeriksaan Chromium lulus).

---
## 4. Keputusan teknis dan alasannya
- **TWA (diperbaiki), bukan Capacitor/WebView**: app memakai login Google lewat `signInWithPopup` (diblokir Google di WebView) dan Web Push (tidak ada di WebView). Pindah ke WebView = ubah akun + notifikasi.
- **Penyebab 4+ menit hapus background**: inferensi di thread utama, WASM satu thread, resize/loop piksel JavaScript. Model tidak diganti. Kecepatan nyata belum terukur (butuh HP asli).
- **Densitas**: variabel `--u` dari lebar layar dp, bukan DPI yang dikunci; hanya "kerangka" UI, bukan isi pesan.
- **Menu**: popup gelap di mode gelap dan terang (sama seperti tema WeChat sebelumnya); posisi dihitung dari tombol pemicu (`hmPlace`), `stopPropagation` pada Lainnya/Kembali karena menu ada di dalam `homeEl` yang menutup menu saat diklik.
- **Daftar chat** dulu memutar animasi masuk tiap digambar ulang (jank); sekarang dihapus. Chip reaksi hanya beranimasi saat baru (`.rx-pop`).
- **Persona** dibangun dari RULES di `index.html`: jalankan `node scripts/gen-persona.js` (atau `... . check` untuk verifikasi) setelah mengubah aturan.
- **Suara Faisal** (`api/tts.js`) TIDAK diubah: masih ReplicaVox atau Gemini TTS (kalau `GEMINI_API_KEY` diisi). Tanyakan pengguna sebelum mengubah.

## 5. Peta file penting
`index.html` (aplikasi), `polish.css`, `glass.css`, `settings.css`, `density.css`, `api/chat.js`, `api/imagine.js`, `api/assetlinks.js`, `api/persona.js`, `api/_lib.js` (kuota, PLANS, rateLimit),
`api/contacts.js`, `api/channels.js`, `api/sync.js`, `api/tts.js`, `api/assist.js`, `vercel.json` (header, CSP report-only, rewrite assetlinks, maxDuration imagine 60 dtk),
`manifest.webmanifest`, `version.json` (latest 1.4), `scripts/gen-persona.js`, `android/twa-manifest.template.json`,
dokumen: `README.md`, `CHANGELOG.md`, `PANDUAN-DEPLOY.md`, `PANDUAN-ANDROID.md`, `HASIL-PENGUJIAN.md`, `PASANG-FIREBASE.md`.

## 6. Environment Variables di Vercel
`OPENROUTER_API_KEY` (wajib), `FAISAL_MODELS`, `FAISAL_IMAGE_MODEL`, `FAISAL_IMAGE_MODEL_PRO`, `FAISAL_IMAGE_FALLBACK`, `IMAGE_DAILY_CAP` (bawaan 45 model gratis / 150 berbayar),
`ANDROID_ASSETLINKS_JSON` (untuk APK), `CHECK_KEY`, serta yang sudah ada (Firebase service account, `ADMIN_EMAILS`, dst). Detail: `PANDUAN-DEPLOY.md`.

## 7. Belum selesai / langkah berikutnya
1. **Pengguna**: upload ZIP ke GitHub (hapus `emoji.js`), tunggu Vercel deploy, pastikan `OPENROUTER_API_KEY`, bikin APK baru dan tes di HP.
2. **APK tanpa address bar**: ambil `assetlinks.json` dari ZIP PWABuilder, isi ke env `ANDROID_ASSETLINKS_JSON`, redeploy, cek `/.well-known/assetlinks.json`, hapus APK lama lalu pasang baru.
   Package ID dan SHA-256 berasal dari keystore pengguna; tidak boleh dikarang. APK tidak bisa dibuat di sini (tidak ada Android SDK/internet/keystore).
3. **Tes di HP asli** yang belum bisa dilakukan: kecepatan hapus background (RMBG-1.4 asli, WebGPU), generate gambar dengan key OpenRouter asli, Liquid Glass di Android 16,
   `interactive-widget=resizes-content` (keyboard), notifikasi push, kamera/mikrofon, login Google, tampilan DPI 360 sebenarnya (screenshot Partical sendiri tidak pernah terkirim, hanya WhatsApp).
4. **Pembayaran Pro otomatis** (Midtrans/Xendit) belum dikerjakan: butuh akun payment gateway pengguna.
5. **Opsional**: Firestore TTL untuk koleksi `ratelimit` (field `exp`); menghosting model RMBG sendiri di `/models/rmbg-1.4/`; membalik CSP report-only jadi enforcing setelah dicek.
6. **Tanya pengguna**: apakah `api/tts.js` (Suara Faisal) juga mau dipindah dari Gemini TTS.

## 8. Catatan penting dan jebakan
- Model gratis OpenRouter punya batas harian untuk seluruh akun; kalau error "data policy/no endpoints", izinkan endpoint gratis di openrouter.ai/settings/privacy.
- Lisensi RMBG-1.4 (Bria) membatasi pemakaian komersial; relevan karena ada paket Pro.
- Dalam tes otomatis, dialog "Update tersedia" (`.pick`) muncul kalau `?apk=` lebih lama dari `version.json` dan menutupi tombol. Naikkan versi di URL tes saat `version.json` naik.
- Jangan pakai `pkill -f "http.server ..."` di shell yang perintahnya memuat teks yang sama (membunuh dirinya sendiri); pakai PID.
- Pengguna sempat tidak melihat fitur baru karena update belum di-deploy (bar bawah masih versi lama).

## 9. Hasil pengujian terakhir (kode final, Chromium/Node tanpa internet)
Back HP 16/16; deteksi alat 28/28; OpenRouter (gambar+chat) 18/18; undangan grup lulus; worker hapus background 9/9 (model tiruan); Pengaturan 29/29 + integrasi app asli 15/15;
menu + densitas 76/76 (6 ukuran layar); boot `index.html` asli 0 error JS; sintaks semua API/JS lulus. Batas: lihat `HASIL-PENGUJIAN.md`.

## 10. File yang diserahkan
`partical-message-FULL.zip` (project lengkap, 63 file), `partical-message-UPDATE-saja-yang-berubah.zip` (30 file, timpa di GitHub), `preview-menu-vs-whatsapp.png`, dan `point.md` ini.

---
## 12. Perbaikan bug (14 Desember 2026), tahap 1
- **Wallpaper OpenRouter**: endpoint `/api/v1/images` dan model `sourceful/riverflow-v2.5-fast:free` terverifikasi ada. Pesan lama menggabungkan dua penyebab (404 dan kebijakan data privasi), jadi sekarang dipisah.
  Akun developer melihat error asli OpenRouter (`detail`) di chat. Ditambah `response_format: b64_json` dan cadangan kalau respons berupa URL. Catatan: latensi model gratis bisa >60 dtk, sedangkan `maxDuration` 60 dtk (pesan "Kelamaan" muncul bila kena).
  File: `api/imagine.js`, `index.html`. Belum dites dengan key asli.
- **PAP hilang jadi teks**: penyebab = `sendPap()` hanya menyimpan teks `(Faisal mengirim pap)` ke riwayat. Sekarang foto disimpan ke IndexedDB (`kind:'pap'`, record `t:'pap'`), dipulihkan saat buka obrolan, dihapus bersama obrolan. File: `index.html`.
- **Belum dikerjakan**: Liquid Glass sesuai video, performa buka chat, teleponan, VN 70/30, emosi TTS, sistem update (progres unduh asli).
- Temuan: `img/pap/` kosong di ZIP ini (foto pap harus ada di repo); file lama di root (`_lib.js`, `chat.js`, `assist.js`, `contacts.js`, `emoji.js`) berbeda dari `api/` dan ikut tersaji publik oleh Vercel.

## 13. Tahap 2 (14 Des 2026)
- **Liquid Glass** (`glass.css` v2 + `glassRefract` di index.html): lensa tab memakai refraksi SVG displacement (kapsul), tepi berpendar oranye/biru, kilau lengkung; tombol bulat chat + FAB dapat kilau atas. Hanya Chromium, mati di HP lemah (`glass-lite`). BELUM dilihat di HP asli, nilai `scale=20` mungkin perlu disetel.
- **VN 70/30**: `vnMix()`; acak 30%, teks disembunyikan saat VN, record `bot.vn=1` dimuat ulang dari cache suara (`fz-tts`, maks 150). Limit suara habis / balasan panjang/daftar/link / fitur belum update -> teks.
- **Update app**: muncul tiap aplikasi dibuka (tombol Update/Nanti), unduh APK dengan progres byte asli lalu tombol Pasang; kalau fetch diblokir CORS -> buka tautan. `version.json`: latest 1.5, `needs` {vn, glass2} mengunci fitur baru untuk APK yang belum update (fitur lama jalan). `download` MASIH KOSONG: isi URL APK (harus mengizinkan CORS agar progres tampil).
- Belum: emosi TTS, teleponan streaming, performa buka chat.

## 14. Tahap 3 (14 Des 2026)
- **Emosi Faisal**: `emoOf()/emoPreset()` mendeteksi 7 gaya (santai, biasa, senang, sedih, ngambek, bercanda, marah) dari isi balasan -> `style` Gemini (intonasi, tempo, jeda, tekanan). `api/tts.js` batas style 60 -> 200 karakter. Hanya efektif di jalur Gemini; Replicavox mengabaikan style.
- **Telepon lebih cepat**: backend `fast` (maks 160 token, 1 percobaan, 2 model) + suara dipecah 2 potong (kalimat pertama duluan). Konsekuensi: tiap potong menghitung 1 jatah suara.
- **Penyedia TTS**: Gemini jadi bawaan kalau `GEMINI_API_KEY` ada (keputusan pengguna: Replicavox tidak dipakai lagi). Replicavox hanya kalau `TTS_PROVIDER=replicavox`. Cadangan `generateContent` ditambahkan. Cek: `/api/tts?key=CHECK_KEY`. Belum dites dengan key asli.
- Belum: performa buka chat teman, cadangan generateContent.

## 15. Performa buka chat teman (14 Des 2026)
- Penyebab lambat: tiap buka, layar dikosongkan lalu menunggu 80 pesan dari server (`after:0`), tanpa cache.
- Perbaikan (`index.html`): `pmCacheLoad/pmCacheSave` menyimpan 40 pesan terakhir per obrolan (maks 12 obrolan, localStorage `fz-mc-<uid>-<id>`), chat tampil langsung lalu `pollThread(true, warm)` hanya meminta pesan baru (`after`/`rts`, jalur cepat server). Cache dihapus saat Keluar akun. Realtime tidak diubah.
- Catatan: pesan tersimpan polos di perangkat (seperti riwayat Faisal AI).
- Belum diukur di HP asli. Belum: render ulang komponen lain, cadangan lain.

## 16. UI fix (14 Des 2026) - file: index.html, uifix.css (baru), manifest.webmanifest, android/twa-manifest.template.json, version.json
- Seleksi teks: `body{user-select:none}`, input/textarea/.selectable/.fz-txt tetap bisa; `selectionchange` membersihkan seleksi di area non-input; contextmenu non-input dicegah.
- Chip kategori: pil 36px, tanpa border, scroll-snap, tidak terpotong (<=360px lebih rapat).
- Info kontak: `infoTidy()` (hero sederhana, aksi cepat, grup baris, ikon SVG seragam, submenu "Fitur lainnya"). Info grup tidak diubah.
- Status bar/atas: `syncBars()` mengubah `meta theme-color` per tema; manifest dan template TWA dinetralkan (#0B0F17). `fsWant()` dimatikan, aplikasi tidak lagi memaksa layar penuh (navigasi Android tetap tampil). APK perlu dibangun ulang agar warna statis ikut berubah.
- Tab Saya: tombol "Akun saya" -> `openAcct()` (halaman lama). Glass: bar atas/search/chip transparan, latar dasar mengikuti tema.
- Daftar chat: urutan Arsipkan -> Faisal AI -> kontak (Faisal tidak ikut urutan aktivitas).
- BELUM diuji di perangkat. 7 screenshot referensi tidak terkirim (tidak ada gambar baru di pesan).

## 17. Header, anti-zoom, foto kontak terlindungi (14 Des 2026)
- Header chat ala WhatsApp: panah SVG, foto 38px, nama + status, ikon cari, menu; menyatu dengan layar tanpa garis. Layar chat masuk bergeser dari kanan (`ptSlideIn`, .26s). Ikon telepon/video TIDAK ditambahkan karena belum ada fitur telepon antar teman.
- Anti-zoom: viewport `maximum-scale=1,user-scalable=no`, `touch-action: pan-x pan-y`, blok gesturestart/cubit/ctrl+wheel.
- Foto kontak: (1) tekan foto di daftar chat -> kartu pratinjau (`photoCard`: nama, tombol pesan + info); (2) tekan foto di menu info -> layar penuh "Foto profil" (`secureView`). Keduanya digambar di canvas + watermark (nomor sendiri disamarkan + jam), tanpa simpan/seret/tekan lama, tertutup hitam saat aplikasi tidak aktif, dan memanggil `PMNative.setSecure`.
- Layar hitam di screenshot/rekaman TIDAK bisa dari web; butuh APK native (android/PANDUAN-FLAG-SECURE.md). Belum diuji.

## 18. Keamanan akun (14 Des 2026) - file baru: api/_session.js, api/security.js, KEAMANAN-LANGKAH-DEPLOY.md; ubah: api/_lib.js (getUser), index.html, uifix.css
- Audit: Firebase Auth + Firestore via Admin SDK di Vercel; semua endpoint lewat `L.getUser` (satu titik). Server membaca isi pesan (fitur stats, push 120 karakter) -> E2EE belum bisa tanpa mengubah fitur itu.
- Sesi per perangkat (`sessions/{uid}/s/{sid}`, rahasia 256 bit, hash SHA-256), header `X-Session`, status active/pending/revoked. Login segar (<15 mnt) = aktif; token lama tanpa login ulang = pending (perlu disetujui perangkat lain). Perangkat pertama dipercaya. `SESSION_ENFORCE=1` memaksa sesi.
- Login baru: push + modal "Login Baru Terdeteksi" (perangkat, sistem, lokasi perkiraan, waktu+zona), tombol Periksa aktivitas / Ini saya. Halaman "Perangkat & Aktivitas Login" (tab Saya): daftar, status Perangkat ini/Dikenali/Perangkat baru/Menunggu, akhiri sesi (konfirmasi), keluar dari semua perangkat lain, riwayat. 401 -> klien memeriksa status dan keluar otomatis kalau dicabut.
- Cache pesan teman dienkripsi AES-GCM (kunci non-extractable di IndexedDB), dihapus saat keluar/dicabut.
- Pengujian: 22 tes server (Firestore tiruan) lulus; tampilan klien dengan jsdom; enkripsi bolak-balik. BELUM: Firebase asli, 2+ HP sungguhan.

## 19. Info kontak bulat + generate wallpaper dimatikan (14 Des 2026)
- Foto di Info kontak: bulat, tanpa ring (penyebab ring warna = `body.pro-on .ct-av.big` proRing untuk semua avatar besar). Tekan foto -> tetap tampil utuh (persegi) di penampil terlindungi. Hanya info kontak teman; avatar lain tidak diubah.
- Generate gambar/wallpaper AI dimatikan lewat `GEN_ON=false` (index.html); FAQ dan persona (klien + api/persona.js) dibuat jujur. Penyebab error aslinya: pesan "Model gambar tidak ditemukan di OpenRouter" = HTTP 404 -> cek `FAISAL_IMAGE_MODEL` di Vercel (model bawaan `sourceful/riverflow-v2.5-fast:free` mungkin sudah tidak ada). Wallpaper chat dari foto galeri tetap berfungsi.

## 20. Liquid Glass seluruh permukaan (14 Des 2026) - file: uifix.css, index.html (v=5)
- Penyebab "persegi hitam": `body.wc .ct-item.pmrow ... {background: var(--wc-card) !important}` + `body.wc .home-list` solid. Sekarang di `body.glass` baris daftar (`.ct-item`, `.sp-row`, `.wc-it`) jadi kartu kaca (fill translusen + tepi + kilau, tanpa blur per baris supaya ringan), pemisah dihapus; `.ctsheet` (info kontak) memakai latar gradien kaca; `.ig`, `.ia button`, `.secp-card` ikut kaca. Terang/gelap mengikuti variabel `--g-*`. Belum dilihat di HP.

## 21. Tautan chat + Bantuan & Umpan Balik (14 Des 2026)
- Audit: kontak berbasis nomor 12 digit (`numbers/{num}`), daftar kontak hanya membaca nomor dari entri kontak -> kontak via tautan disimpan tanpa nomor. Admin = `ADMIN_EMAILS`. Routing: `vercel.json` rewrites; SW tidak mencegat navigasi.
- Server baru: `api/_links.js` (ops `lnk*` di contacts.js: lnkget/lnkset/lnkinvite/lnkpeek/lnkadd/lnkof), `api/links.js` (publik GET), `api/feedback.js` (+ `api/_push.js`). `api/config.js` menambah `linkBase` dari env `LINK_DOMAIN`. Koleksi baru: usernames, invites, reports.
- Web: `link.html` (halaman pembuka, tema Partical, tanpa HTML dari input), rewrites `/send`, `/invite/:code`, `/@:u`, `/:u`. Klien: `?pm=` ditahan sampai login lalu kartu profil (Mulai chat), halaman Tautan & Username (salin/bagikan/QR), baris Bagikan tautan profil di Info kontak, Bantuan & Umpan Balik (form bug/saran, Laporan saya, dashboard admin).
- Domain obrolan.chat BELUM terverifikasi tersedia. Lihat TAUTAN-OBROLAN-CHAT.md.
- Tes: tests/security.test.js (22), tests/links-feedback.test.js (53), jsdom untuk link.html dan layar klien. BELUM: Firebase asli, HP nyata, App Links.
- Catatan perbaikan: berkas tes di paket keamanan sebelumnya ada di api/ (akan jadi endpoint Vercel); sekarang di tests/.


## 22. Gabung ke struktur hemat fungsi + nomor +07 + video (15 Des 2026)
- Dasar: ZIP "Faisal-web-ai-main__2__1" (15 fungsi -> 9 lewat router `api/[...path].js`; modul `api/_*.js` bukan fungsi). Semua perubahan baru mengikuti ini; JANGAN menambah file di `api/` tanpa awalan `_` (cek: `node scripts/count-functions.js`, batas Hobby 12).
- Dipasang dari patch optimasi yang belum terpasang: OPTIMASI-FUNGSI-VERCEL.md, scripts/count-functions.js, tests/router.test.js; `scripts/gen-persona.js` kini menulis `api/_persona.js`; tes links-feedback memakai `_links_public.js`.
- Nomor +07: `pmNum()` (klien + `api/contacts.js`) menerima +07/spasi/tautan; `fmtPm()` untuk tampilan, `fmtNum()` tetap untuk kolom input. Nomor tersimpan tetap 12 digit. Tautan nomor `/+07<12 digit>` (rewrite `vercel.json`, halaman `link.html` tanpa pencarian server, lanjut ke `?pm=num|...` -> alur tambah kontak yang ada). `https://obrolan.chat+07...` bukan URL valid (hostname tidak boleh `+`).
- Video `video/cara-tautan.mp4` (1280x720, 10 dtk, H.264, 30 fps, ~650 KB) + poster; baris "Cara membuat tautan" di tab Saya dan tombol di halaman Tautan & Username.
- Faisal AI: FAQ (3 entri baru) + aturan TAUTAN CHAT di `index.html`; `api/_persona.js` dibangun ulang dari sana. Teks FAQ "HD-kan foto" yang masih menyebut Generate gambar sudah dibetulkan.
- Tes: security 22, links-feedback 53, router 10, nomor-pm 26. BELUM: Firebase asli, HP nyata, domain obrolan.chat, pemutaran video di Android.


## 23. Hemat kuota Vercel/Firestore (15 Des 2026)
- Struktur Vercel sudah valid: 9 fungsi, `@vercel/fs-detectors` tanpa error/peringatan, `@vercel/routing-utils` valid, ukuran 25 MB / 95 file. "Penuh lagi" paling mungkin kuota pemakaian (invocation, provisioned memory, Firestore baca/tulis), bukan jumlah fungsi.
- Akar: polling chat 1 dtk. Kini `pollDelay()` adaptif (index.html), ping 45 dtk, kehadiran 30 dtk, penyegaran daftar 45 dtk, batas online server 100 dtk. Simulasi: hemat 58% (chat ramai) sampai 91% (di latar). `tests/polling.test.js`.
- `.vercelignore` baru. Tes polling ditambahkan ke tests/README.md dan OPTIMASI-FUNGSI-VERCEL.md.
- BELUM dikerjakan (permintaan pesan sebelumnya): hapus tautan username (pakai tautan nomor +07 saja), logo login jadi Partical Message, DPI/ukuran seperti WhatsApp 360dp, bar navigasi tidak hilang, geser untuk reply + perbaikan pratinjau reply transparan di stiker, menu dengan ikon SVG, notifikasi (nama + foto bulat + balasan), semua foto kontak bulat.


## 24. Satu fungsi saja (15 Des 2026)
- Pemicu: pengguna sengaja menambah `_` pada nama file agar deploy lolos, lalu ZIP update menimpa dan mengembalikan nama tanpa `_` (fungsi bertambah lagi). Penjelasan kuota di bagian 23 hanyalah dugaan tambahan; polling adaptif tetap dipakai.
- Semua handler jadi `api/_<nama>.js`; satu-satunya fungsi `api/[...path].js` (ROUTES berisi 14 endpoint). `vercel.json` functions -> `api/[...path].js` (maxDuration 60). Pola `api/imagine.js` lama akan membuat deploy ditolak bila filenya berubah, jadi sudah diganti.
- `scripts/fix-underscore.js` (--check/--timpa/--simpan) + tes `tests/structure.test.js` dan `tests/fix-underscore.test.js`. Pesan klien "Upload api/..." diganti "Deploy ulang proyek".
- Tes: structure 11, fix-underscore 9, security 22, links-feedback 53, router 10, nomor-pm 26, polling 9. BELUM: deploy sungguhan di Vercel, 60 detik untuk semua endpoint di akunmu (batas Hobby bergantung Fluid Compute).
