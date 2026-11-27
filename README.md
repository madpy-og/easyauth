# easyauth

Browser extension ringan (Manifest V3) untuk menampilkan kode 2FA / TOTP langsung di browser (Chrome, Edge, Brave, dan browser berbasis Chromium lainnya) tanpa perlu bolak-balik melihat HP.

Seluruh perhitungan kode OTP dilakukan secara lokal menggunakan Web Crypto API (`HMAC-SHA1`) dan daftar akun disimpan di `chrome.storage.sync`, sehingga otomatis tersinkron ke profil Chrome yang sedang login.

## Tampilan

![Tampilan extension EASYAUTH](assets/preview.png)

## Fitur

- **Perhitungan TOTP lokal**: Tidak membutuhkan server atau API eksternal.
- **Mendukung Secret Key & `otpauth://`**: Bisa langsung memasukkan Setup Key Base32 (spasi dan tanda `-` dibersihkan otomatis) atau paste link `otpauth://totp/...`.
- **Sinkronisasi profil Chrome**: Data akun tersimpan di `chrome.storage.sync`.
- **Salin 1 klik**: Klik kartu kode untuk menyalin 6 digit OTP ke clipboard.
- **Countdown otomatis**: Hitung mundur sisa waktu dan pembaruan kode otomatis tiap periode (30 detik).

## Struktur Project

```text
easyauth/
├── assets/
│   └── preview.png # Cuplikan tampilan extension
├── DESIGN.md       # Panduan visual Neo-Brutalism
├── manifest.json   # Konfigurasi extension (Manifest V3)
├── background.js   # Service worker pendukung
├── popup.html      # Struktur UI popup extension
├── popup.css       # Styling Neo-Brutalism
├── popup.js        # Logika TOTP, penyimpanan, dan interaksi UI
└── README.md       # Dokumentasi
```

## Tata Cara Pemasangan

### 1. Unduh Repository

Clone repository ini atau unduh sebagai file ZIP dari GitHub lalu ekstrak ke folder di komputermu:

```bash
git clone https://github.com/madpy-og/easyauth.git
```

### 2. Pasang di Browser (Chrome / Edge / Brave)

1. Buka browser dan masuk ke halaman ekstensi:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
2. Aktifkan **Developer mode** (biasanya di pojok kanan atas).
3. Klik tombol **Load unpacked**.
4. Pilih folder `easyauth` hasil clone atau ekstrak tadi.
5. Pin ikon extension di toolbar browser agar mudah diakses.

### 3. Cara Pembaruan (Update)

Jika ada perubahan kode di folder `easyauth` (misalnya setelah `git pull`), buka kembali halaman `chrome://extensions` lalu klik tombol **Reload (↻)** pada kartu extension.

## Cara Penggunaan

1. Klik ikon extension di toolbar browser.
2. Klik tombol **+ Tambah Akun**.
3. Masukkan **Secret Key** (Base32) atau link **`otpauth://...`**, lalu isi **Nama Layanan** (misalnya `GitHub`, `Google`, `Discord`) dan **Email / Username** (opsional).
4. Klik **Simpan Akun**.
5. Kode OTP 6 digit akan langsung tampil. Klik kotak kode untuk menyalinnya ke clipboard.

### Cara Mendapatkan Secret Key

Saat mengaktifkan 2FA di suatu website dan muncul QR Code, pilih opsi **"Tidak bisa scan QR / Masukkan kode setup (Enter setup key)"**. Salin teks kode tersebut ke extension (kamu tetap bisa scan QR yang sama ke aplikasi authenticator di HP sebagai cadangan).

## Catatan Keamanan

- Data *secret key* disimpan di `chrome.storage.sync` milik profil browser kamu dan tidak dikirim ke server pihak ketiga mana pun.
- Pastikan jam sistem pada perangkat selalu akurat karena kode TOTP bergantung pada waktu UTC saat ini.
- Gunakan extension ini di perangkat dan profil browser pribadi.
