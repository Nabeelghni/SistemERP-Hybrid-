# HYBRID ERP

Aplikasi akuntansi dan CRM satu entitas (buku besar double-entry, hutang, piutang, kas & bank, pengadaan, dan penjualan). Diekspor dari Google AI Studio dan disesuaikan agar berjalan langsung di Cursor.

Antarmuka, data, dan asisten ERP berjalan di browser. Kunci Gemini tidak diperlukan.

## Menjalankan di Cursor

Perlu Node.js 22 atau lebih baru.

1. Di terminal folder proyek ini:

   ```bash
   npm install
   npm run dev
   ```

2. Buka [http://127.0.0.1:3000](http://127.0.0.1:3000).

3. Masuk dengan `admin` / `admin`.

Perintah lain:

- `npm run build` — build produksi ke folder `dist`
- `npm run preview` — pratinjau hasil build
- `npm test` — uji mesin akuntansi
- `npm run lint` — pemeriksaan TypeScript

Folder `idurar/` dan `laravel/` adalah referensi, bukan aplikasi yang dijalankan oleh `npm run dev`.
