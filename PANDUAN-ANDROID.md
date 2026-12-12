# Panduan APK Android: layar penuh tanpa address bar

## 1. Penyebab address bar muncul (hasil audit repo)

Tampilan lo (alamat `faisal-web-ai.vercel.app`, tombol ✕, Share, ⋮) adalah **Chrome Custom Tab**. Trusted Web Activity (TWA) hanya
tampil layar penuh kalau Chrome berhasil memverifikasi bahwa **website mengizinkan APK itu**. Verifikasi dilakukan lewat file
`https://faisal-web-ai.vercel.app/.well-known/assetlinks.json`.

Di repo, **file itu tidak ada sama sekali** (`vercel.json` hanya punya aturan header untuknya, filenya tidak ada). Jadi verifikasi
pasti gagal dan Chrome jatuh ke Custom Tab. Ini bukan bug di PWABuilder dan bukan soal CSS.

Yang sudah gue kerjakan di repo:
- `api/assetlinks.js` + aturan `rewrites` di `vercel.json`: alamat `/.well-known/assetlinks.json` sekarang dilayani dari env Vercel.
- `manifest.webmanifest` dilengkapi (`id`, `display_override`, `orientation`, kategori, ikon **maskable** baru `img/pm-maskable-*.png`).

Yang TIDAK bisa gue kerjakan di sini (dan kenapa): membuat APK. Dibutuhkan Android SDK, koneksi internet, dan **keystore lo**
(kunci penanda tangan). Sidik jari (SHA-256) berasal dari keystore itu, jadi gue tidak akan mengarang nilainya.

## 2. Cara memperbaiki APK PWABuilder yang sekarang (disarankan)

1. Di [pwabuilder.com](https://www.pwabuilder.com), masukkan `https://faisal-web-ai.vercel.app` → Package for Stores → Android.
2. Pengaturan penting: **Display mode: Standalone**, Package ID (catat dan jangan diganti-ganti), Status bar color `#1B2A6B`,
   **Signing key: New** (kalau belum punya) atau "Use mine" (kalau sudah punya keystore).
3. Unduh zip-nya. Di dalamnya ada: APK/AAB, `signing.keystore`, `signing-key-info.txt` (berisi SHA-256), dan **`assetlinks.json`**.
   **Simpan keystore + passwordnya di tempat aman.** Hilang berarti tidak bisa update aplikasi yang sama.
4. Buka `assetlinks.json` dari zip itu. Salin seluruh isinya.
5. Di Vercel: Project → Settings → Environment Variables → tambah `ANDROID_ASSETLINKS_JSON` = isi file tadi (satu baris tidak apa-apa).
   (Alternatif: `ANDROID_PACKAGE_NAME` + `ANDROID_SHA256_FINGERPRINTS`, lihat komentar di `api/assetlinks.js`.)
6. **Redeploy** (env baru baru terbaca setelah deploy ulang).
7. Cek di browser: buka `https://faisal-web-ai.vercel.app/.well-known/assetlinks.json`. Harus muncul JSON berisi package ID dan SHA-256 lo
   (bukan `[]`). Cek resmi Google (ganti nilainya):
   `https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://faisal-web-ai.vercel.app&relation=delegate_permission/common.handle_all_urls`
   Hasilnya harus memuat `android_app` dengan package ID lo.
8. **Hapus APK lama dari HP**, pasang APK baru, buka. Kalau masih ada bar, paksa berhenti Chrome (Setelan → Aplikasi → Chrome → Paksa berhenti)
   lalu buka lagi; Chrome menyimpan hasil verifikasi sebentar.

Kalau APK akan diunggah ke Play Store, tambahkan juga sidik jari **Play App Signing** (Play Console → Integritas aplikasi) ke
`ANDROID_SHA256_FINGERPRINTS` / ke JSON-nya. Play menandatangani ulang APK dengan kunci lain.

### Penyebab umum verifikasi gagal
| Gejala | Penyebab | Solusi |
|---|---|---|
| `assetlinks.json` kosong `[]` atau 404 | env belum diisi / belum redeploy | langkah 5 dan 6 |
| JSON muncul tapi tetap ada bar | SHA-256 bukan milik keystore yang menandatangani APK itu (mis. APK debug vs release) | pakai sidik jari dari keystore yang benar, boleh isi lebih dari satu |
| Bar hilang di HP A, ada di HP B | HP B tidak punya Chrome / Chrome dinonaktifkan atau terlalu lama tidak diupdate | pasang dan update Chrome (TWA butuh Chrome, browser lain tidak bisa) |
| Domain tidak cocok | APK diarahkan ke `www`/domain lain | `host` APK harus persis `faisal-web-ai.vercel.app` |
| Alamat dialihkan (redirect) | Chrome tidak mengikuti redirect untuk assetlinks | endpoint ini membalas 200 langsung, jangan tambah redirect di Vercel |

## 3. Perbandingan metode packaging (khusus aplikasi lo)

Fakta dari kode lo: login Google lewat **`signInWithPopup`**, notifikasi lewat **Web Push (`pushManager`)**, memakai kamera/mikrofon
(`getUserMedia`), dan banyak `input type=file`.

| Metode | Layar penuh tanpa bar | Login Google (popup) | Notifikasi Web Push | Upload/kamera/mic | Biaya perubahan kode | Cocok? |
|---|---|---|---|---|---|---|
| **TWA via PWABuilder** (diperbaiki, rekomendasi) | Ya, kalau assetlinks benar | Berjalan seperti di Chrome | Berjalan (Chrome yang mengurus) | Berjalan | Nol, backend tidak berubah | **Terbaik** |
| **TWA via Bubblewrap** (CLI) | Ya (teknologi sama dengan PWABuilder) | Sama | Sama | Sama | Nol | Bagus kalau mau kontrol penuh dan build sendiri (template: `android/twa-manifest.template.json`) |
| **Capacitor** (WebView) | Ya | **Bermasalah**: Google memblokir login OAuth di WebView (`disallowed_useragent`), perlu plugin login native | **Tidak jalan**: WebView tidak mendukung Web Push, harus diganti FCM native + ubah server | Perlu izin native + plugin | Besar (login + push + backend) | Hanya kalau mau investasi ulang |
| **WebView polos** | Ya | Sama masalahnya dengan Capacitor | Sama | Perlu kode native | Besar | Tidak disarankan |

Kesimpulan: untuk mempertahankan login, notifikasi, kamera, dan backend yang sudah ada, **perbaiki TWA**, jangan pindah ke WebView.
Capacitor/WebView akan menyentuh sistem akun dan notifikasi, dan itu bertentangan dengan syarat "jangan rusak autentikasi".

## 4. Bubblewrap (kalau PWABuilder tetap bermasalah)
```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest https://faisal-web-ai.vercel.app/manifest.webmanifest   # isi sesuai android/twa-manifest.template.json
bubblewrap build                  # menghasilkan app-release-signed.apk dan app-release-bundle.aab
bubblewrap fingerprint list       # tampilkan SHA-256 keystore -> masukkan ke Vercel (langkah 5)
```

## 5. Daftar periksa akhir
- [ ] `/.well-known/assetlinks.json` menampilkan package ID dan SHA-256 yang benar
- [ ] APK lama dihapus, APK baru terpasang
- [ ] Chrome terpasang dan diperbarui
- [ ] Layar penuh, tombol back Android mundur satu layar (sudah diurus di `index.html`)
- [ ] Tes: login Google, kirim foto, kamera, notifikasi
