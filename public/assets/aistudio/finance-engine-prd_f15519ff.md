# Finance Engine — ERP Keuangan & Akuntansi
**Dokumen:** PRD + Arsitektur Database + Task Breakdown
**Versi:** 1.0 (MVP) | **Tanggal:** 30 Oktober 2026
**Stack:** Vue.js · Laravel (PHP) · MySQL 8 (single DB, monolith modular) · VPS Linux

---

# BAGIAN 1 — PRODUCT REQUIREMENT DOCUMENT (PRD)

## 1. Ringkasan Produk

**Finance Engine** adalah sistem ERP keuangan & akuntansi untuk bisnis hibrida: **(A) penjualan material** dan **(B) jasa sanitasi/kebersihan/pest control**. Inti produk adalah mesin akuntansi *double-entry* yang membuat jurnal otomatis dari setiap transaksi operasional, dengan dimensi **Business Unit (BU)** pada setiap baris jurnal sehingga **Laba/Rugi lini Material dan lini Jasa dapat dipisahkan secara presisi**.

### 1.1 Masalah yang Diselesaikan
| Masalah | Dampak |
|---|---|
| Laba bisnis material dan jasa tercampur di satu laporan | Manajemen tidak tahu lini mana yang benar-benar menguntungkan |
| HPP jasa (pestisida, alat, upah, operasional) tidak dihitung | Harga jasa ditetapkan tanpa dasar margin |
| Harga beli material berubah-ubah | HPP tidak akurat, laba semu |
| Kasir harus paham akuntansi untuk input | Kesalahan input, jurnal tidak konsisten |
| Piutang dan hutang tidak termonitor | Arus kas terganggu |

### 1.2 Tujuan MVP (Goals)
1. Laporan Laba/Rugi terpisah per BU (Material vs Jasa) dengan selisih < Rp 1 terhadap total konsolidasi.
2. HPP material otomatis via **Moving Average**; HPP jasa otomatis via **BOM + upah + overhead**.
3. Kasir cukup input transaksi (≤ 5 langkah); seluruh jurnal dibuat otomatis.
4. Dashboard eksekutif real-time: revenue, laba bersih, margin per BU, tren bulanan, Aging AR/AP.

### 1.3 Non-Goals (di luar MVP)
Payroll penuh, perpajakan lengkap (e-Faktur/SPT), multi-cabang/multi-company, multi-currency, manufaktur, aset tetap + penyusutan otomatis (fase lanjutan), integrasi bank/payment gateway, aplikasi mobile native.

## 2. Persona & Hak Akses (RBAC)

| Role | Deskripsi | Akses |
|---|---|---|
| **Kasir / Operasional** | Input harian, UX sangat sederhana | Buat faktur jual (material & jasa), terima pembayaran, input pembelian sederhana, lihat stok. **Tidak** bisa melihat jurnal, CoA, margin/HPP, atau mengubah transaksi terposting |
| **Finance / Akuntansi** | Penanggung jawab pembukuan | Kelola CoA, Item, BOM, tarif upah & overhead, posting/void/reversal, jurnal manual, tutup periode, semua laporan keuangan |
| **Manajemen / Eksekutif** | Pengambil keputusan | **Read-only** Analytics Dashboard & laporan ringkas |
| **Super Admin** *(teknis)* | Pengelola sistem | Kelola user, role, audit log, konfigurasi |

Implementasi: RBAC berbasis *permission* (`module.resource.action`, contoh `sales.invoice.create`) yang dipetakan ke role. Disarankan paket `spatie/laravel-permission`.

## 3. Ruang Lingkup Fungsional per Modul

### 3.1 Master Data
**M-01 Chart of Accounts (CoA)**
- Struktur hierarki (parent–child), tipe: Aset, Liabilitas, Ekuitas, Pendapatan, HPP, Beban.
- Atribut: kode, nama, tipe, saldo normal (D/K), `is_postable` (akun header tidak bisa diposting), status aktif.
- Seeder CoA standar (lihat Lampiran A) dengan akun terpisah per BU untuk Pendapatan dan HPP.
- Akun tidak boleh dihapus jika sudah punya mutasi (hanya dinonaktifkan).

**M-02 Master Item** (tiga jenis: `MATERIAL`, `SERVICE`, `ASSET`)
- Material: SKU, satuan (UoM), kategori, harga jual, flag `is_stockable`, akun persediaan.
- Jasa: kode layanan, harga jual standar, **BOM aktif**, tarif upah standar, tarif alokasi overhead.
- Aset: pencatatan peralatan/alat kerja (nilai perolehan, tanggal, akun aset) — penyusutan di luar MVP.
- Setiap item membawa **default akun** (pendapatan, HPP, persediaan) yang menentukan jurnal otomatis.

**M-03 Bill of Materials (BOM)** — resep bahan per layanan
- Satu layanan → satu BOM aktif (versioning: `version`, `effective_date`).
- Baris BOM: item material, qty standar per 1 unit layanan (atau per m²/per kunjungan), faktor waste (%).
- Hanya Finance yang bisa membuat/mengubah BOM; perubahan membuat versi baru, tidak menimpa histori.

**M-04 Master Lainnya**: Partner (pelanggan/vendor), Gudang, UoM, Kategori Item, Business Unit, Akun Kas/Bank, Tarif Upah & Overhead, Pajak (PPN opsional).

