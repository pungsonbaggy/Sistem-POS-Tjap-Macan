# Kafe Tjap Macan — Sistem POS & Dashboard Kasir

Aplikasi Point of Sale (POS) gratis, responsif (siap iPad, tablet, maupun desktop), dengan identitas visual **Kafe Tjap Macan**, animasi interaktif **Framer Motion**, dan medali 3D **Three.js**.

## Fitur Utama

- **Beranda & Medali 3D Interaktif (Three.js)**: Tampilan pembuka modern dengan model 3D Medali Tjap Macan yang merespons kursor/sentuhan dan klik untuk berputar.
- **Dashboard Overview**:
  - 4 Kartu KPI animasi (*Total Omzet, Total Transaksi, Rata-rata Order, Item Terjual*) dengan efek *card hover/tilt* dan progress bar animasi.
  - Grafik **Sales Overview (7 Hari Terakhir)** interaktif dengan tooltip harian.
  - Daftar **Aktivitas Terbaru**, **Menu Terlaris**, dan kartu **Kesehatan Sistem Kasir**.
- **Mesin Kasir (POS)**:
  - Filter kategori animasi, pencarian cepat, dan kartu menu ramah sentuh iPad.
  - Pilihan varian (mis. *Hot / Ice / Oat Milk*) & catatan khusus per item.
  - Fitur **Simpan Bill (Open Bill)** untuk meja yang bayar belakangan.
  - Metode bayar **Tunai** (hitung kembalian otomatis + tombol nominal cepat), **QRIS** (bisa tampilkan gambar QRIS statis toko), **Transfer Bank**, dan **Kartu/EDC**.
  - **Cetak Struk Thermal (58mm / 80mm)** lengkap dengan logo Tjap Macan.
- **Kelola Menu Sendiri**: Tambah, edit, hapus menu & kategori, unggah foto produk (terkompresi otomatis), atur varian harga, dan toggle cepat **Tersedia / Habis**.
- **Laporan & Backup Data**: Export transaksi ke **CSV/Excel**, cetak ulang struk, serta **Backup / Restore JSON** untuk database lokal **IndexedDB**.

## Cara Menjalankan di Komputer

```bash
npm install
npm run dev
```

## Cara Pakai Gratis di iPad via GitHub Pages

1. Buat repository baru di GitHub (misalnya `tjap-macan-pos`).
2. Hubungkan dan push folder ini ke GitHub:
   ```bash
   git remote add origin https://github.com/USERNAME/tjap-macan-pos.git
   git push -u origin main
   ```
3. Di GitHub repository, buka **Settings → Pages → Build and deployment → Source**, lalu pilih **GitHub Actions**.
4. Workflow otomatis akan mempublikasikan aplikasi ke `https://USERNAME.github.io/tjap-macan-pos/`.
5. Buka link tersebut di **Safari iPad**, ketuk tombol **Share → Add to Home Screen** agar tampil layar penuh seperti aplikasi kasir.
