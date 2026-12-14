# Layar hitam saat screenshot / rekam layar (seperti WhatsApp di foto profil)

Browser dan PWA TIDAK bisa memblokir screenshot. Yang bisa hanya Android native: `FLAG_SECURE`.
Kode web sudah siap: saat foto kontak dibuka, ia memanggil `window.PMNative.setSecure(true)` kalau ada, lalu `setSecure(false)` saat ditutup.
Di browser biasa panggilan itu diabaikan (yang aktif hanya watermark + tutup hitam saat aplikasi tidak aktif).
Semua kode di bawah BELUM diuji.

## Opsi A: APK berbasis WebView (per layar, persis seperti WhatsApp)
Di `MainActivity` (Kotlin) tambahkan jembatan ke WebView:

```kotlin
class Bridge(private val a: android.app.Activity) {
    @android.webkit.JavascriptInterface
    fun setSecure(on: Boolean) = a.runOnUiThread {
        if (on) a.window.addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE)
        else a.window.clearFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE)
    }
}
// setelah WebView dibuat:
webView.addJavascriptInterface(Bridge(this), "PMNative")
```
Catatan: login Google di WebView sering diblokir Google. Pastikan metode login aplikasi tetap jalan sebelum pindah ke WebView.

## Opsi B: tetap TWA (Bubblewrap / PWABuilder)
TWA tidak punya jembatan JS, jadi tidak bisa per layar. Yang bisa: seluruh aplikasi hitam di screenshot.
Di `LauncherActivity` hasil Bubblewrap, pada `onCreate` sebelum `super.onCreate(...)`:

```java
getWindow().setFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE,
                     android.view.WindowManager.LayoutParams.FLAG_SECURE);
```
Dampak: semua screenshot/rekaman layar aplikasi jadi hitam (termasuk chat), dan pratinjau aplikasi terbaru juga hitam.

## Batas yang tidak bisa dihindari
Foto dari HP lain, atau kamera yang mengarah ke layar, tidak bisa dicegah oleh aplikasi apa pun.