### 3.2 Procurement & Account Payable (AP)
- **Faktur Pembelian** (Purchase Invoice): vendor, item, qty, harga, diskon, PPN (opsional), jatuh tempo; tunai atau kredit.
- Saat posting: stok masuk + **hitung ulang harga rata-rata** (Moving Average) + jurnal otomatis.
- **Hutang Vendor**: saldo per vendor, pembayaran parsial/penuh, alokasi pembayaran ke faktur.
- **Retur Pembelian**: stok keluar pada harga rata-rata berjalan, mengurangi hutang.
- Laporan: Kartu Hutang, Aging AP (Current, 1–30, 31–60, 61–90, >90 hari).

### 3.3 Sales & Account Receivable (AR)
- **Faktur Penjualan Material**: stok keluar pada harga rata-rata saat transaksi → HPP Material.
- **Faktur Penjualan Jasa (Service Order/Contract)**: item jasa + (opsional) tanggal pelaksanaan, tukang yang ditugaskan, jam kerja. Saat status **Selesai (Completed)**, sistem:
  1. Memotong stok bahan sesuai BOM (× qty × (1+waste)) pada harga rata-rata.
  2. Mengalokasikan upah tukang.
  3. Mengalokasikan biaya operasional/overhead.
  4. Membentuk **HPP Jasa** dan jurnalnya.
- **Piutang Pelanggan**: pembayaran parsial/penuh, uang muka (DP) opsional, alokasi ke faktur.
- **Retur/Kredit Nota Penjualan** (material): stok kembali pada HPP asal.
- Laporan: Kartu Piutang, Aging AR.

### 3.4 Cash & Bank
- Master akun kas/bank; Kas Masuk, Kas Keluar, Transfer Antar Kas/Bank.
- Penerimaan pembayaran AR dan pembayaran AP otomatis tercatat sebagai transaksi kas.
- Biaya operasional langsung (listrik, BBM, dll.) lewat Kas Keluar dengan pilihan akun beban dan BU.
- Rekonsiliasi bank sederhana (flag *cleared*) — opsional MVP.

### 3.5 General Ledger & Auto-Journaling
- **Posting Engine**: setiap transaksi sumber memicu pembuatan jurnal berdasarkan **Account Mapping / Posting Rule** (bukan hardcode).
- Jurnal bersifat **immutable** setelah posting; koreksi lewat **jurnal pembalik (reversal)** — void faktur = reversal otomatis.
- Validasi: total debit = total kredit, periode terbuka, akun postable, setiap baris pendapatan/HPP/beban wajib punya `business_unit_id`.
- Jurnal manual (hanya Finance), penutupan periode (lock), Buku Besar, Neraca Saldo, Laba/Rugi (konsolidasi dan per BU), Neraca, Arus Kas (metode langsung sederhana).
- Idempotensi: kombinasi `source_type + source_id + event` unik, sehingga transaksi tidak dijurnal ganda.

### 3.6 Executive Analytics Dashboard
| Widget | Definisi |
|---|---|
| KPI Cards | Total Revenue, Total HPP, Laba Kotor, Laba Bersih, Kas & Bank (periode terpilih + pembanding bulan lalu) |
| Margin Material vs Jasa | Gross margin % & laba kotor per BU (bar chart berdampingan) |
| Tren Bulanan | 12 bulan: Revenue, Laba Kotor, Laba Bersih (line chart), filter per BU |
| Aging AR / AP | Tabel per bucket umur + top 10 debitur/kreditur |
| Top Item / Top Layanan | Kontribusi revenue & margin |
Filter global: rentang tanggal, BU. Data dibaca dari view/ringkasan terhitung, bukan agregasi mentah setiap request.

## 4. Aturan Bisnis & Logika Akuntansi Inti

### 4.1 Moving Average (HPP Material)
Pada setiap penerimaan barang:

```
avg_cost_baru = (qty_lama × avg_cost_lama + qty_masuk × harga_masuk_bersih) / (qty_lama + qty_masuk)
```
- `harga_masuk_bersih` = harga beli − diskon (+ biaya angkut yang dikapitalisasi, jika ada).
- Pengeluaran stok (jual/pakai BOM/retur beli) memakai `avg_cost` saat itu; **avg_cost tidak berubah** saat stok keluar.
- Presisi: `DECIMAL(18,4)` untuk biaya satuan, `DECIMAL(18,2)` untuk nilai total. Pembulatan dilakukan di nilai total jurnal, selisih pembulatan masuk akun penyesuaian.
- **Konkurensi**: baris `inv_stock_balances` dikunci dengan `SELECT … FOR UPDATE` di dalam DB transaction.
- Kebijakan stok negatif: **ditolak secara default** (konfigurable). Jika diizinkan, HPP memakai avg_cost terakhir dan ditandai untuk koreksi.
- Setiap perubahan stok dicatat di `inv_stock_movements` (kartu stok) lengkap dengan `qty`, `unit_cost`, `qty_after`, `avg_cost_after`.

