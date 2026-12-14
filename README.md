# BinusSpace

Website untuk mencari dan melakukan booking ruangan kampus menggunakan React, TypeScript, dan Vite.

## Cara Install dan Menjalankan Project

1. Pastikan Node.js sudah terinstal.
2. Masuk ke folder project:
   ```bash
   cd binus-space
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Jalankan development server:
   ```bash
   npm run dev
   ```
5. Untuk build production:
   ```bash
   npm run build
   ```

## Library yang Digunakan

- **react & react-dom**: Library utama untuk membangun antarmuka pengguna berbasis function component.
- **react-router**: Mengatur routing antar halaman (`/rooms`, `/rooms/:id`, `/my-bookings`, dan halaman 404) serta sinkronisasi filter/search dengan URL query parameters.
- **lucide-react**: Menyediakan ikon UI yang ringan dan konsisten (sidebar, search, kalender, modal, dan toast).

## Keputusan Teknis

- **Pengambilan Data (`/data/db.json`)**: Data ruangan dan jadwal kelas diambil secara asynchronous menggunakan `fetch('/data/db.json')` di dalam `AppContext` (tanpa mengimpor file JSON secara langsung), sehingga file `public/data/db.json` dapat diganti saat penilaian tanpa mengubah kode.
- **Penyimpanan Lokal (`localStorage`)**: Data booking milik user (`binusspace_bookings`) dan status minimize/expand sidebar (`binusspace_sidebar_collapsed`) disimpan di `localStorage` agar tetap persisten setelah halaman di-refresh.
- **Validasi Booking**: Seluruh 8 aturan validasi (hari Minggu tutup, kelipatan 30 menit, durasi 30 menit–3 jam, rentang 14 hari ke depan, kapasitas ruangan, bentrok jadwal kelas, bentrok booking di ruangan yang sama atau berbeda, serta panjang purpose 3–100 karakter) dipusatkan di `src/utils/bookingValidation.ts` agar konsisten antara form booking, edit time, dan drag-and-drop.
- **Drag and Drop + Aksesibilitas**: Timeline mendukung drag-and-drop HTML5 untuk memindahkan booking ke slot 30 menit lain dengan preview posisi, sekaligus menyediakan tombol **Edit time** sebagai alternatif tanpa mouse.

## Kekurangan / Batasan yang Diketahui

- Tampilan dioptimalkan khusus untuk layar desktop dan laptop (sesuai ketentuan soal, tampilan mobile/tablet tidak diimplementasikan).
- Data booking tersimpan secara lokal di browser (`localStorage`), sehingga tidak tersinkronisasi antar perangkat atau browser yang berbeda.
