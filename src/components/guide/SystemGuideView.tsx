import React, { useState, useMemo } from 'react';
import { ButtonManual } from './ButtonManual';
import {
  BookOpen,
  Search,
  Globe,
  ChevronRight,
  ChevronDown,
  Printer,
  FileText,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  LayoutDashboard,
  ShieldCheck,
  DollarSign,
  Package,
  Layers,
  Wrench,
  Database,
  Building2,
  Calendar,
  Workflow,
  Network,
  Download,
  ExternalLink,
} from 'lucide-react';

interface SubChapter {
  id: string;
  titleId: string;
  titleEn: string;
  summaryId: string;
  summaryEn: string;
  sopStepsId: { title: string; action: string; note?: string }[];
  sopStepsEn: { title: string; action: string; note?: string }[];
  fieldSpecs?: { field: string; type: string; validation: string; rule: string }[];
  auditorChecksId?: string[];
  auditorChecksEn?: string[];
}

interface MainChapter {
  id: string;
  titleId: string;
  titleEn: string;
  iconName: string;
  subChapters: SubChapter[];
}

export const SystemGuideView: React.FC<{ activeSubmenu?: string; currencySymbol?: string }> = ({
  activeSubmenu,
}) => {
  const [lang, setLang] = useState<'ID' | 'EN'>('ID');
  const [activeTab, setActiveTab] = useState<'DOCS' | 'ERD' | 'BPMN'>('DOCS');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({
    intro: true,
    setup: true,
    gl: true,
    distribution: true,
  });

  const [activeChapterId, setActiveChapterId] = useState<string>('intro');
  const [activeSubChapterId, setActiveSubChapterId] = useState<string>('intro-overview');

  // Sync activeSubmenu from sidebar/header
  React.useEffect(() => {
    if (activeSubmenu === 'bpmn') setActiveTab('BPMN');
    else if (activeSubmenu === 'erd') setActiveTab('ERD');
    else if (activeSubmenu === 'sop') setActiveTab('DOCS');
  }, [activeSubmenu]);

  // Complete Enterprise Chapters and Sub-Chapters aligned with SOFICloud Reference (Gambar 5)
  const chapters: MainChapter[] = useMemo(() => [
    {
      id: 'intro',
      titleId: '1. Introduction & Prinsip Sistem',
      titleEn: '1. Introduction & System Principles',
      iconName: 'BookOpen',
      subChapters: [
        {
          id: 'intro-overview',
          titleId: 'Gambaran Umum Arsitektur Dual-Core ERP',
          titleEn: 'General Overview of Dual-Core ERP Architecture',
          summaryId:
            'Prosedur ini mengatur cara pegawai memakai HYBRID ERP untuk mencatat kejadian keuangan PT HYBRID ENTERPRISE NUSANTARA. Berlaku untuk staf, admin, dan super admin. Developer hanya masuk bila ada perubahan sistem. Setiap transaksi uang harus menghasilkan jurnal berpasangan: jumlah debit sama dengan jumlah kredit. Dokumen sumber (faktur, tagihan, bukti kas) tidak dihapus setelah diposting.',
          summaryEn:
            'This procedure tells staff, admins, and the super admin how to record financial events. Posted documents stay in history. Every cash event needs a balanced journal.',
          sopStepsId: [
            {
              title: 'Tujuan',
              action: 'Menjaga satu pembukuan yang berimbang untuk penjualan material, jasa, kas, dan persediaan.',
              note: 'Bukan untuk mengganti kebijakan pajak di luar tarif yang disimpan di Pengaturan.',
            },
            {
              title: 'Ruang lingkup',
              action: 'Mencakup jurnal, piutang, hutang, kas, produk, dan persetujuan di atas batas nilai. Tidak mencakup penggajian karyawan per orang.',
            },
            {
              title: 'Penanggung jawab',
              action: 'Staf menyiapkan dokumen. Admin memeriksa pajak dan menyetujui di bawah batas wewenangnya. Super Admin mengatur siapa yang boleh membuka menu. Orang yang membuat transaksi tidak boleh menjadi satu-satunya yang menyetujui pembayaran transaksi itu.',
            },
            {
              title: 'Langkah kerja',
              action: '1) Masuk dengan akun sendiri. 2) Pilih modul di sidebar kiri. 3) Catat dokumen sumber. 4) Pastikan debit sama dengan kredit sebelum simpan. 5) Simpan. 6) Arsipkan bukti. Jika salah, buat jurnal pembalik, jangan menghapus jurnal yang sudah ada.',
            },
            {
              title: 'Pengendalian',
              action: 'Sistem menolak jurnal yang tidak seimbang. Stok tidak diubah dari kartu produk. Email manajer tidak tampil untuk staf. Keluar dari sesi bila komputer dipakai bersama.',
            },
          ],
          sopStepsEn: [
            {
              title: 'Step 1: Understanding Navigation Layout',
              action: 'Main navigation is pinned on the left sidebar. A floating sub-menu bar sits right below the header for granular operational screens.',
            },
            {
              title: 'Step 2: Currency & Fiscal Period Synchronization',
              action: 'The system queries real-time forex rates hourly. All operational metrics dynamically reflect active currency conversion.',
            },
            {
              title: 'Step 3: Apple Liquid Glass Style Switcher',
              action: 'Switch between Frosted, Crystal, or Deep layered glass cards from the top bar to match display preferences.',
            },
          ],
          fieldSpecs: [
            { field: 'Fiscal Period', type: 'VARCHAR(7)', validation: 'YYYY-MM Required', rule: 'Menentukan pembatasan tanggal buku transaksi' },
            { field: 'Base Currency', type: 'ENUM(IDR, USD, EUR)', validation: 'Required', rule: 'Mata uang pelaporan buku besar induk' },
            { field: 'Entity Scope', type: 'ENUM(ALL, MATERIAL, SERVICE)', validation: 'Required', rule: 'Filter otomatis multi-divisi pembukuan' },
          ],
          auditorChecksId: [
            'Pastikan status periode aktif berstatus BUKA sebelum menginput transaksi fisik.',
            'Jurnal transaksi pada periode TUTUP (Closed) tidak dapat dimutasi kecuali dibuka kembali oleh Superadmin.',
          ],
          auditorChecksEn: [
            'Ensure active period is marked OPEN before initiating operational entries.',
            'Closed fiscal periods are locked from alterations without Superadmin clearance.',
          ],
        },
        {
          id: 'intro-security',
          titleId: 'Hak Akses, Profil User & Audit Trail',
          titleEn: 'Access Roles, User Profile & Audit Trail',
          summaryId:
            'Setiap aktivitas pengguna (buat, ubah, hapus, posting, validasi) tercatat dalam Immutable Audit Trail bersertifikasi FIN-AUTH. Kartu eksekutif di dashboard merefleksikan identitas pengguna aktif dan status integritas sistem pembukuan.',
          summaryEn:
            'Every user action (create, update, delete, post, verify) is logged into an immutable audit trail certified under FIN-AUTH. Executive card reflects credentials and ledger health.',
          sopStepsId: [
            {
              title: 'Langkah 1: Verifikasi Identitas Akun',
              action: 'Periksa lencana Auditor Active dan status Verified D = K pada kartu eksekutif.',
            },
            {
              title: 'Langkah 2: Memantau Notifikasi Sistem',
              action: 'Klik ikon bel di header untuk meninjau log perubahan data dan persetujuan voucher masuk.',
            },
          ],
          sopStepsEn: [
            {
              title: 'Step 1: Check Account Badges',
              action: 'Verify the Auditor Active badge and D = K verification status on the executive card.',
            },
            {
              title: 'Step 2: Review Notification Log',
              action: 'Click the notification bell icon in the top bar to inspect incoming transaction logs.',
            },
          ],
        },
      ],
    },
    {
      id: 'setup',
      titleId: '2. Setup Menu & Master Konfigurasi',
      titleEn: '2. Setup Menu & Master Configuration',
      iconName: 'Building2',
      subChapters: [
        {
          id: 'setup-company',
          titleId: 'Profil Perusahaan & Pengaturan Entitas PT',
          titleEn: 'Company Profile & PT Entity Configuration',
          summaryId:
            'Panduan konfigurasi data legalitas perusahaan, nomor NPWP/NIB, rekening operasional utama, dan pendelegasian divisi Material vs Jasa.',
          summaryEn:
            'Setup guide for legal entity profile, tax IDs, primary operating accounts, and delegation between Material and Service divisions.',
          sopStepsId: [
            {
              title: 'Langkah 1: Mengisi Data Legalitas',
              action: 'Buka Setup Menu > Company Profile. Masukkan nama PT lengkap, alamat kantor pusat, nomor registrasi, dan email korespondensi pajak.',
            },
            {
              title: 'Langkah 2: Menetapkan Rekening Bank Induk',
              action: 'Tautkan kode akun 1-1200 (Bank Utama) dengan rekening giro resmi untuk mempermudah rekonsiliasi otomatis.',
            },
          ],
          sopStepsEn: [
            {
              title: 'Step 1: Input Legal Credentials',
              action: 'Navigate to Setup Menu > Company Profile. Complete corporate registration and tax correspondence details.',
            },
            {
              title: 'Step 2: Link Primary Bank Account',
              action: 'Map account code 1-1200 to primary checking account for bank reconciliations.',
            },
          ],
          fieldSpecs: [
            { field: 'Company Name', type: 'VARCHAR(120)', validation: 'Required', rule: 'Nama resmi PT sesuai Akta Pendirian' },
            { field: 'NPWP 16 Digit', type: 'CHAR(16)', validation: 'Numeric Exact 16', rule: 'Identitas perpajakan nasional terpadu' },
            { field: 'PPN Default', type: 'DECIMAL(4,2)', validation: '11.00% Default', rule: 'Tarif PPN keluaran transaksi domestik' },
          ],
        },
        {
          id: 'setup-period',
          titleId: 'Manajemen Periode Akuntansi & Closing Bulanan',
          titleEn: 'Accounting Periods & Monthly Closing Process',
          summaryId:
            'SOP pembukaan periode baru, penguncian transaksi tengah bulan, audit penyesuaian, dan proses tutup buku akhir tahun (EOP Closing).',
          summaryEn:
            'Procedures for creating fiscal periods, mid-month soft locks, audit adjustments, and end-of-period closing cycles.',
          sopStepsId: [
            {
              title: 'Langkah 1: Pembukaan Periode Transaksi',
              action: 'Tentukan tanggal mulai dan selesai buku. Set status ke OPEN agar staf dapat menginput faktur dan nota jalan.',
            },
            {
              title: 'Langkah 2: Verifikasi Saldo Penutup',
              action: 'Pastikan seluruh ayat jurnal penyesuaian (AJP) telah diposting sebelum mengeksekusi Closing.',
            },
          ],
          sopStepsEn: [
            {
              title: 'Step 1: Open Fiscal Period',
              action: 'Specify period date bounds and toggle status to OPEN to permit invoice and voucher entries.',
            },
            {
              title: 'Step 2: Closing Verification',
              action: 'Ensure all adjusting journal entries (AJE) are fully posted prior to executing the closing command.',
            },
          ],
        },
      ],
    },
    {
      id: 'gl',
      titleId: '3. General Ledger & Template Jurnal',
      titleEn: '3. General Ledger & Journal Templates',
      iconName: 'Layers',
      subChapters: [
        {
          id: 'gl-journal',
          titleId: 'Entri Jurnal Transaksi Umum (General Journal)',
          titleEn: 'General Journal Transaction Entry',
          summaryId:
            'Setiap ayat jurnal memerlukan minimal 2 baris akun dengan nilai total debet sama persis dengan total kredit. Tombol "+ Entri Jurnal" secara ketat hanya dapat diakses pada tab Jurnal Umum.',
          summaryEn:
            'Every general journal requires balanced debit and credit entries. The "+ Entri Jurnal" trigger button is strictly scoped to the General Journal tab.',
          sopStepsId: [
            {
              title: 'Langkah 1: Membuka Form Jurnal Baru',
              action: 'Buka General Ledger > Jurnal Umum. Klik tombol oranye "+ Entri Jurnal Baru" di pojok kanan atas.',
            },
            {
              title: 'Langkah 2: Menentukan Tanggal & Memo',
              action: 'Pilih tanggal transaksi dan tuliskan memo deskriptif yang jelas (misal: "Pembelian Bahan Kimia Premise 200 SC Batch #44").',
            },
            {
              title: 'Langkah 3: Input Akun Debet & Kredit',
              action: 'Pilih akun dari Chart of Accounts. Masukkan angka debet dan kredit. Perhatikan indikator di bawah: status harus berubah menjadi "Seimbang (D = K)".',
            },
            {
              title: 'Langkah 4: Posting ke Buku Besar',
              action: 'Klik tombol "Posting Jurnal". Transaksi seketika terbukukan ke Buku Besar dan mutasi kas bank.',
            },
          ],
          sopStepsEn: [
            {
              title: 'Step 1: Open Journal Form',
              action: 'Navigate to General Ledger > Jurnal Umum. Click the orange "+ Entri Jurnal Baru" button.',
            },
            {
              title: 'Step 2: Set Transaction Date & Memo',
              action: 'Input date and provide a concrete operational memo.',
            },
            {
              title: 'Step 3: Define Balanced Lines',
              action: 'Select accounts and specify debit and credit amounts until the "Seimbang (D = K)" badge turns green.',
            },
            {
              title: 'Step 4: Post to General Ledger',
              action: 'Click "Posting Jurnal" to commit changes to the ledger and financial statements.',
            },
          ],
          fieldSpecs: [
            { field: 'Journal Number', type: 'VARCHAR(20)', validation: 'Auto-Generated', rule: 'Format urut baku: JRN-YYYYMM-XXXX' },
            { field: 'Account Code', type: 'VARCHAR(12)', validation: 'Exists in CoA', rule: 'Wajib terdaftar di Chart of Accounts bertingkat' },
            { field: 'Debit / Credit', type: 'DECIMAL(18,2)', validation: 'Min 0, Sum D = Sum K', rule: 'Keseimbangan mutasi nominal pembukuan' },
          ],
        },
        {
          id: 'gl-template',
          titleId: 'Manajemen & Eksekusi Template Jurnal Standar',
          titleEn: 'Standard Journal Template CRUD & Execution',
          summaryId:
            'Fitur Template Jurnal mempercepat pencatatan transaksi rutin seperti Beban Gaji Karyawan, Listrik & Utilitas, dan Pendapatan Diterima di Muka. Pengguna dapat membuat template baru, mengubah, menghapus, atau langsung mengeksekusinya dalam 1 klik.',
          summaryEn:
            'Journal Templates streamline recurring voucher entries such as Payroll, Utilities, and Unearned Revenue. Users can create, edit, delete, or execute templates in 1 click.',
          sopStepsId: [
            {
              title: 'Langkah 1: Membuat Template Baru',
              action: 'Buka General Ledger > Template Jurnal. Klik "+ Buat Template Baru". Tentukan nama template, deskripsi, serta baris akun debet dan kredit berimbang.',
            },
            {
              title: 'Langkah 2: Eksekusi Langsung ke Jurnal',
              action: 'Klik tombol "Eksekusi" pada kartu template. Sistem langsung membukukan ayat jurnal berimbang dan menampilkan konfirmasi sukses di layar.',
            },
            {
              title: 'Langkah 3: Menyesuaikan Nilai Sebelum Posting',
              action: 'Klik "Sesuaikan" jika ingin mengubah tanggal atau nominal voucher sebelum dibukukan.',
            },
            {
              title: 'Langkah 4: Mengubah atau Menghapus Template',
              action: 'Gunakan tombol "Ubah" untuk mengedit struktur akun template, atau tombol sampah merah untuk menghapus template usang.',
            },
          ],
          sopStepsEn: [
            {
              title: 'Step 1: Create New Template',
              action: 'Go to General Ledger > Template Jurnal. Click "+ Buat Template Baru", provide name, memo, and balanced accounts.',
            },
            {
              title: 'Step 2: Direct Execution',
              action: 'Click "Eksekusi" on any template card to immediately book a verified balanced voucher.',
            },
            {
              title: 'Step 3: Customizing Values Before Posting',
              action: 'Click "Sesuaikan" to alter date or line amounts inside the standard journal editor.',
            },
            {
              title: 'Step 4: Editing or Deleting Templates',
              action: 'Use the "Ubah" button to update account mappings or the red trash icon to delete.',
            },
          ],
        },
      ],
    },
    {
      id: 'distribution',
      titleId: '4. Distribusi, Penjualan & Piutang (AR)',
      titleEn: '4. Distribution, Sales & Receivables (AR)',
      iconName: 'Package',
      subChapters: [
        {
          id: 'sales-invoice',
          titleId: 'Penerbitan Faktur Penjualan (Sales Invoice)',
          titleEn: 'Sales Invoice Issuance & Delivery Terms',
          summaryId:
            'Prosedur penerbitan faktur penjualan terintegrasi untuk pelanggan Entitas Material dan kontrak Entitas Jasa dengan perhitungan PPh 23 dan PPN 11% otomatis.',
          summaryEn:
            'Standard operating procedure for issuing sales invoices across Material and Service entities with automated VAT and withholding tax.',
          sopStepsId: [
            {
              title: 'Langkah 1: Memilih Pelanggan & Entitas',
              action: 'Pilih mitra pelanggan dari database master. Sistem menampilkan status kredit dan riwayat saldo jatuh tempo.',
            },
            {
              title: 'Langkah 2: Menambahkan Item Barang / Jasa',
              action: 'Pilih item produk kimia atau kontrak jasa. Harga satuan dan diskon bertingkat akan terkalkulasi otomatis.',
            },
            {
              title: 'Langkah 3: Finalisasi & Pengiriman Faktur',
              action: 'Klik "Terbitkan Faktur". Piutang pelanggan (AR) dan pendapatan usaha bertambah seketika.',
            },
          ],
          sopStepsEn: [
            {
              title: 'Step 1: Customer & Entity Selection',
              action: 'Select customer from directory; review credit limit and overdue aging breakdown.',
            },
            {
              title: 'Step 2: Add Material or Service Items',
              action: 'Choose products or service items; unit prices and multi-tier discounts calculate automatically.',
            },
            {
              title: 'Step 3: Issue Invoice',
              action: 'Click "Terbitkan Faktur" to record accounts receivable and revenue entries.',
            },
          ],
        },
      ],
    },
    {
      id: 'cashbank',
      titleId: '5. Kas & Bank (Cash & Bank Management)',
      titleEn: '5. Cash & Bank Management',
      iconName: 'DollarSign',
      subChapters: [
        {
          id: 'cashbank-ops',
          titleId: 'Mutasi Rekening, Kas Kecil & Rekonsiliasi Bank',
          titleEn: 'Account Movements, Petty Cash & Bank Reconciliation',
          summaryId:
            'Pencatatan mutasi kas operasional harian, pencairan cek/giro, transfer antar-bank, serta rekonsiliasi berkala dengan rekening koran elektronik.',
          summaryEn:
            'Managing daily cash movements, petty cash disbursements, inter-bank transfers, and automated reconciliation with bank statements.',
          sopStepsId: [
            {
              title: 'Langkah 1: Pencatatan Pemasukan / Pengeluaran Kas',
              action: 'Buka modul Kas & Bank. Pilih rekening tujuan (misal Kas Operasional atau Bank BCA). Input nominal dan keterangan.',
            },
            {
              title: 'Langkah 2: Rekonsiliasi Rekening Koran',
              action: 'Cocokkan mutasi debit/kredit sistem dengan mutasi pada rekening koran bank. Beri tanda centang pada item yang sesuai.',
            },
          ],
          sopStepsEn: [
            {
              title: 'Step 1: Record Cash Inflow / Outflow',
              action: 'Open Cash & Bank, select ledger account, enter amount and memo.',
            },
            {
              title: 'Step 2: Bank Reconciliation',
              action: 'Match system entries against bank statement records and mark reconciled.',
            },
          ],
        },
      ],
    },
    {
      id: 'inventory',
      titleId: '6. Inventori & Manajemen Stok Lapangan',
      titleEn: '6. Inventory & Field Equipment Tracking',
      iconName: 'Package',
      subChapters: [
        {
          id: 'inv-opname',
          titleId: 'Stock Opname Fisik & Penyesuaian Selisih',
          titleEn: 'Physical Stock Opname & Variance Adjustments',
          summaryId:
            'Prosedur pemeriksaan fisik stok bahan kimia di gudang pusat versus catatan sistem untuk menjamin keakuratan laporan persediaan di dashboard.',
          summaryEn:
            'Periodic physical warehouse stock counting procedures and adjusting variance journals to safeguard balance sheet integrity.',
          sopStepsId: [
            {
              title: 'Langkah 1: Mengunduh Lembar Kerja Opname',
              action: 'Cetak daftar stok fisik per gudang tanpa menampilkan nilai kuantiti sistem untuk blind-audit.',
            },
            {
              title: 'Langkah 2: Menginput Hasil Hitung Fisik',
              action: 'Masukkan kuantiti fisik aktual. Jika terdapat selisih, sistem otomatis membuat draft jurnal penyesuaian selisih persediaan.',
            },
          ],
          sopStepsEn: [
            {
              title: 'Step 1: Generate Count Sheet',
              action: 'Export blind count sheets for warehouse staff audit.',
            },
            {
              title: 'Step 2: Input Physical Counts',
              action: 'Log actual quantities; discrepancies trigger auto-adjusting journal drafts.',
            },
          ],
        },
      ],
    },
  ], []);

  // Filter sections by search query
  const filteredChapters = useMemo(() => {
    if (!searchQuery.trim()) return chapters;
    const q = searchQuery.toLowerCase();
    return chapters
      .map((ch) => ({
        ...ch,
        subChapters: ch.subChapters.filter(
          (sub) =>
            sub.titleId.toLowerCase().includes(q) ||
            sub.titleEn.toLowerCase().includes(q) ||
            sub.summaryId.toLowerCase().includes(q)
        ),
      }))
      .filter((ch) => ch.subChapters.length > 0);
  }, [chapters, searchQuery]);

  // Current active sub-chapter
  const currentSubChapter = useMemo(() => {
    for (const ch of chapters) {
      for (const sub of ch.subChapters) {
        if (sub.id === activeSubChapterId) {
          return { chapter: ch, sub };
        }
      }
    }
    return { chapter: chapters[0], sub: chapters[0].subChapters[0] };
  }, [chapters, activeSubChapterId]);

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 animate-in fade-in duration-300">
      
      {/* 1. TOP DOCUMENTATION BAR (SOFICloud-Style Breadcrumb + Switchers) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-zinc-200/60">
        <div>
          <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
            <span className="text-zinc-600 font-semibold">Home</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-zinc-600 font-semibold">{currentSubChapter.chapter.titleId.split('.')[1] || currentSubChapter.chapter.titleId}</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[var(--brand,#2563EB)] font-bold">{currentSubChapter.sub.titleId}</span>
          </div>
          <h1 className="text-2xl font-black text-zinc-900 tracking-tight flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-[var(--brand,#2563EB)]" />
            <span>Buku Panduan Operasional Sistem ERP (Enterprise Manual)</span>
          </h1>
        </div>

        {/* View Mode Tabs: Docs | Visual ERD | Visual BPMN */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center p-1 rounded-2xl bg-zinc-100/90 border border-zinc-200/80 text-xs font-bold gap-1 shadow-xs">
            <button
              onClick={() => setActiveTab('DOCS')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'DOCS' ? 'bg-brand text-white shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Panduan Tertulis (SOP)</span>
            </button>
            <button
              onClick={() => setActiveTab('ERD')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'ERD' ? 'bg-brand text-white shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Visual ERD Skema Data</span>
            </button>
            <button
              onClick={() => setActiveTab('BPMN')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'BPMN' ? 'bg-brand text-white shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Workflow className="w-3.5 h-3.5" />
              <span>Visual BPMN Alur Proses</span>
            </button>
          </div>

          {/* Bilingual Switcher (ID / EN) */}
          <div className="flex items-center p-1 rounded-xl bg-zinc-100/90 border border-zinc-200/80 text-xs font-bold gap-1">
            <button
              onClick={() => setLang('ID')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                lang === 'ID' ? 'bg-brand text-white shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              ID
            </button>
            <button
              onClick={() => setLang('EN')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                lang === 'EN' ? 'bg-brand text-white shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              EN
            </button>
          </div>

          <button
            onClick={() => window.print()}
            title="Cetak Manual Panduan Ini"
            className="p-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 text-zinc-600 hover:text-zinc-900 text-xs font-semibold cursor-pointer shadow-2xs"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. TAB CONTENT: WRITTEN SOP DOCUMENTATION (Exact SOFICloud Tutorial Layout) */}
      {activeTab === 'DOCS' && (
        <div className="space-y-6">
        <ButtonManual />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Documentation Index Tree Sidebar */}
          <div className="lg:col-span-4 rounded-3xl bg-white border border-zinc-200/80 shadow-xs p-5 sticky top-20">
            <div className="pb-3 border-b border-zinc-200/60 mb-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari sub bab panduan..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-zinc-50 border border-zinc-200 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-[var(--brand,#2563EB)]"
                />
              </div>
            </div>

            <div className="space-y-2 max-h-[680px] overflow-y-auto scrollbar-thin pr-1">
              {filteredChapters.map((ch) => {
                const isExpanded = expandedChapters[ch.id] ?? true;
                return (
                  <div key={ch.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => setExpandedChapters((prev) => ({ ...prev, [ch.id]: !isExpanded }))}
                      className="w-full flex items-center justify-between text-left p-2 rounded-xl hover:bg-zinc-100 text-xs font-bold text-zinc-900 cursor-pointer"
                    >
                      <span className="truncate">{lang === 'ID' ? ch.titleId : ch.titleEn}</span>
                      <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${isExpanded ? '' : '-rotate-90'}`} />
                    </button>

                    {isExpanded && (
                      <div className="pl-3 border-l-2 border-zinc-100 ml-2 space-y-1">
                        {ch.subChapters.map((sub) => {
                          const isActive = sub.id === activeSubChapterId;
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => {
                                setActiveChapterId(ch.id);
                                setActiveSubChapterId(sub.id);
                              }}
                              className={`w-full text-left py-1.5 px-2.5 rounded-xl text-xs transition-all cursor-pointer truncate block ${
                                isActive
                                  ? 'bg-orange-50 text-[var(--brand,#2563EB)] font-bold border border-orange-200/80 shadow-2xs'
                                  : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50'
                              }`}
                            >
                              {lang === 'ID' ? sub.titleId : sub.titleEn}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Article Documentation Content */}
          <div className="lg:col-span-8 rounded-3xl bg-white border border-zinc-200/80 shadow-xs p-6 sm:p-8 space-y-6">
            <div>
              <span className="text-xs font-bold text-[var(--brand,#2563EB)] uppercase tracking-wider block mb-1">
                {lang === 'ID' ? currentSubChapter.chapter.titleId : currentSubChapter.chapter.titleEn}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-zinc-900 tracking-tight">
                {lang === 'ID' ? currentSubChapter.sub.titleId : currentSubChapter.sub.titleEn}
              </h2>
            </div>

            {/* Overview Box */}
            <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200/80 text-xs sm:text-sm text-zinc-700 leading-relaxed shadow-2xs">
              {lang === 'ID' ? currentSubChapter.sub.summaryId : currentSubChapter.sub.summaryEn}
            </div>

            {/* SOP Steps */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--brand,#2563EB)]" />
                <span>{lang === 'ID' ? 'Instruksi Kerja Standar (SOP)' : 'Standard Operating Procedures (SOP)'}</span>
              </h3>

              <div className="space-y-3">
                {(lang === 'ID' ? currentSubChapter.sub.sopStepsId : currentSubChapter.sub.sopStepsEn).map((st, i) => (
                  <div key={i} className="p-4 rounded-2xl border border-zinc-200/80 bg-white hover:border-zinc-300 transition-all shadow-2xs space-y-1">
                    <h4 className="text-xs font-bold text-zinc-900">{st.title}</h4>
                    <p className="text-xs text-zinc-600 leading-relaxed">{st.action}</p>
                    {st.note && (
                      <div className="mt-2 p-2 rounded-xl bg-orange-50 border border-orange-200 text-xs text-orange-800">
                        <strong>Catatan Khusus:</strong> {st.note}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Field Specifications */}
            {currentSubChapter.sub.fieldSpecs && (
              <div className="space-y-3 pt-2">
                <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-2">
                  <FileText className="w-4 h-4 text-sky-600" />
                  <span>Referensi Kamus Data & Aturan Validasi Field</span>
                </h3>

                <div className="overflow-x-auto border border-zinc-200/80 rounded-2xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-zinc-50 text-zinc-500 font-bold text-[11px] uppercase border-b border-zinc-200">
                      <tr>
                        <th className="p-3">Nama Field</th>
                        <th className="p-3">Tipe Data</th>
                        <th className="p-3">Validasi</th>
                        <th className="p-3">Aturan Bisnis</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 font-sans">
                      {currentSubChapter.sub.fieldSpecs.map((f, i) => (
                        <tr key={i} className="hover:bg-zinc-50/60">
                          <td className="p-3 font-semibold text-zinc-900">{f.field}</td>
                          <td className="p-3 font-mono text-zinc-500 text-xs">{f.type}</td>
                          <td className="p-3 text-[var(--brand,#2563EB)] font-semibold">{f.validation}</td>
                          <td className="p-3 text-zinc-600">{f.rule}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Auditor Compliance */}
            {currentSubChapter.sub.auditorChecksId && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Kepatuhan Auditor & Kontrol Internal:</span>
                </div>
                <ul className="list-disc pl-5 space-y-1 text-xs text-amber-800">
                  {(lang === 'ID' ? currentSubChapter.sub.auditorChecksId : currentSubChapter.sub.auditorChecksEn || []).map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
        </div>
      )}

      {/* 3. TAB CONTENT: VISUAL ERD (Entity Relationship Diagram) */}
      {activeTab === 'ERD' && (
        <div className="rounded-3xl bg-white border border-zinc-200/80 shadow-xs p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-200/60">
            <div>
              <h2 className="text-xl font-black text-zinc-900 tracking-tight flex items-center gap-2">
                <Database className="w-5 h-5 text-[var(--brand,#2563EB)]" />
                <span>Visual Entity Relationship Diagram (ERD Relasional Sistem ERP)</span>
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Diagram arsitektur skema database relasional: Primary Key (PK), Foreign Key (FK), dan kardinalitas antar-tabel
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-2xs self-start sm:self-auto">
              100% Normalized 3NF
            </span>
          </div>

          {/* Interactive Visual SVG ERD Schema */}
          <div className="overflow-x-auto p-4 rounded-2xl bg-zinc-50/80 border border-zinc-200">
            <svg viewBox="0 0 1150 680" className="w-full min-w-[1000px] h-[680px]">
              <defs>
                <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#FF5B22" />
                </marker>
                <filter id="shadow" x="-5%" y="-5%" width="110%" height="110%">
                  <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.08" />
                </filter>
              </defs>

              {/* Connecting Relationship Lines */}
              <path d="M 230 140 L 400 140" stroke="#FF5B22" strokeWidth="2" strokeDasharray="5,5" markerEnd="url(#arrow)" />
              <path d="M 520 220 L 520 290" stroke="#FF5B22" strokeWidth="2" markerEnd="url(#arrow)" />
              <path d="M 640 140 L 800 140" stroke="#FF5B22" strokeWidth="2" markerEnd="url(#arrow)" />
              <path d="M 880 220 L 880 290" stroke="#FF5B22" strokeWidth="2" markerEnd="url(#arrow)" />
              <path d="M 230 380 L 400 380" stroke="#FF5B22" strokeWidth="2" markerEnd="url(#arrow)" />
              <path d="M 520 480 L 520 540" stroke="#FF5B22" strokeWidth="2" markerEnd="url(#arrow)" />
              <path d="M 640 380 L 800 380" stroke="#FF5B22" strokeWidth="2" markerEnd="url(#arrow)" />

              {/* TABLE 1: companies */}
              <g transform="translate(30, 60)" filter="url(#shadow)">
                <rect width="200" height="150" rx="12" fill="#ffffff" stroke="#e4e4e7" strokeWidth="1.5" />
                <rect width="200" height="32" rx="12" fill="#FF5B22" />
                <text x="12" y="21" fill="#ffffff" fontSize="12" fontWeight="bold">companies</text>
                <text x="12" y="55" fill="#18181b" fontSize="11" fontFamily="monospace">PK id (UUID)</text>
                <text x="12" y="75" fill="#71717a" fontSize="11" fontFamily="monospace">name VARCHAR(100)</text>
                <text x="12" y="95" fill="#71717a" fontSize="11" fontFamily="monospace">npwp CHAR(16)</text>
                <text x="12" y="115" fill="#71717a" fontSize="11" fontFamily="monospace">base_currency CHAR(3)</text>
                <text x="12" y="135" fill="#71717a" fontSize="11" fontFamily="monospace">status ENUM</text>
              </g>

              {/* TABLE 2: fiscal_periods */}
              <g transform="translate(400, 60)" filter="url(#shadow)">
                <rect width="240" height="150" rx="12" fill="#ffffff" stroke="#e4e4e7" strokeWidth="1.5" />
                <rect width="240" height="32" rx="12" fill="#0ea5e9" />
                <text x="12" y="21" fill="#ffffff" fontSize="12" fontWeight="bold">fiscal_periods</text>
                <text x="12" y="55" fill="#18181b" fontSize="11" fontFamily="monospace">PK id (UUID)</text>
                <text x="12" y="75" fill="#0284c7" fontSize="11" fontFamily="monospace">FK company_id (UUID)</text>
                <text x="12" y="95" fill="#71717a" fontSize="11" fontFamily="monospace">name VARCHAR(50)</text>
                <text x="12" y="115" fill="#71717a" fontSize="11" fontFamily="monospace">start_date DATE</text>
                <text x="12" y="135" fill="#71717a" fontSize="11" fontFamily="monospace">status ENUM(OPEN,CLOSED)</text>
              </g>

              {/* TABLE 3: chart_of_accounts */}
              <g transform="translate(800, 60)" filter="url(#shadow)">
                <rect width="250" height="160" rx="12" fill="#ffffff" stroke="#e4e4e7" strokeWidth="1.5" />
                <rect width="250" height="32" rx="12" fill="#8b5cf6" />
                <text x="12" y="21" fill="#ffffff" fontSize="12" fontWeight="bold">chart_of_accounts</text>
                <text x="12" y="55" fill="#18181b" fontSize="11" fontFamily="monospace">PK code VARCHAR(12)</text>
                <text x="12" y="75" fill="#71717a" fontSize="11" fontFamily="monospace">name VARCHAR(100)</text>
                <text x="12" y="95" fill="#71717a" fontSize="11" fontFamily="monospace">category ENUM(ASSET,REV...)</text>
                <text x="12" y="115" fill="#71717a" fontSize="11" fontFamily="monospace">normal_balance ENUM(D,K)</text>
                <text x="12" y="135" fill="#71717a" fontSize="11" fontFamily="monospace">balance DECIMAL(18,2)</text>
              </g>

              {/* TABLE 4: journal_entries */}
              <g transform="translate(400, 290)" filter="url(#shadow)">
                <rect width="240" height="160" rx="12" fill="#ffffff" stroke="#e4e4e7" strokeWidth="1.5" />
                <rect width="240" height="32" rx="12" fill="#FF5B22" />
                <text x="12" y="21" fill="#ffffff" fontSize="12" fontWeight="bold">journal_entries</text>
                <text x="12" y="55" fill="#18181b" fontSize="11" fontFamily="monospace">PK id (UUID)</text>
                <text x="12" y="75" fill="#71717a" fontSize="11" fontFamily="monospace">journal_number VARCHAR(20)</text>
                <text x="12" y="95" fill="#e11d48" fontSize="11" fontFamily="monospace">FK period_id (UUID)</text>
                <text x="12" y="115" fill="#71717a" fontSize="11" fontFamily="monospace">date DATE</text>
                <text x="12" y="135" fill="#71717a" fontSize="11" fontFamily="monospace">total_debit DECIMAL(18,2)</text>
                <text x="12" y="150" fill="#71717a" fontSize="11" fontFamily="monospace">total_credit DECIMAL(18,2)</text>
              </g>

              {/* TABLE 5: journal_lines */}
              <g transform="translate(800, 290)" filter="url(#shadow)">
                <rect width="250" height="160" rx="12" fill="#ffffff" stroke="#e4e4e7" strokeWidth="1.5" />
                <rect width="250" height="32" rx="12" fill="#6366f1" />
                <text x="12" y="21" fill="#ffffff" fontSize="12" fontWeight="bold">journal_lines</text>
                <text x="12" y="55" fill="#18181b" fontSize="11" fontFamily="monospace">PK id (UUID)</text>
                <text x="12" y="75" fill="#ea580c" fontSize="11" fontFamily="monospace">FK journal_id (UUID)</text>
                <text x="12" y="95" fill="#9333ea" fontSize="11" fontFamily="monospace">FK account_code VARCHAR(12)</text>
                <text x="12" y="115" fill="#71717a" fontSize="11" fontFamily="monospace">debit DECIMAL(18,2)</text>
                <text x="12" y="135" fill="#71717a" fontSize="11" fontFamily="monospace">credit DECIMAL(18,2)</text>
                <text x="12" y="150" fill="#71717a" fontSize="11" fontFamily="monospace">bu_code ENUM(MAT,SRV,COM)</text>
              </g>

              {/* TABLE 6: partners */}
              <g transform="translate(30, 310)" filter="url(#shadow)">
                <rect width="200" height="150" rx="12" fill="#ffffff" stroke="#e4e4e7" strokeWidth="1.5" />
                <rect width="200" height="32" rx="12" fill="#10b981" />
                <text x="12" y="21" fill="#ffffff" fontSize="12" fontWeight="bold">partners (Customer/Vendor)</text>
                <text x="12" y="55" fill="#18181b" fontSize="11" fontFamily="monospace">PK id (UUID)</text>
                <text x="12" y="75" fill="#71717a" fontSize="11" fontFamily="monospace">code VARCHAR(15)</text>
                <text x="12" y="95" fill="#71717a" fontSize="11" fontFamily="monospace">name VARCHAR(100)</text>
                <text x="12" y="115" fill="#71717a" fontSize="11" fontFamily="monospace">type ENUM(CUST,VEND)</text>
                <text x="12" y="135" fill="#71717a" fontSize="11" fontFamily="monospace">credit_limit DECIMAL(18,2)</text>
              </g>

              {/* TABLE 7: sales_invoices */}
              <g transform="translate(400, 520)" filter="url(#shadow)">
                <rect width="240" height="130" rx="12" fill="#ffffff" stroke="#e4e4e7" strokeWidth="1.5" />
                <rect width="240" height="32" rx="12" fill="#f59e0b" />
                <text x="12" y="21" fill="#ffffff" fontSize="12" fontWeight="bold">sales_invoices</text>
                <text x="12" y="55" fill="#18181b" fontSize="11" fontFamily="monospace">PK id (UUID)</text>
                <text x="12" y="75" fill="#16a34a" fontSize="11" fontFamily="monospace">FK partner_id (UUID)</text>
                <text x="12" y="95" fill="#ea580c" fontSize="11" fontFamily="monospace">FK journal_id (UUID)</text>
                <text x="12" y="115" fill="#71717a" fontSize="11" fontFamily="monospace">grand_total DECIMAL(18,2)</text>
              </g>

              {/* TABLE 8: cash_bank_transactions */}
              <g transform="translate(800, 520)" filter="url(#shadow)">
                <rect width="250" height="130" rx="12" fill="#ffffff" stroke="#e4e4e7" strokeWidth="1.5" />
                <rect width="250" height="32" rx="12" fill="#059669" />
                <text x="12" y="21" fill="#ffffff" fontSize="12" fontWeight="bold">cash_bank_transactions</text>
                <text x="12" y="55" fill="#18181b" fontSize="11" fontFamily="monospace">PK id (UUID)</text>
                <text x="12" y="75" fill="#9333ea" fontSize="11" fontFamily="monospace">FK account_code VARCHAR(12)</text>
                <text x="12" y="95" fill="#71717a" fontSize="11" fontFamily="monospace">amount DECIMAL(18,2)</text>
                <text x="12" y="115" fill="#71717a" fontSize="11" fontFamily="monospace">recon_status ENUM</text>
              </g>
            </svg>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm leading-7 text-slate-700 space-y-3">
            <h3 className="font-black text-slate-900">Kelengkapan terhadap buku yang berjalan</h3>
            <p>Gambar di atas mencakup perusahaan, periode, bagan akun, jurnal, faktur, dan kas. Empat bagian berikut juga tersimpan dan wajib dibaca bersama diagram.</p>
            <p>fixed_assets menyimpan kode, nama, divisi, metode garis lurus atau saldo menurun, harga perolehan, umur, akumulasi, akun aset, akun akumulasi, dan akun beban. Penyusutan menambah jurnal, bukan kolom tersembunyi.</p>
            <p>fx_open_items menyimpan sisi piutang atau utang, lawan transaksi, mata uang, jumlah asing, kurs buku, dan kurs terakhir yang sudah dijurnal.</p>
            <p>password_resets menyimpan username, waktu, dan status OPEN atau DONE. Kunci pemulihan ada di akun. Kata sandi disimpan sebagai hash SHA-256.</p>
            <p>Baris jurnal punya divisi dan memo. Trial Balance menyaring akun menurut divisi. Kolom mata uang laporan dihitung, tidak disimpan. Penyesuaian stok hanya kuantitas dan alasan, tanpa jurnal otomatis.</p>
          </div>
        </div>
      )}

      {/* 4. TAB CONTENT: VISUAL BPMN (Business Process Model & Notation) */}
      {activeTab === 'BPMN' && (
        <div className="rounded-3xl bg-white border border-zinc-200/80 shadow-xs p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-200/60">
            <div>
              <h2 className="text-xl font-black text-zinc-900 tracking-tight flex items-center gap-2">
                <Workflow className="w-5 h-5 text-emerald-600" />
                <span>Visual BPMN 2.0 Alur Proses Bisnis & Siklus Keuangan (6 Aktor)</span>
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Diagram Swimlane Komprehensif: Staf Operasional, Gudang & Logistik, Finance Verifier, Financial Controller, Auditor Internal, dan Direktur Utama
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-2xs self-start sm:self-auto">
              ISO 9001 Compliant SOP
            </span>
          </div>

          {/* Interactive 6-Swimlane BPMN Canvas with ZERO black triangle artifacts */}
          <div className="overflow-x-auto p-4 rounded-2xl bg-zinc-50/80 border border-zinc-200">
            <svg viewBox="0 0 1280 840" className="w-full min-w-[1100px] h-[840px]">
              <defs>
                <marker id="bpmnArrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#059669" />
                </marker>
                <marker id="rejectArrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#ef4444" />
                </marker>
              </defs>

              {/* 1. Swimlane: Staf Operasional / Requester */}
              <rect x="20" y="30" width="1240" height="120" fill="#ffffff" stroke="#e4e4e7" strokeWidth="1.5" />
              <rect x="20" y="30" width="200" height="120" fill="#ECFDF5" />
              <text x="35" y="95" fill="#059669" fontSize="12" fontWeight="bold">1. Staf Operasional / Requester</text>

              {/* 2. Swimlane: Gudang & Logistik */}
              <rect x="20" y="160" width="1240" height="120" fill="#ffffff" stroke="#e4e4e7" strokeWidth="1.5" />
              <rect x="20" y="160" width="200" height="120" fill="#F0FDF4" />
              <text x="35" y="225" fill="#16a34a" fontSize="12" fontWeight="bold">2. Gudang & Logistik</text>

              {/* 3. Swimlane: Finance Verifier & Tax Auditor */}
              <rect x="20" y="290" width="1240" height="120" fill="#ffffff" stroke="#e4e4e7" strokeWidth="1.5" />
              <rect x="20" y="290" width="200" height="120" fill="#F0F9FF" />
              <text x="35" y="355" fill="#0284c7" fontSize="12" fontWeight="bold">3. Finance Verifier & Tax</text>

              {/* 4. Swimlane: Chief Financial Controller */}
              <rect x="20" y="420" width="1240" height="120" fill="#ffffff" stroke="#e4e4e7" strokeWidth="1.5" />
              <rect x="20" y="420" width="200" height="120" fill="#FAF5FF" />
              <text x="35" y="485" fill="#9333ea" fontSize="12" fontWeight="bold">4. Chief Financial Controller</text>

              {/* 5. Swimlane: Internal Auditor */}
              <rect x="20" y="550" width="1240" height="120" fill="#ffffff" stroke="#e4e4e7" strokeWidth="1.5" />
              <rect x="20" y="550" width="200" height="120" fill="#FFFBEB" />
              <text x="35" y="615" fill="#d97706" fontSize="12" fontWeight="bold">5. Internal Auditor</text>

              {/* 6. Swimlane: Board of Directors / Superadmin */}
              <rect x="20" y="680" width="1240" height="120" fill="#ffffff" stroke="#e4e4e7" strokeWidth="1.5" />
              <rect x="20" y="680" width="200" height="120" fill="#F8FAFC" />
              <text x="35" y="745" fill="#334155" fontSize="12" fontWeight="bold">6. Board of Directors</text>

              {/* NODES & CONNECTORS (All paths have fill="none" to prevent solid black triangles!) */}

              {/* Start Event */}
              <circle cx="260" cy="90" r="18" fill="#10b981" stroke="#059669" strokeWidth="2" />
              <text x="260" y="94" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">Start</text>

              {/* Arrow Start -> Node 1 */}
              <line x1="278" y1="90" x2="320" y2="90" stroke="#059669" strokeWidth="2" markerEnd="url(#bpmnArrow)" />

              {/* Node 1: Input Transaksi */}
              <rect x="320" y="60" width="160" height="60" rx="10" fill="#ffffff" stroke="#059669" strokeWidth="2" />
              <text x="400" y="85" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="bold">Input Faktur / Nota</text>
              <text x="400" y="103" textAnchor="middle" fill="#64748b" fontSize="9">Material / Kontrak Jasa</text>

              {/* Arrow Node 1 -> Node 2 (Down to Gudang) */}
              <path d="M 400 120 L 400 190" fill="none" stroke="#059669" strokeWidth="2" markerEnd="url(#bpmnArrow)" />

              {/* Node 2: Gudang Verifikasi Stok & Surat Jalan */}
              <rect x="320" y="190" width="160" height="60" rx="10" fill="#ffffff" stroke="#16a34a" strokeWidth="2" />
              <text x="400" y="215" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="bold">Verifikasi Fisik & Opname</text>
              <text x="400" y="233" textAnchor="middle" fill="#64748b" fontSize="9">Surat Jalan / BAST Jasa</text>

              {/* Arrow Gudang -> Verifier */}
              <path d="M 480 220 L 540 220 L 540 320" fill="none" stroke="#059669" strokeWidth="2" markerEnd="url(#bpmnArrow)" />

              {/* Node 3: Verifier Pajak & Bukti Valid */}
              <rect x="460" y="320" width="160" height="60" rx="10" fill="#ffffff" stroke="#0284c7" strokeWidth="2" />
              <text x="540" y="345" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="bold">Verifikasi PPh 23 & PPN</text>
              <text x="540" y="363" textAnchor="middle" fill="#64748b" fontSize="9">Matching Faktur & PO/SO</text>

              {/* Arrow Verifier -> Controller (Decision D = K) */}
              <path d="M 620 350 L 690 350 L 690 450" fill="none" stroke="#059669" strokeWidth="2" markerEnd="url(#bpmnArrow)" />

              {/* Decision: D = K? */}
              <polygon points="690,450 740,480 690,510 640,480" fill="#fef3c7" stroke="#d97706" strokeWidth="2" />
              <text x="690" y="484" textAnchor="middle" fill="#92400e" fontSize="10" fontWeight="bold">D = K?</text>

              {/* Decision Yes -> Controller Approval */}
              <line x1="740" y1="480" x2="800" y2="480" stroke="#059669" strokeWidth="2" markerEnd="url(#bpmnArrow)" />
              <text x="765" y="470" fill="#059669" fontSize="10" fontWeight="bold">Ya</text>

              {/* Decision No -> Reject back to Operasional */}
              <path d="M 690 450 L 690 90 L 490 90" fill="none" stroke="#ef4444" strokeWidth="2" strokeDasharray="4,4" markerEnd="url(#rejectArrow)" />
              <text x="700" y="270" fill="#ef4444" fontSize="10" fontWeight="bold">Tidak (Revisi)</text>

              {/* Node 4: Controller Posting to General Ledger */}
              <rect x="800" y="450" width="170" height="60" rx="10" fill="#ffffff" stroke="#9333ea" strokeWidth="2" />
              <text x="885" y="475" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="bold">Otorisasi Buku Besar (GL)</text>
              <text x="885" y="493" textAnchor="middle" fill="#64748b" fontSize="9">Update Saldo CoA & Kas/Bank</text>

              {/* Arrow Controller -> Auditor */}
              <path d="M 885 510 L 885 580" fill="none" stroke="#059669" strokeWidth="2" markerEnd="url(#bpmnArrow)" />

              {/* Node 5: Internal Auditor Rekonsiliasi & Kontrol Anggaran */}
              <rect x="800" y="580" width="170" height="60" rx="10" fill="#ffffff" stroke="#d97706" strokeWidth="2" />
              <text x="885" y="605" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="bold">Audit Trail & Rekonsiliasi</text>
              <text x="885" y="623" textAnchor="middle" fill="#64748b" fontSize="9">Plafon Anggaran & Bukti Bank</text>

              {/* Arrow Auditor -> Directors */}
              <path d="M 885 640 L 885 710" fill="none" stroke="#059669" strokeWidth="2" markerEnd="url(#bpmnArrow)" />

              {/* Node 6: Directors Closing & Executive Analytics */}
              <rect x="800" y="710" width="180" height="60" rx="10" fill="#ffffff" stroke="#334155" strokeWidth="2" />
              <text x="890" y="735" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="bold">Pengesahan Lap. Keuangan</text>
              <text x="890" y="753" textAnchor="middle" fill="#64748b" fontSize="9">BI Executive & Audit Closing</text>

              {/* End Node */}
              <circle cx="1060" cy="740" r="18" fill="#0f172a" stroke="#000000" strokeWidth="3" />
              <text x="1060" y="744" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">End</text>

              {/* Final Connector to End */}
              <line x1="980" y1="740" x2="1040" y2="740" stroke="#059669" strokeWidth="2" markerEnd="url(#bpmnArrow)" />
            </svg>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm leading-7 text-slate-700 space-y-3">
            <h3 className="font-black text-slate-900">Alur yang belum tergambar di enam lajur</h3>
            <p>Diagram enam lajur menutup siklus penjualan sampai pengesahan laporan. Tiga alur berikut berjalan di program dan belum punya lajur sendiri.</p>
            <p>Tutup periode. Pengguna memilih bulan di sidebar, menekan Close period. Sistem menandai periode CLOSED. Setiap simpan jurnal memeriksa tanggal. Jika tanggal masuk periode itu, simpan dibatalkan sebelum saldo berubah. Reopen period mengembalikan status OPEN.</p>
            <p>Penyusutan. Pengguna membuka Fixed Assets dan menekan Susutkan. Sistem menghitung satu periode dari harga perolehan, akumulasi, umur, dan metode. Jurnal debit beban penyusutan dan kredit akumulasi, dengan memo divisi aset. Hapus buku menjurnal akumulasi, rugi nilai buku, dan kredit harga perolehan.</p>
            <p>Lupa kata sandi. Pengguna mengetik username dan kunci pemulihan. Jika kunci cocok, status permintaan menjadi OPEN dan muncul di lonceng Super Admin. Super Admin menekan Atur ke default. Hanya kata sandi akun itu yang kembali, menjadi sama dengan username akun itu. Username, nama, dan peran tidak diubah. Status menjadi DONE. Pengguna masuk lagi dengan username yang sama.</p>
            <p>Jurnal berulang, nota debit, nota kredit, dan revaluasi kurs mengikuti gerbang yang sama: debit harus sama dengan kredit, dan tanggal harus jatuh di periode terbuka.</p>
          </div>
        </div>
      )}
    </div>
  );
};