### 4.2 HPP Jasa
```
HPP_Jasa = HPP_Bahan (BOM × avg_cost) + Biaya_Upah + Alokasi_Overhead
```
- **HPP Bahan**: Σ (qty_BOM × (1 + waste%) × qty_layanan × avg_cost saat completion). Pengguna dapat mencatat *actual consumption* yang berbeda dari BOM; selisih dicatat sebagai varians.
- **Upah**: tarif per layanan (flat) atau per jam × jam kerja aktual, per tukang yang ditugaskan.
- **Overhead**: tarif alokasi per layanan (flat) atau persentase dari revenue/upah (parameter di master).
- Nilai upah & overhead memakai akun kredit "Hutang Upah" / "Alokasi Overhead" sehingga tidak menggandakan biaya aktual yang masuk lewat Kas Keluar (lihat 4.4).

### 4.3 Template Jurnal Otomatis (Posting Rules)

| # | Event | Debit | Kredit | BU |
|---|---|---|---|---|
| 1 | Pembelian kredit | Persediaan (Material/Bahan) | Hutang Usaha | — |
| 2 | Pembelian tunai | Persediaan | Kas/Bank | — |
| 3 | Pembayaran hutang | Hutang Usaha | Kas/Bank | — |
| 4 | Penjualan material kredit | Piutang Usaha | Pendapatan Penjualan Material | MATERIAL |
| 4b | HPP material (otomatis, bersamaan 4) | HPP Material | Persediaan | MATERIAL |
| 5 | Penjualan material tunai | Kas/Bank | Pendapatan Penjualan Material | MATERIAL |
| 6 | Jasa selesai (pengakuan revenue) | Piutang Usaha / Kas | Pendapatan Jasa | SERVICE |
| 6a | HPP Bahan Jasa (BOM) | HPP Jasa – Bahan | Persediaan Bahan | SERVICE |
| 6b | HPP Upah Jasa | HPP Jasa – Upah | Hutang Upah | SERVICE |
| 6c | HPP Overhead Jasa | HPP Jasa – Overhead | Alokasi Overhead (kontra beban) | SERVICE |
| 7 | Penerimaan piutang | Kas/Bank | Piutang Usaha | — |
| 8 | Bayar upah | Hutang Upah | Kas/Bank | — |
| 9 | Kas keluar biaya | Beban (pilih akun) | Kas/Bank | pilih BU / "Umum" |
| 10 | Void/Retur | Jurnal pembalik dari event asal | | sama |
| 11 | PPN (jika aktif) | tambahan baris PPN Keluaran/Masukan | | — |

Aturan alokasi **beban umum** (sewa, listrik kantor): dicatat BU = "UMUM", lalu dialokasikan ke Material/Jasa lewat laporan berdasarkan rasio revenue (parameter) agar Laba Bersih per BU presisi. Alokasi ini dilakukan di layer laporan (tidak mengubah jurnal asli).

