# Kafe Tjap Macan — POS Kasir, Self-Ordering Kiosk & Katalog IG

Sistem **Point of Sale (POS)** modern, gratis, dan siap iPad/tablet untuk **Kafe Tjap Macan** (`@tjapmacancoffee`). Dirancang dengan identitas motif leopard organik & warna oranye-karamel khas logo Tjap Macan, **Three.js 3D Logo Interaktif**, **Self-Ordering Kiosk (SOK)** ala McD, **QRIS Dinamis EMVCo**, serta **Etalase Katalog Bio Instagram**.

[![Instagram](https://img.shields.io/badge/Instagram-@tjapmacancoffee-D97724?style=for-the-badge)](https://www.instagram.com/tjapmacancoffee?gwpx=ZDNlZDc0MzIxNw==)

---

## 3 Mode Aplikasi dalam 1 Proyek

| Mode | URL | Fungsi |
|---|---|---|
| **Admin / Kasir POS** | `/` | Dashboard Overview, Mesin Kasir, Terima Notifikasi Pesanan Kiosk (Cash & QRIS), Kelola Menu & Kategori, Laporan Penjualan, dan Pengaturan. |
| **User / Self-Ordering Kiosk (SOK)** | `/?mode=kiosk` | Layar sentuh mandiri ala McD untuk pelanggan pilih menu sendiri, bayar **QRIS Dinamis** (nominal otomatis), atau **Bayar Tunai di Kasir** (kirim notifikasi real-time + nomor antrean). |
| **Katalog Publik Link Bio IG** | `/?view=katalog` | Etalase menu, foto produk kopi, jam buka, dan tombol pesan WhatsApp khusus untuk dipasang di bio Instagram **@tjapmacancoffee** tanpa akses kasir/omzet. |

---

## Fitur Utama

- **Identitas Brand & Animasi Interaktif**
  - **Three.js 3D Logo Tjap Macan** di banner atas keseluruhan (interaktif mengikuti kursor/sentuhan & klik putar 360°).
  - Pola motif **Leopard / Macan Tutul** organik + palet oranye-karamel (`#D97724`) & merah stempel (`#C81D1D`) sesuai logo asli.
  - Efek **3D Card Hover / Tilt**, **Skeleton Shimmer Loading**, angka *tabular sans-serif* animasi (*count-up*), dan transisi halus dengan **Framer Motion**.
- **Sinkronisasi Real-Time 2 Tab (Kiosk ↔ Admin Kasir)**
  - Memakai `BroadcastChannel` + `IndexedDB`: pesanan Cash/QRIS dari tab Kiosk langsung memunculkan **banner notifikasi + bunyi dering** di tab Admin Kasir.
  - Saat kasir mengonfirmasi pembayaran Cash (dengan kalkulasi kembalian instan) atau QRIS, layar antrean pelanggan di tab Kiosk langsung berubah menjadi **Pembayaran Lunas!** secara real-time.
- **QRIS Dinamis EMVCo (Gratis & Legal)**
  - Konverter standar **EMVCo QRIS Bank Indonesia** (Tag 54 + CRC16-CCITT): cukup tempel string QRIS statis resmi milik kafe (GoPay Merchant / BCA / BRI / Dana Bisnis) di halaman **Pengaturan**, maka Kiosk & Kasir otomatis menampilkan QR scannable dengan nominal total terkunci otomatis.
- **Mesin Kasir (POS) & Struk Thermal Fleksibel**
  - Filter **🔥 Best Seller**, **✨ Menu Baru**, serta kategori kustom.
  - Input **Nama Kasir Bertugas** per shift langsung di layar kasir & otomatis tercetak di struk.
  - **Kalkulator Kembalian Tunai Real-Time** + tombol nominal cepat (*Uang Pas, Rp 20rb, Rp 50rb, Rp 100rb, Rp 150rb, Rp 200rb*).
  - **Open Bill / Simpan Pesanan** untuk meja yang bayar belakangan.
  - **Struk Thermal 58mm / 80mm** yang memanjang dinamis mengikuti sebanyak apa pun jumlah item pesanan.
- **Kelola Menu Mandiri & Laporan**
  - Tambah, edit, hapus menu & kategori, unggah foto produk (otomatis terkompresi), atur varian (*Hot / Ice / Oat Milk*), tandai **Best Seller / Menu Baru**, dan toggle cepat **Tersedia / Habis**.
  - Export laporan transaksi ke **CSV/Excel** serta **Backup / Restore JSON**.
  - Opsi **Kunci PIN Admin Kasir** agar kasir & laporan tetap aman sementara Kiosk & Katalog IG tetap terbuka untuk pelanggan.

---

## Teknologi yang Digunakan

- **React 19** + **TypeScript** + **Vite 8**
- **Tailwind CSS v4**
- **Three.js** (3D Interactive Brand Medallion)
- **Framer Motion** (Micro-interactions, spring layout transitions & KPI animations)
- **QRCode** + **EMVCo CRC16-CCITT** (Dynamic QRIS generator)
- **IndexedDB** + **BroadcastChannel API** (Offline-first persistence & real-time tab sync)
- **Lucide React** (Icons)

---

## Cara Menjalankan di Komputer Lokal

```bash
npm install
npm run dev
```

Lalu buka di browser:
- **Admin / Kasir:** `http://localhost:5173/`
- **Self-Ordering Kiosk (Tab 2):** `http://localhost:5173/?mode=kiosk`
- **Katalog Bio IG:** `http://localhost:5173/?view=katalog`

---

## Deploy Gratis ke GitHub Pages & Pasang di iPad

Proyek ini sudah dilengkapi workflow otomatis [.github/workflows/deploy.yml](.github/workflows/deploy.yml):

1. Push repository ini ke branch `main` di GitHub.
2. Di GitHub repository, buka **Settings → Pages → Build and deployment → Source**, lalu pilih **GitHub Actions**.
3. Setelah workflow selesai, situs aktif di `https://USERNAME.github.io/NAMA-REPO/`:
   - **Kasir iPad:** buka `https://USERNAME.github.io/NAMA-REPO/` di Safari → tekan **Share → Add to Home Screen**.
   - **Kiosk Pelanggan:** buka `https://USERNAME.github.io/NAMA-REPO/?mode=kiosk`.
   - **Link Bio Instagram `@tjapmacancoffee`:** pasang `https://USERNAME.github.io/NAMA-REPO/?view=katalog`.

---

## Struktur Proyek

```text
├── .github/workflows/deploy.yml   # Auto-deploy ke GitHub Pages
├── public/                        # PWA manifest, favicon & logo statis
└── src/
    ├── assets/                    # Logo Tjap Macan & foto studio produk kopi
    ├── components/                # 3D Three.js, InteractiveCard, Skeletons, ReceiptModal
    ├── data/                      # Starter menu, kategori & data transaksi demo
    ├── lib/                       # IndexedDB storage, EMVCo QRIS engine & 2-tab sync
    ├── pages/                     # WelcomeHero, Dashboard, PosCashier, SelfOrderKiosk,
    │                              # KioskQueuePage, MenuManager, Reports, PublicMenuDisplay, Settings
    └── types/                     # Definisi tipe TypeScript POS & Kiosk
```
