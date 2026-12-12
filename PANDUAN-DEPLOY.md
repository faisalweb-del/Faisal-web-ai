# Panduan pasang dan deploy

## 1. Upload ke GitHub
- Cara paling mudah: unduh `partical-message-FULL.zip`, ekstrak, lalu timpa isi repo (folder `api/`, `img/`, semua file di folder utama).
- Atau pakai `partical-message-UPDATE-saja-yang-berubah.zip`: ekstrak ke folder repo dan timpa. **Hapus `emoji.js` dari GitHub** (sudah tidak dipakai).
- Vercel akan deploy otomatis. Tunggu status "Ready", lalu tutup dan buka lagi aplikasi.

## 2. Environment Variables di Vercel (Settings, Environment Variables), lalu Redeploy
| Nama | Wajib? | Isi |
|---|---|---|
| `OPENROUTER_API_KEY` | Ya | key dari openrouter.ai (`sk-or-...`), dipakai chat dan gambar |
| `FAISAL_MODELS` | Tidak | model chat, dipisah koma (bawaan: dua model gratis) |
| `FAISAL_IMAGE_MODEL` | Tidak | model gambar utama (bawaan `sourceful/riverflow-v2.5-fast:free`, gratis) |
| `FAISAL_IMAGE_MODEL_PRO` | Tidak | model berbayar yang lebih bagus untuk akun Pro, mis. `bytedance-seed/seedream-4.5` (sekitar $0,05 per gambar) |
| `FAISAL_IMAGE_FALLBACK` | Tidak | model cadangan kalau yang utama sibuk |
| `IMAGE_DAILY_CAP` | Tidak | batas gambar per hari untuk seluruh pengguna (bawaan 45 untuk model gratis, 150 untuk berbayar) |
| `ANDROID_ASSETLINKS_JSON` | Untuk APK | isi `assetlinks.json` dari PWABuilder (lihat PANDUAN-ANDROID.md) |
| `CHECK_KEY` | Tidak | kata sandi untuk diagnostik `/api/config?check=1&key=...` |
| `FIREBASE_SERVICE_ACCOUNT`, `ADMIN_EMAILS`, dst | Sudah ada | tidak berubah, lihat PASANG-FIREBASE.md |

Cek nama model gambar yang tersedia: https://openrouter.ai/models?output_modalities=image
Catatan model gratis OpenRouter: ada batas permintaan per menit dan per hari untuk seluruh akun OpenRouter lo. Kalau muncul pesan
"Model gambar belum bisa dipakai", buka openrouter.ai/settings/privacy dan izinkan endpoint gratis, atau cek nama model.

## 3. Cek setelah deploy
1. Buka `https://domainmu/api/chat?key=ISI_CHECK_KEY` (kalau CHECK_KEY diisi). `key_terbaca` harus true.
2. Chat Faisal AI, coba "bikinin wallpaper kota neon malam". Lihat Vercel Logs baris `imagine timing ms` untuk waktu tiap tahap.
3. Kirim foto, bilang "hapus background". Pertama kali ada unduhan model (sekali saja), setelahnya cepat.
4. Buka Saya, Pengaturan. Coba cari "tema".
5. Android: ikuti PANDUAN-ANDROID.md, lalu cek `/.well-known/assetlinks.json`.

## 4. Opsional: hosting model hapus background sendiri (lebih cepat dan tidak tergantung Hugging Face)
Taruh file model RMBG-1.4 di `models/rmbg-1.4/` (`config.json`, `onnx/model_quantized.onnx`, dan `onnx/model_fp16.onnx` untuk GPU). Aplikasi otomatis memakainya kalau ada.
Perhatikan lisensi RMBG-1.4 (Bria) sebelum dipakai untuk layanan berbayar.