### 4.4 Pencegahan Double-Count Biaya Operasional Jasa
Overhead jasa yang dialokasikan (6c) berlawanan dengan biaya operasional aktual yang dibayar lewat Kas Keluar (#9). Strategi MVP: akun alokasi overhead (kredit) memiliki saldo kontra pada tipe HPP; pada akhir periode Finance meninjau selisih alokasi vs aktual (*over/under absorbed*) dan mengoreksinya dengan jurnal penyesuaian manual. Alternatif sederhana: nonaktifkan alokasi dan pilih BU = SERVICE langsung pada Kas Keluar — pilih salah satu per kebijakan perusahaan (parameter `overhead_mode`: `ALLOCATED` atau `DIRECT`).

### 4.5 Status & Siklus Dokumen
`DRAFT → POSTED → (VOID)`. Jasa: `DRAFT → SCHEDULED → COMPLETED → INVOICED/PAID`. Hanya `POSTED/COMPLETED` yang menghasilkan jurnal dan mutasi stok. Dokumen POSTED tidak bisa diedit, hanya di-void (reversal) lalu dibuat ulang.

## 5. Kebutuhan Non-Fungsional

| Aspek | Kebutuhan |
|---|---|
| **Integritas** | Seluruh posting dalam satu DB transaction (stok + jurnal + dokumen); rollback penuh jika gagal |
| **Keamanan** | Laravel Sanctum (token/session), bcrypt/argon2, RBAC server-side di setiap endpoint, rate limiting, CORS ketat, HTTPS |
| **Audit** | `sys_audit_logs` (siapa, kapan, apa, nilai lama/baru) pada master & dokumen; `created_by/updated_by` di semua tabel |
| **Performa** | Halaman transaksi < 1 detik (p95); dashboard < 3 detik pada 100 ribu baris jurnal; indeks pada kolom filter utama |
| **Reliabilitas** | Backup MySQL harian + binlog, retensi 30 hari, uji restore bulanan |
| **Skalabilitas** | Modular monolith (struktur modul Laravel); queue (database/Redis) untuk laporan berat & cache dashboard |
| **Usability (Kasir)** | Mobile-friendly, tombol besar, maksimum 5 langkah, mencegah input ganda (idempotency key) |
| **Lokalisasi** | Bahasa Indonesia, mata uang IDR, zona waktu Asia/Jakarta |
| **Deployment** | VPS Linux: Nginx + PHP-FPM 8.3 + MySQL 8 + Supervisor (queue worker) + Certbot; deploy via Git + script/CI |

## 6. Metrik Keberhasilan

| KPI | Target |
|---|---|
| Akurasi jurnal (debit = kredit, tanpa jurnal yatim) | 100% |
| Selisih Laba/Rugi total BU vs konsolidasi | Rp 0 |
| Waktu input faktur oleh kasir | < 60 detik |
| Waktu penutupan buku bulanan | < 1 hari kerja |
| Kesesuaian nilai persediaan kartu stok vs saldo GL | 100% |

## 7. Risiko & Mitigasi

| Risiko | Mitigasi |
|---|---|
| Race condition stok & avg cost | Row-level locking + transaction; uji konkurensi |
| BOM tidak diisi → HPP jasa nol | Validasi: layanan tanpa BOM tidak bisa di-complete (atau peringatan keras) |
| Salah mapping akun | Halaman Posting Rules dengan validasi + uji otomatis template jurnal |
| Beban umum tidak teralokasi | Parameter alokasi + laporan pembanding |
| Data awal (saldo awal) tidak akurat | Modul Saldo Awal (opening balance) dengan validasi neraca seimbang |
| Scope creep | MVP dibatasi pada Non-Goals di atas; backlog terpisah |

## 8. Asumsi
Satu entitas legal, satu mata uang (IDR), satu gudang utama (struktur mendukung multi-gudang), PPN opsional, metode pengakuan pendapatan jasa saat pekerjaan selesai, dan tahun fiskal = tahun kalender.

---

# BAGIAN 2 — ARSITEKTUR DATABASE (MySQL 8)

**Konvensi:** engine InnoDB, charset `utf8mb4`, PK `BIGINT UNSIGNED AUTO_INCREMENT`, uang `DECIMAL(18,2)`, kuantitas `DECIMAL(18,4)`, biaya satuan `DECIMAL(18,4)`, semua tabel punya `created_at, updated_at, created_by`, dan tabel transaksi punya `deleted_at` hanya jika diperlukan (dokumen POSTED tidak di-soft-delete, tetapi di-void).
**Prefix modul:** `sys_` (sistem), `mst_` (master), `inv_` (inventori), `pur_` (pembelian/AP), `sal_` (penjualan/AR), `cash_` (kas & bank), `fin_` (GL).

## 2.1 ERD (Mermaid)

```mermaid
erDiagram
    sys_users ||--o{ sys_role_user : has
    sys_roles ||--o{ sys_role_user : has
    sys_roles ||--o{ sys_role_permission : has
    sys_permissions ||--o{ sys_role_permission : has

    mst_business_units ||--o{ fin_journal_lines : "dimensi"
    mst_business_units ||--o{ mst_items : "default BU"
    mst_coa ||--o{ mst_coa : "parent"
    mst_coa ||--o{ fin_journal_lines : "akun"
    mst_coa ||--o{ mst_items : "akun default"
    mst_coa ||--o{ fin_posting_rules : "mapping"

    mst_item_categories ||--o{ mst_items : kategori
    mst_uoms ||--o{ mst_items : satuan
    mst_items ||--o{ mst_boms : "layanan"
    mst_boms ||--o{ mst_bom_lines : "resep"
    mst_items ||--o{ mst_bom_lines : "bahan"
    mst_items ||--o{ mst_service_rates : "tarif"

    mst_partners ||--o{ pur_invoices : vendor
    mst_partners ||--o{ sal_invoices : customer
    mst_warehouses ||--o{ inv_stock_balances : gudang
    mst_items ||--o{ inv_stock_balances : saldo
    mst_items ||--o{ inv_stock_movements : mutasi
    inv_stock_balances ||--o{ inv_stock_movements : "kartu stok"

    pur_invoices ||--o{ pur_invoice_lines : berisi
    mst_items ||--o{ pur_invoice_lines : item
    pur_invoices ||--o{ pur_payment_allocations : dibayar
    pur_payments ||--o{ pur_payment_allocations : alokasi

    sal_invoices ||--o{ sal_invoice_lines : berisi
    mst_items ||--o{ sal_invoice_lines : item
    sal_invoices ||--o| sal_service_orders : "jasa"
    sal_service_orders ||--o{ sal_service_material_usage : "pakai bahan"
    sal_service_orders ||--o{ sal_service_labor : "upah"
    sal_invoices ||--o{ sal_receipt_allocations : ditagih
    sal_receipts ||--o{ sal_receipt_allocations : alokasi

    cash_accounts ||--o{ cash_transactions : mutasi
    cash_transactions }o--|| fin_journals : menjurnal

    fin_fiscal_periods ||--o{ fin_journals : periode
    fin_journals ||--|{ fin_journal_lines : "debit/kredit"
    pur_invoices ||--o| fin_journals : source
    sal_invoices ||--o| fin_journals : source
```

## 2.2 Skema Tabel

### A. Modul Sistem & RBAC
**`sys_users`** — `id`, `name`, `email` (UNIQUE), `password`, `is_active`, `last_login_at`
**`sys_roles`** — `id`, `name` (UNIQUE: `cashier`, `finance`, `executive`, `admin`), `description`
**`sys_permissions`** — `id`, `name` (UNIQUE, mis. `sales.invoice.create`), `module`
**`sys_role_user`** — `user_id`, `role_id` (PK gabungan)
**`sys_role_permission`** — `role_id`, `permission_id` (PK gabungan)
**`sys_audit_logs`** — `id`, `user_id`, `event` (created/updated/posted/voided), `auditable_type`, `auditable_id`, `old_values` JSON, `new_values` JSON, `ip_address`, `created_at` · INDEX `(auditable_type, auditable_id)`

### B. Master Data
**`mst_business_units`** — `id`, `code` (UNIQUE: `MATERIAL`, `SERVICE`, `COMMON`), `name`, `is_active`
**`mst_coa`** — `id`, `code` (UNIQUE), `name`, `type` ENUM(`ASSET`,`LIABILITY`,`EQUITY`,`REVENUE`,`COGS`,`EXPENSE`), `normal_balance` ENUM(`D`,`C`), `parent_id` (FK→mst_coa), `is_postable`, `requires_bu` (wajib dimensi BU, TRUE untuk REVENUE/COGS/EXPENSE), `is_active`
**`mst_uoms`** — `id`, `code`, `name`
**`mst_item_categories`** — `id`, `name`, `type`, `parent_id`
**`mst_items`** — `id`, `sku` (UNIQUE), `name`, `type` ENUM(`MATERIAL`,`SERVICE`,`ASSET`), `category_id` (FK), `uom_id` (FK), `business_unit_id` (FK), `sell_price` DECIMAL(18,2), `is_stockable`, `inventory_account_id`, `revenue_account_id`, `cogs_account_id` (semua FK→mst_coa), `is_active`
**`mst_boms`** — `id`, `service_item_id` (FK→mst_items), `version`, `effective_date`, `is_active`, `notes` · UNIQUE `(service_item_id, version)`
**`mst_bom_lines`** — `id`, `bom_id` (FK), `material_item_id` (FK), `qty` DECIMAL(18,4), `waste_pct` DECIMAL(5,2), `uom_id`
**`mst_service_rates`** — `id`, `service_item_id`, `labor_mode` ENUM(`FLAT`,`HOURLY`), `labor_rate` DECIMAL(18,2), `overhead_mode` ENUM(`FLAT`,`PCT_REVENUE`,`PCT_LABOR`,`NONE`), `overhead_value` DECIMAL(18,4), `effective_date`
**`mst_partners`** — `id`, `code` (UNIQUE), `name`, `type` ENUM(`CUSTOMER`,`VENDOR`,`BOTH`), `phone`, `email`, `address`, `tax_id`, `payment_term_days`, `credit_limit`, `is_active`
**`mst_workers`** — `id`, `name`, `phone`, `default_rate`, `is_active` (tukang/teknisi)
**`mst_warehouses`** — `id`, `code`, `name`, `is_default`
**`mst_taxes`** — `id`, `code`, `rate`, `sales_account_id`, `purchase_account_id`

### C. Inventori (Moving Average)
**`inv_stock_balances`** — `id`, `item_id`, `warehouse_id`, `qty_on_hand` DECIMAL(18,4), `avg_cost` DECIMAL(18,4), `total_value` DECIMAL(18,2), `updated_at` · **UNIQUE `(item_id, warehouse_id)`** (baris yang di-lock saat transaksi)
**`inv_stock_movements`** (kartu stok, append-only) — `id`, `item_id`, `warehouse_id`, `movement_date`, `movement_type` ENUM(`PURCHASE_IN`,`PURCHASE_RETURN`,`SALE_OUT`,`SALE_RETURN`,`SERVICE_USAGE`,`ADJUSTMENT`,`OPENING`), `qty_in`, `qty_out`, `unit_cost` DECIMAL(18,4), `total_cost`, `qty_after`, `avg_cost_after`, `source_type`, `source_id`, `journal_id` · INDEX `(item_id, movement_date)`, `(source_type, source_id)`
**`inv_adjustments`** + **`inv_adjustment_lines`** — stok opname/penyesuaian (qty selisih, alasan, jurnal ke akun selisih persediaan)

### D. Procurement & AP
**`pur_invoices`** — `id`, `number` (UNIQUE), `vendor_id`, `invoice_date`, `due_date`, `warehouse_id`, `subtotal`, `discount_total`, `tax_total`, `grand_total`, `paid_amount`, `balance` , `payment_status` ENUM(`UNPAID`,`PARTIAL`,`PAID`), `status` ENUM(`DRAFT`,`POSTED`,`VOID`), `journal_id`, `notes`, `idempotency_key` (UNIQUE) · INDEX `(vendor_id, due_date)`
**`pur_invoice_lines`** — `id`, `invoice_id`, `item_id`, `qty`, `unit_price`, `discount`, `line_total`, `net_unit_cost` DECIMAL(18,4) (dasar Moving Average)
**`pur_payments`** — `id`, `number`, `vendor_id`, `payment_date`, `cash_account_id`, `amount`, `status`, `journal_id`
**`pur_payment_allocations`** — `id`, `payment_id`, `invoice_id`, `amount`
**`pur_returns`** + **`pur_return_lines`** — retur beli (mengacu ke faktur, stok keluar pada avg_cost)

### E. Sales & AR
**`sal_invoices`** — `id`, `number` (UNIQUE), `customer_id`, `invoice_date`, `due_date`, `business_unit_id` (`MATERIAL`/`SERVICE`), `sales_type` ENUM(`DIRECT_SALE`,`SERVICE`), `payment_method` ENUM(`CASH`,`CREDIT`), `subtotal`, `discount_total`, `tax_total`, `grand_total`, `paid_amount`, `balance`, `payment_status`, `status`, `journal_id`, `idempotency_key` (UNIQUE) · INDEX `(customer_id, due_date)`, `(invoice_date, business_unit_id)`
**`sal_invoice_lines`** — `id`, `invoice_id`, `item_id`, `qty`, `unit_price`, `discount`, `line_total`, `unit_cogs` DECIMAL(18,4), `total_cogs` DECIMAL(18,2) (snapshot HPP saat transaksi, untuk laporan margin cepat)
**`sal_service_orders`** — `id`, `invoice_id`, `service_item_id`, `bom_id`, `bom_version`, `scheduled_at`, `completed_at`, `status` ENUM(`DRAFT`,`SCHEDULED`,`COMPLETED`,`CANCELLED`), `material_cost`, `labor_cost`, `overhead_cost`, `total_cogs`, `location`, `notes`
**`sal_service_material_usage`** — `id`, `service_order_id`, `item_id`, `bom_qty`, `actual_qty`, `unit_cost`, `total_cost`, `stock_movement_id`
**`sal_service_labor`** — `id`, `service_order_id`, `worker_id`, `hours`, `rate`, `amount`
**`sal_receipts`** — `id`, `number`, `customer_id`, `receipt_date`, `cash_account_id`, `amount`, `status`, `journal_id`
**`sal_receipt_allocations`** — `id`, `receipt_id`, `invoice_id`, `amount`
**`sal_returns`** + **`sal_return_lines`** — retur jual material

### F. Cash & Bank
**`cash_accounts`** — `id`, `code`, `name`, `type` ENUM(`CASH`,`BANK`), `coa_id` (FK→mst_coa), `bank_name`, `account_number`, `is_active`
**`cash_transactions`** — `id`, `number`, `trx_date`, `type` ENUM(`IN`,`OUT`,`TRANSFER`), `cash_account_id`, `counter_account_id` (FK→mst_coa, untuk beban/pendapatan lain), `business_unit_id`, `partner_id` NULL, `amount`, `description`, `source_type`/`source_id` (jika berasal dari AR/AP), `status`, `journal_id`, `is_reconciled`

### G. General Ledger
**`fin_fiscal_periods`** — `id`, `year`, `month`, `start_date`, `end_date`, `status` ENUM(`OPEN`,`CLOSED`) · UNIQUE `(year, month)`
**`fin_journals`** — `id`, `journal_no` (UNIQUE), `journal_date`, `period_id`, `source_type` (`PURCHASE_INVOICE`, `SALES_INVOICE`, `SERVICE_ORDER`, `CASH_TRX`, `MANUAL`, …), `source_id`, `event` (`POST`, `VOID`, …), `description`, `total_debit`, `total_credit`, `status` ENUM(`POSTED`,`REVERSED`), `reversal_of_id` (FK self), `posted_by` · **UNIQUE `(source_type, source_id, event)`** (idempotensi) · INDEX `(journal_date)`
**`fin_journal_lines`** — `id`, `journal_id`, `line_no`, `account_id`, `business_unit_id` (NULL hanya jika akun `requires_bu = false`), `partner_id` NULL, `debit` DECIMAL(18,2), `credit` DECIMAL(18,2), `memo` · CHECK `(debit = 0 OR credit = 0)` · INDEX `(account_id, business_unit_id)`, `(journal_id)`
**`fin_posting_rules`** — `id`, `event_code` (mis. `SALES_MATERIAL_CREDIT`), `line_role` (mis. `RECEIVABLE`, `REVENUE`, `COGS`, `INVENTORY`), `side` (`D`/`C`), `account_id` NULL (jika NULL → ambil dari item/akun default), `is_active`
**`fin_opening_balances`** — `id`, `account_id`, `business_unit_id`, `debit`, `credit`, `as_of_date`
**`fin_monthly_summary`** (tabel ringkasan untuk dashboard, di-refresh via job) — `period_id`, `business_unit_id`, `revenue`, `cogs`, `gross_profit`, `expense`, `net_profit` · UNIQUE `(period_id, business_unit_id)`

### H. View Pelaporan (disarankan)
- `vw_trial_balance` — saldo per akun & periode.
- `vw_pnl_by_bu` — Σ journal_lines per `business_unit_id` & tipe akun (REVENUE/COGS/EXPENSE).
- `vw_ar_aging` / `vw_ap_aging` — bucket umur dari `balance` dan `due_date`.
- `vw_stock_valuation` — `qty_on_hand × avg_cost`, direkonsiliasi ke akun persediaan GL.

## 2.3 Aturan Integritas Kunci
1. **Debit = Kredit** divalidasi di aplikasi **dan** lewat trigger/constraint pada saat finalisasi.
2. Jurnal & kartu stok **append-only**; tidak ada `UPDATE/DELETE` pada baris POSTED.
3. Posting dokumen = satu transaksi DB: lock stok → hitung avg → tulis `inv_stock_movements` → tulis `fin_journals/lines` → update status dokumen.
4. FK memakai `ON DELETE RESTRICT` untuk data akuntansi.
5. Rekonsiliasi harian (job): `SUM(inv_stock_balances.total_value)` = saldo akun Persediaan di GL.

---

# BAGIAN 3 — TASK BREAKDOWN (4 FASE)

> Estimasi untuk 1–2 developer fullstack. Satu sprint = 2 minggu. Total ± 8 sprint (~16 minggu).

## FASE 1 — Fondasi: Master Data & Database (Sprint 1–2)
**Tujuan:** Database, autentikasi, RBAC, dan seluruh data master siap.

| ID | Task | Output |
|---|---|---|
| 1.1 | Setup repo (Laravel + Vue), struktur modular (`app/Modules/*`), lint, `.env`, CI dasar | Skeleton proyek |
| 1.2 | Provisioning VPS: Nginx, PHP-FPM, MySQL, Redis (opsional), Supervisor, SSL, backup harian | Server staging |
| 1.3 | Migration seluruh tabel `sys_`, `mst_`, `fin_` (inti) + konvensi tipe data | Skema terbaru |
| 1.4 | Autentikasi (Sanctum), login Vue, manajemen user | Login berfungsi |
| 1.5 | RBAC: role, permission, middleware/policy, guard di router Vue | 4 role aktif |
| 1.6 | Audit log (observer/trait) | Jejak perubahan |
| 1.7 | CRUD **CoA** hierarkis + seeder CoA standar + validasi (`is_postable`, `requires_bu`) | Modul CoA |
| 1.8 | CRUD **Item** (Material/Jasa/Aset), Kategori, UoM, default akun | Modul Item |
| 1.9 | CRUD **BOM** + versioning + tarif upah/overhead (`mst_service_rates`) | Modul BOM |
| 1.10 | CRUD Partner, Gudang, Worker, Akun Kas/Bank, Business Unit, Tax | Master lengkap |
| 1.11 | Periode fiskal + **Saldo Awal** (opening balance & opening stock) | Data awal bisa diimpor |
| 1.12 | Import CSV/Excel untuk Item, Partner, Saldo awal | Tool migrasi data |
| 1.13 | Seeder demo & unit test master | Dataset uji |

**Definition of Done:** Finance dapat membuat CoA, item, BOM; kasir hanya melihat menu yang diizinkan; schema ter-migrate di staging.

## FASE 2 — Core Engine: Inventori, GL & Auto-Journaling (Sprint 3–4)
**Tujuan:** Mesin akuntansi dan stok yang menjadi jantung sistem, diuji terpisah dari UI.

| ID | Task | Output |
|---|---|---|
| 2.1 | `JournalService`: buat jurnal, validasi D=K, periode terbuka, BU wajib, idempotensi | Service GL |
| 2.2 | `PostingRuleResolver`: baca `fin_posting_rules` + akun default item | Mapping dinamis |
| 2.3 | `InventoryService` + **Moving Average** (in/out, row locking, kartu stok) | Service stok |
| 2.4 | Reversal/void generik (jurnal pembalik + pembalikan stok) | Void aman |
| 2.5 | Opening stock & penyesuaian stok (stock opname) | Modul adjustment |
| 2.6 | Jurnal manual (Finance), tutup/buka periode | UI GL dasar |
| 2.7 | Laporan: Buku Besar, Neraca Saldo, Laba/Rugi (konsolidasi **dan per BU**) | Laporan inti |
| 2.8 | Kartu Stok & Valuasi Stok + job rekonsiliasi stok vs GL | Laporan stok |
| 2.9 | **Test suite kritis**: skenario avg cost (beli berulang harga beda), konkurensi, rounding, void | Test hijau |

**Definition of Done:** Memanggil service dari test dapat membuat jurnal seimbang dan stok/avg cost benar; Laba/Rugi per BU terhitung.

## FASE 3 — Transaksi: Procurement, Sales (Material & Jasa), Cash (Sprint 5–6)
**Tujuan:** Seluruh alur transaksi end-to-end dengan UI sesuai persona.

| ID | Task | Output |
|---|---|---|
| 3.1 | Faktur Pembelian (draft→post), tunai/kredit, integrasi `InventoryService` + jurnal | Modul Procurement |
| 3.2 | Pembayaran hutang + alokasi + retur beli | Modul AP |
| 3.3 | **UI Kasir** penjualan material (≤5 langkah, pencarian cepat, mobile-first) | POS sederhana |
| 3.4 | Faktur Penjualan Material: stok keluar @avg, HPP Material, jurnal, idempotency key | Penjualan material |
| 3.5 | Modul **Service Order**: jadwal, tukang, jam kerja, status; faktur jasa | Alur jasa |
| 3.6 | **Engine HPP Jasa** saat `COMPLETED`: potong stok BOM (+waste), upah, overhead, 3 jurnal HPP | Auto-HPP jasa |
| 3.7 | Validasi: stok BOM kurang, BOM tidak ada, aktual vs BOM (varians) | Guard rails |
| 3.8 | Penerimaan piutang + alokasi + retur jual + DP (opsional) | Modul AR |
| 3.9 | Cash & Bank: kas masuk/keluar/transfer, link otomatis dari AR/AP, (opsional) rekonsiliasi | Modul Kas |
| 3.10 | Cetak faktur/kuitansi (PDF) | Dokumen cetak |
| 3.11 | Uji end-to-end per skenario (lihat Lampiran B) | UAT-ready |

**Definition of Done:** Seluruh event pada tabel 4.3 menghasilkan jurnal benar; Kasir tidak melihat angka HPP/jurnal.

## FASE 4 — Analytics, Hardening & Go-Live (Sprint 7–8)
**Tujuan:** Dashboard eksekutif, performa, keamanan, dan peluncuran.

| ID | Task | Output |
|---|---|---|
| 4.1 | Job pembaruan `fin_monthly_summary` + view aging | Data dashboard |
| 4.2 | API analytics (KPI, margin BU, tren 12 bulan, aging AR/AP, top item) + cache | Endpoint cepat |
| 4.3 | UI Dashboard (Vue + Chart.js/ECharts): KPI cards, bar margin, line tren, tabel aging, filter tanggal/BU | Dashboard eksekutif |
| 4.4 | Laporan: Neraca, Arus Kas, Aging AR/AP, Laba/Rugi per BU + alokasi beban umum | Laporan lengkap |
| 4.5 | Export Excel/PDF untuk laporan | Ekspor |
| 4.6 | Optimasi: indeks, query plan (`EXPLAIN`), queue untuk laporan berat | Target performa tercapai |
| 4.7 | Hardening keamanan: pen-test dasar, rate limit, backup/restore drill, monitoring log | Checklist lulus |
| 4.8 | UAT dengan Kasir, Finance, Manajemen; perbaikan bug | Sign-off |
| 4.9 | Migrasi data produksi + saldo awal, pelatihan pengguna, dokumentasi | Siap produksi |
| 4.10 | Go-live, hypercare 2 minggu | Rilis v1.0 |

**Definition of Done:** Laba/Rugi per BU cocok dengan hitungan manual pada bulan percobaan; seluruh KPI Bagian 1 §6 terpenuhi.

## Ringkasan Timeline
| Fase | Sprint | Fokus |
|---|---|---|
| 1 | 1–2 | Master Data, DB, RBAC |
| 2 | 3–4 | GL, Moving Average, Auto-Journal engine |
| 3 | 5–6 | Procurement, Sales Material & Jasa, Cash |
| 4 | 7–8 | Dashboard, hardening, UAT, go-live |

---

# LAMPIRAN

## Lampiran A — Contoh CoA Awal (disarankan)
| Kode | Nama | Tipe | BU |
|---|---|---|---|
| 1-1100 | Kas | Aset | – |
| 1-1200 | Bank | Aset | – |
| 1-1300 | Piutang Usaha | Aset | – |
| 1-1400 | Persediaan Material (Dagang) | Aset | – |
| 1-1410 | Persediaan Bahan Jasa (Pestisida/Alat Habis Pakai) | Aset | – |
| 1-1500 | PPN Masukan | Aset | – |
| 1-2000 | Aset Tetap – Peralatan | Aset | – |
| 2-1100 | Hutang Usaha | Liabilitas | – |
| 2-1200 | Hutang Upah | Liabilitas | – |
| 2-1300 | PPN Keluaran | Liabilitas | – |
| 2-1400 | Uang Muka Pelanggan | Liabilitas | – |
| 3-1000 | Modal | Ekuitas | – |
| 3-2000 | Laba Ditahan | Ekuitas | – |
| 4-1000 | Pendapatan Penjualan Material | Pendapatan | MATERIAL |
| 4-2000 | Pendapatan Jasa Layanan | Pendapatan | SERVICE |
| 5-1000 | HPP Material | HPP | MATERIAL |
| 5-2100 | HPP Jasa – Bahan | HPP | SERVICE |
| 5-2200 | HPP Jasa – Upah | HPP | SERVICE |
| 5-2300 | HPP Jasa – Overhead | HPP | SERVICE |
| 5-2900 | Alokasi Overhead (kontra) | HPP | SERVICE |
| 5-9000 | Selisih Persediaan | HPP | MATERIAL |
| 6-1000 | Beban Gaji & Administrasi | Beban | COMMON |
| 6-2000 | Beban Sewa & Utilitas | Beban | COMMON |
| 6-3000 | Beban Transportasi/BBM | Beban | pilih |
| 6-9000 | Beban Lain-lain | Beban | COMMON |

## Lampiran B — Skenario Uji Wajib
1. **Moving Average**: beli 10 @10.000, beli 10 @12.000 → avg 11.000; jual 5 → HPP 55.000; beli 10 @13.000 → avg dihitung dari sisa 15 @11.000.
2. **Jasa dengan BOM**: layanan Pest Control, BOM pestisida 0,5 L + alat habis pakai 1 pcs; selesai → stok berkurang, HPP Bahan + Upah + Overhead terjurnal dengan BU = SERVICE.
3. **Void faktur jual**: stok kembali pada HPP asal, jurnal pembalik terbentuk, piutang nol.
4. **Pembayaran sebagian** piutang & hutang, alokasi ke beberapa faktur, status PARTIAL → PAID.
5. **Periode tertutup**: transaksi bertanggal periode CLOSED ditolak.
6. **Konkurensi**: dua kasir menjual item yang sama bersamaan — stok & avg tidak rusak.
7. **Rekonsiliasi**: total P&L per BU = P&L konsolidasi; nilai stok = saldo GL Persediaan.

## Lampiran C — Struktur Direktori yang Disarankan
```
app/Modules/
  Core/        (auth, rbac, audit)
  Master/      (coa, items, bom, partners)
  Inventory/   (InventoryService, MovingAverage)
  Procurement/
  Sales/       (invoices, serviceOrders, ServiceCostingService)
  Cash/
  Finance/     (JournalService, PostingRuleResolver, Reports)
  Analytics/
resources/js/  (Vue: views per persona — pos/, finance/, executive/)
```

*— Akhir Dokumen —*
