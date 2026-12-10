# Tjap Macan — POS Kasir, Self-Ordering Kiosk & Katalog IG

Sistem **Point of Sale (POS)** modern, gratis, dan siap iPad/tablet untuk **Tjap Macan** (`@tjapmacancoffee`). Dirancang dengan identitas motif leopard organik & warna oranye-karamel khas logo Tjap Macan, **Three.js 3D Logo Interaktif**, **Self-Ordering Kiosk (SOK)**, **QRIS Dinamis EMVCo**, **Firebase Auth & Cloud Firestore Realtime**, serta **Etalase Katalog Bio Instagram**.

[![Instagram](https://img.shields.io/badge/Instagram-@tjapmacancoffee-D97724?style=for-the-badge)](https://www.instagram.com/tjapmacancoffee?gwpx=ZDNlZDc0MzIxNw==)

---

## Pemisahan Akses User vs Admin

| Mode | URL | Akses |
|---|---|---|
| **User / Self-Ordering Kiosk** | `/` atau `/?mode=kiosk` | Terbuka untuk pelanggan di gerai. Pelanggan **tidak bisa mengakses panel admin**. |
| **Katalog Publik Bio IG** | `/?view=katalog` | Etalase menu, foto produk, harga, jam buka, dan tombol pesan WhatsApp untuk bio `@tjapmacancoffee`. |
| **Admin / Kasir POS** | `/?mode=admin` atau `/admin` | **Wajib Login Admin** (Firebase Authentication Email/Google, atau login lokal). Akses penuh ke Dashboard, Mesin Kasir, Antrean Kiosk, Kelola Menu, Laporan, dan Pengaturan. |

---

## Fitur Utama

- **Identitas Visual Tjap Macan (Anti-Generic UI)**
  - **Three.js 3D Logo Tjap Macan** di banner atas keseluruhan (interaktif mengikuti kursor/sentuhan & klik putar 360°).
  - Pola motif **Leopard** organik + palet oranye-karamel (`#D97724`) & merah stempel (`#C81D1D`) sesuai logo asli.
  - Tanpa emoticon di seluruh tampilan, angka *tabular geometric sans*, efek **3D Card Hover / Tilt**, dan **Skeleton Shimmer Loading**.
- **Keamanan Admin & Firebase Cloud**
  - Siap **Firebase Authentication** (Email/Password + Google Sign-In) & **Cloud Firestore** real-time lintas perangkat (Tablet Kiosk ↔ Laptop/iPad Kasir).
  - Dilengkapi `firestore.rules` dengan isolasi role Admin, proteksi data transaksi/omzet dari pelanggan, dan validasi pesanan Kiosk.
  - Tetap bekerja penuh secara offline/lokal (`IndexedDB` + `BroadcastChannel` 2-tab real-time) bahkan sebelum kunci Firebase diisi.
- **Self-Ordering Kiosk & QRIS Dinamis EMVCo**
  - Konverter standar **EMVCo QRIS Bank Indonesia** (Tag 54 + CRC16-CCITT): tempel string QRIS statis resmi (GoPay Merchant / BCA / BRI / Dana Bisnis) di **Pengaturan**, maka Kiosk & Kasir otomatis menampilkan QR scannable sesuai total belanja.
  - Pesanan Tunai dari Kiosk langsung mengirim notifikasi real-time + bunyi dering ke layar Admin Kasir lengkap dengan kalkulator **Kembalian** instan.
- **Mesin Kasir, Struk Fleksibel & Manajemen Menu**
  - Filter **Best Seller**, **Menu Baru**, serta kategori kustom.
  - Input **Nama Kasir Bertugas** per shift langsung di layar kasir & otomatis tercetak di struk.
  - **Struk Thermal 58mm / 80mm** yang memanjang otomatis mengikuti sebanyak apa pun item pesanan.
  - Tambah/edit/hapus menu & kategori, unggah foto produk, varian harga, status stok **Tersedia / Habis**, export **CSV/Excel**, dan **Backup / Restore JSON**.

---

## Menjalankan Lokal & Hubungkan Firebase

```bash
npm install
npm run dev
```

Untuk menghubungkan proyek Firebase milikmu:
1. Login Firebase CLI: `npx -y firebase-tools@latest login`
2. Buat atau pilih proyek Firebase: `npx -y firebase-tools@latest use <PROJECT_ID>`
3. Ambil konfigurasi Web SDK dan salin ke `.env.local` (lihat contoh di `.env.example`).
4. Deploy aturan keamanan Firestore & auth:
   ```bash
   npx -y firebase-tools@latest deploy --only firestore:rules,auth
   ```

---

## Deploy Gratis (Vercel, Firebase Hosting, atau GitHub Pages)

- **Vercel (Direkomendasikan):** Import repo `Sistem-POS-Tjap-Macan` di Vercel, tambahkan variabel `VITE_FIREBASE_*` (jika sudah siap), lalu deploy gratis dengan URL bersih `/admin`, `/?mode=kiosk`, dan `/?view=katalog` (sudah didukung `vercel.json`).
- **Firebase Hosting:** Jalankan `npm run build` lalu `npx -y firebase-tools@latest deploy --only hosting`.
- **GitHub Pages:** Aktifkan **Settings → Pages → Source: GitHub Actions** (workflow sudah tersedia di `.github/workflows/deploy.yml`).
