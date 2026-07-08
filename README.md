# Kasir Serbaguna

Aplikasi kasir serbaguna berbasis PWA, bisa dipakai di Windows dan Android lewat browser, lalu dipasang seperti aplikasi. Setelah terpasang, aplikasi tetap bisa dibuka offline karena file utama disimpan oleh service worker.

## Teknologi

- HTML untuk struktur aplikasi
- CSS untuk tampilan responsive
- JavaScript untuk fitur PWA/offline
- Python untuk server lokal/API
- SQLite untuk database lokal

## Menjalankan Web Terbaru

Untuk menjalankan versi web terbaru dari aplikasi ini, buka folder proyek lalu jalankan server lokal berikut:

```powershell
cd "d:\kasir_serbaguna_updated\kasir serbaguna"
py -m http.server 8080
```

Jika Anda menggunakan Windows, perintah `cd` hanya perlu dijalankan sekali untuk berpindah ke folder proyek. Setelah server berjalan, buka browser ke:

```text
http://localhost:8080
```

Jika terminal menunjukkan pesan seperti `Serving HTTP on ...`, itu adalah tanda server sudah aktif.

Jika ingin lebih cepat, Anda juga bisa menjalankan file batch yang sudah disediakan:

```powershell
.\Jalankan Aplikasi Kasir.bat
```

Akun default yang bisa dipakai setelah login:

```text
Username: owner
Password: owner123

Username: admin
Password: admin123

Username: kasir
Password: kasir123
```

## Menjalankan PWA dengan Backend Python

```powershell
py backend_server.py
```

Buka di komputer Windows:

```text
http://localhost:8080
```

Untuk HP Android atau komputer lain dalam WiFi yang sama, gunakan alamat yang muncul di terminal, contoh:

```text
http://192.168.1.10:8080
```

Data tetap disimpan offline di browser. Jika backend Python aktif, aplikasi juga akan mencoba menyinkronkan data ke `kasir_serbaguna.db`.

## Buka dan Install Tanpa WiFi yang Sama

Jika ingin aplikasi bisa dibuka dan di-install dari mana saja, upload file web ini ke hosting online yang mendukung HTTPS, misalnya Netlify, Vercel, GitHub Pages, atau hosting sendiri.

File yang perlu di-upload:

```text
index.html
style.css
app.js
service-worker.js
manifest.webmanifest
icon.svg
```

Setelah online, buka alamat website dari Windows atau Android, lalu pilih install aplikasi dari browser. Contoh:

```text
https://nama-usaha-kamu.netlify.app
```

Catatan penting:

- Mode online static/PWA bisa dibuka dari jaringan apa pun dan bisa di-install.
- Data tersimpan di perangkat masing-masing jika tidak memakai backend cloud.
- Jika ingin data semua perangkat selalu sama, backend Python/SQLite perlu diganti atau di-deploy menjadi backend cloud dengan database online.

## Install seperti aplikasi di Windows

1. Jalankan server:

```powershell
py backend_server.py
```

2. Buka `http://localhost:8080` di Microsoft Edge atau Google Chrome.
3. Klik tombol `Install Aplikasi` jika muncul, atau buka menu browser lalu pilih `Apps` / `Install this site as an app`.
4. Setelah terpasang, aplikasi bisa dibuka dari Start Menu Windows.

## Install seperti aplikasi di Android

1. Pastikan HP Android dan komputer server berada di WiFi yang sama.
2. Jalankan server di komputer:

```powershell
py backend_server.py
```

3. Di HP, buka alamat LAN yang muncul di terminal, misalnya `http://192.168.1.10:8080`.
4. Klik tombol `Install Aplikasi` jika muncul, atau di Chrome Android pilih menu titik tiga lalu `Add to Home screen` / `Tambahkan ke layar utama`.
5. Ikon Kasir akan muncul di layar utama HP.

Catatan: jika HP tidak bisa membuka alamat LAN, izinkan Python lewat Windows Firewall atau pastikan komputer dan HP berada di jaringan yang sama.

## Login Awal

```text
User: Owner
PIN: 1234

User: Admin
PIN: 2222

User: Kasir
PIN: 3333
```

## Akses Login

Login aktif secara default saat aplikasi dibuka.

- `Owner`: akses semua menu, termasuk Pengaturan dan Karyawan.
- `Admin`: akses area admin seperti Dashboard Admin, Produk, Stok, Laporan, Pelanggan/Supplier, Keuangan, dan Jasa.
- `Kasir`: hanya akses Dashboard Kasir dan menu Kasir/transaksi.

Untuk menambah Admin atau Kasir:

1. Login sebagai `Owner`.
2. Buka menu `Karyawan`.
3. Isi nama, PIN, dan role `Admin` atau `Kasir`.
4. Simpan karyawan.

Jika usaha dijalankan sendiri tanpa karyawan, Owner bisa membuka `Pengaturan > Keamanan & Aktivitas`, lalu mematikan pilihan `Wajib login saat aplikasi dibuka`.

Untuk mengganti PIN akun yang sedang login, buka `Pengaturan > Keamanan & Aktivitas > Ubah PIN Saya`. Owner tetap bisa mengubah data akun lain lewat menu `Karyawan`.

## Versi Flutter

Source aplikasi Flutter tersedia di folder `flutter_app`.

```powershell
cd flutter_app
flutter create .
flutter pub get
flutter run
```

Build APK Android:

```powershell
flutter build apk --release
```
