import React from 'react';

const sample = (label: string, tone: 'dark' | 'line' | 'brand' = 'dark') => (
  <span className={`inline-flex items-center rounded-lg px-3 py-1.5 text-[11px] font-bold ${tone === 'line' ? 'border border-slate-300 bg-white text-slate-800' : tone === 'brand' ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white'}`}>{label}</span>
);

const chapters: { title: string; body: string[]; buttons: { name: string; where: string; does: string }[] }[] = [
  {
    title: 'Cara membaca panduan ini',
    body: [
      'Setiap bab mengikuti satu menu di sidebar. Nama tombol di kotak gelap adalah tampilan yang sama dengan tombol di layar. Letak tombol disebut dari atas halaman ke bawah. Menekan tombol contoh di panduan ini tidak mengubah buku. Tombol yang sama di menu aslinya yang menyimpan data.',
      'Urutan aman untuk transaksi uang: buat dokumen, periksa akun debit dan kredit, simpan, lalu buka Trial Balance atau laporan untuk melihat akibatnya. Jika periode di kiri bawah sidebar bertuliskan CLOSED, jurnal pada tanggal periode itu ditolak. Pindah ke periode OPEN atau tekan Reopen period sebelum mengulang.',
      'Angka di Dashboard adalah ilustrasi grafik untuk tanggal yang dipilih. Angka di faktur, tagihan, jurnal, dan Trial Balance adalah buku. Jika keduanya berbeda, yang dipakai untuk keputusan keuangan adalah buku.',
    ],
    buttons: [
      { name: 'Close period', where: 'Sidebar kiri bawah, setelah pilihan bulan', does: 'Mengunci periode yang sedang dipilih. Jurnal baru pada tanggal di periode itu ditolak. Tombol berubah menjadi Reopen period.' },
      { name: 'Reopen period', where: 'Tempat yang sama setelah periode ditutup', does: 'Membuka kunci periode. Jurnal boleh masuk lagi. Pembukaan kembali tercatat di Activity Log bagi Admin.' },
    ],
  },
  {
    title: 'Dashboard',
    body: [
      'Tab di atas grafik memilih fokus. Ringkasan menampilkan pendapatan, beban, dan laba ilustratif sekaligus. Pendapatan menyembunyikan kartu beban dan mewarnai garis utama dengan warna merek. Beban menampilkan rasio beban. Barang dan jasa memecah komposisi. Tren bulanan memakai dua belas bulan dan judul grafik berubah menjadi Tren Bulanan.',
      'Tiga kotak Tanggal, Bulan, dan Tahun menggeser akhir rangkaian. Penggaris di bawah grafik adalah zoom. Angka di kanan penggaris adalah jumlah hari atau bulan yang sedang dibuka. Mengecilkan penggaris memecah rentang yang sama menjadi lebih banyak titik, misalnya dua titik per hari. Mengarahkan kursor ke garis, donat, atau batang membuka kartu angka. Kartu itu mengikuti kursor dan tidak menutupi seluruh grafik.',
    ],
    buttons: [
      { name: 'Ringkasan', where: 'Deretan tab di kartu grafik', does: 'Mengembalikan semua seri dan kartu laba.' },
      { name: 'Pendapatan', where: 'Tab kedua', does: 'Semua grafik mengikuti pendapatan.' },
      { name: 'Beban', where: 'Tab ketiga', does: 'Semua grafik mengikuti beban.' },
      { name: 'Barang dan jasa', where: 'Tab keempat', does: 'Komposisi dan batang mengikuti barang serta jasa.' },
      { name: 'Tren bulanan', where: 'Tab kelima', does: 'Rentang menjadi dua belas bulan.' },
    ],
  },
  {
    title: 'General Ledger',
    body: [
      'Journal adalah tempat jurnal manual. Isi tanggal, keterangan, lalu baris akun. Debit dan kredit harus sama sebelum Simpan. Jika tanggal jatuh di periode tertutup, pesan penolakan muncul dan tidak ada baris yang tersimpan.',
      'Journal Templates menyimpan pola. Menjalankan template membuat jurnal baru, bukan mengubah jurnal lama. Recurring Journal punya dua jadwal awal: sewa dan akrual gaji. Tombol jalankan memosting semua jadwal yang masih terjadwal, lalu status menjadi sudah dijalankan. Menekan lagi tidak membuat jurnal kedua. Aktifkan jadwal berikutnya mengembalikan status tanpa memosting.',
      'Fixed Assets menampilkan harga perolehan, akumulasi, nilai buku, metode, dan divisi. Susutkan membuat jurnal beban penyusutan 6-5100 dan akumulasi 1-2900 sebesar satu periode, dialokasikan ke divisi aset. Hapus buku mengeluarkan aset: debit akumulasi, debit rugi pelepasan bila nilai buku tersisa, kredit akun aset. Form perolehan di bawah menambah aset dan mengkredit bank 1-1200.',
      'Trial Balance punya filter divisi. ALL menampilkan semua akun. Memilih satu divisi hanya menampilkan akun divisi itu, dan jumlah baris ekspor ikut berubah. Kolom mata uang laporan adalah saldo IDR dibagi kurs di Settings. Chart of Accounts menambah akun. Financial Statements membaca saldo yang sama.',
    ],
    buttons: [
      { name: 'Simpan jurnal', where: 'Journal, bawah form baris', does: 'Memosting jika debit sama dengan kredit dan periodenya terbuka.' },
      { name: 'Jalankan template', where: 'Journal Templates, tiap kartu', does: 'Membuat satu jurnal dari pola tersebut.' },
      { name: 'Jalankan jurnal berulang', where: 'Recurring Journal', does: 'Memosting jadwal yang belum dijalankan dan menggeser tanggal berikutnya satu bulan.' },
      { name: 'Aktifkan jadwal berikutnya', where: 'Recurring Journal', does: 'Mengembalikan status terjadwal tanpa jurnal baru.' },
      { name: 'Susutkan', where: 'Fixed Assets, baris aset', does: 'Menjurnal satu periode penyusutan ke divisi aset.' },
      { name: 'Hapus buku', where: 'Fixed Assets, baris aset', does: 'Mengeluarkan aset dan menjurnal nilai buku yang tersisa.' },
      { name: 'Catat perolehan', where: 'Fixed Assets, form bawah', does: 'Menambah aset dan mengkredit bank.' },
    ],
  },
  {
    title: 'Finance',
    body: [
      'Sales Invoice membuat faktur dan piutang. Terima Pembayaran mengurangi sisa faktur dan menambah kas atau bank. Receivables hanya menampilkan yang belum lunas. AR Aging mengelompokkan sisa itu per pelanggan dan umur, dihitung dari tanggal jatuh tempo terhadap 6 November 2026 pada data contoh.',
      'Credit Note mengurangi piutang faktur pertama yang masih bersisa, paling banyak sesuai tombol, dan menjurnal debit pendapatan serta kredit piutang. Vendor Bill, Bayar Tagihan, Payables, dan AP Aging bekerja pada sisi utang. Debit Note mengurangi utang dan menjurnal debit utang serta kredit persediaan.',
      'AR Revaluation dan AP Revaluation membaca pos terbuka USD dan EUR. Kurs yang diketik dipakai untuk USD. EUR tetap pada kurs buku sampai ada kursnya sendiri. Menjalankan revaluasi menjurnal selisih sekali. Menjalankan lagi dengan kurs yang sama menampilkan pesan bahwa tidak ada selisih baru.',
    ],
    buttons: [
      { name: 'Terima pembayaran', where: 'Sales Invoice atau Receivables', does: 'Mengurangi sisa faktur dan menambah kas atau bank.' },
      { name: 'Bayar tagihan', where: 'Vendor Bill atau Payables', does: 'Mengurangi sisa tagihan dan mengurangi kas atau bank.' },
      { name: 'Catat nota kredit', where: 'Credit Note', does: 'Mengurangi piutang dan menjurnalnya.' },
      { name: 'Catat nota debit', where: 'Debit Note', does: 'Mengurangi utang dan menjurnalnya.' },
      { name: 'Revaluasi', where: 'AR Revaluation dan AP Revaluation', does: 'Menjurnal selisih kurs USD yang belum dijurnal pada kurs itu.' },
    ],
  },
  {
    title: 'Cash & Bank dan Product Sales',
    body: [
      'Cash Movement mencatat kas masuk dan kas keluar pada akun kas atau bank. Cash Advance mencatat uang muka. Bank Reconciliation menyaring mutasi akun 1-1200. Ketik saldo rekening koran. Centang mutasi yang sudah muncul di koran. Selisih adalah saldo koran dikurangi saldo buku setelah mutasi terbuka diperhitungkan. Centang tidak boleh dipakai untuk memaksa selisih nol tanpa jurnal biaya bank.',
      'Products menyimpan barang dan jasa. Stok barang berubah dari faktur pembelian dan faktur penjualan. Inventory menampilkan kartu stok. Penyesuaian stok wajib punya alasan dan tidak membuat jurnal. Services tidak punya stok. Sales Orders dan Purchase Orders adalah pesanan. Uang dan stok baru berpindah saat faktur atau tagihan.',
    ],
    buttons: [
      { name: 'Simpan mutasi', where: 'Cash Movement', does: 'Menambah baris kas atau bank dan jurnalnya.' },
      { name: 'Centang rekonsiliasi', where: 'Bank Reconciliation, kolom kiri tiap mutasi', does: 'Menandai mutasi sudah dicocokkan dan menghitung ulang selisih.' },
      { name: 'Sesuaikan stok', where: 'Inventory', does: 'Menambah atau mengurangi kuantitas dengan alasan. Tidak menjurnal.' },
      { name: 'Simpan produk', where: 'Products', does: 'Menambah atau mengubah kartu barang atau jasa.' },
    ],
  },
  {
    title: 'Settings, Access, Activity Log, dan masuk',
    body: [
      'Settings menyimpan nama perusahaan, logo, modul, pajak, mata uang laporan, kurs laporan, grup WhatsApp, tema, dan akun sendiri. Logo hanya berubah jika yang masuk adalah Super Admin. Tema Light dan Dark mengubah kanvas dan warna tulisan. Keluar ada di bagian akun dan hanya menghapus sesi, bukan buku.',
      'Access Control menampilkan kunci pemulihan tiap pengguna. Kunci itu yang diketik di Lupa kata sandi. Super Admin menerima lonceng dan menekan Atur ke default. Hanya kata sandi yang kembali, dan nilainya sama dengan username akun tersebut. Username tidak diubah, sehingga banyak staf atau admin tetap bisa dibedakan. Kata sandi di penyimpanan browser disimpan sebagai hash SHA-256. Activity Log mencatat buat, ubah, dan hapus oleh Staf dan Admin. Super Admin dan Developer tidak ditulis di log itu.',
      'Halaman masuk hanya meminta nama pengguna dan kata sandi. Tidak ada daftar kata sandi di layar. Lupa kata sandi membuka kolom kunci pemulihan. HyCopilot di pojok kanan menjawab dari buku yang terbuka dan memberi tautan. Menekan tautan membuka menu yang disebut.',
    ],
    buttons: [
      { name: 'Simpan pengaturan', where: 'Settings, tiap bagian', does: 'Menyimpan identitas, pajak, kurs laporan, atau alur ke browser ini.' },
      { name: 'Keluar', where: 'Settings, akun', does: 'Menghapus sesi dan kembali ke halaman masuk.' },
      { name: 'Atur ke default', where: 'Lonceng, hanya Super Admin', does: 'Mengembalikan kata sandi akun yang meminta reset. Username, nama, peran, dan divisi tidak ikut berubah.' },
      { name: 'HyCopilot', where: 'Pojok kanan bawah', does: 'Membuka percakapan. Tautan di jawaban berpindah halaman.' },
    ],
  },
  {
    title: 'Ekspor',
    body: [
      'Tombol ekspor ada di header laporan. Excel menyimpan dua lembar bila ada kolom angka: lembar data dengan header hijau, garis, baris selang-seling, angka rata kanan, dan lembar Grafik berisi label, angka, serta batang. CSV tidak bisa menyimpan warna. CSV tetap rapi: teks di dalam tanda kutip, angka tanpa kutip agar rata kanan di spreadsheet, pemisah koma, dan baris baru Windows. JSON menyimpan data mentah. Cetak membuka tabel untuk disimpan sebagai PDF oleh browser.',
    ],
    buttons: [
      { name: 'Excel', where: 'Menu ekspor', does: 'Mengunduh tabel berwarna dan lembar batang.' },
      { name: 'CSV', where: 'Menu ekspor', does: 'Mengunduh teks berkutip dan angka polos.' },
      { name: 'JSON', where: 'Menu ekspor', does: 'Mengunduh data mentah.' },
      { name: 'Cetak', where: 'Menu ekspor', does: 'Membuka tabel siap cetak.' },
    ],
  },
];

export const ButtonManual: React.FC = () => (
  <section className="rounded-3xl bg-white border border-zinc-200 p-6 sm:p-8 space-y-8">
    <div>
      <h2 className="text-xl font-black text-slate-900">Fungsi setiap tombol</h2>
      <p className="mt-2 text-sm leading-7 text-slate-600">Bab ini mengikuti menu yang benar-benar ada. Kotak di tiap baris adalah bentuk tombol di layar, supaya nama yang dimaksud tidak tertukar dengan teks di sekitarnya.</p>
    </div>
    {chapters.map((chapter) => (
      <article key={chapter.title} className="space-y-3 border-t border-slate-100 pt-6">
        <h3 className="text-base font-black text-slate-900">{chapter.title}</h3>
        {chapter.body.map((paragraph) => (
          <p key={paragraph.slice(0, 24)} className="text-sm leading-7 text-slate-700">{paragraph}</p>
        ))}
        <div className="space-y-3">
          {chapter.buttons.map((button) => (
            <div key={button.name} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center gap-3">
                {sample(button.name, button.name.includes('period') ? 'line' : 'dark')}
                <span className="text-[11px] font-semibold text-slate-500">{button.where}</span>
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-700">{button.does}</p>
            </div>
          ))}
        </div>
      </article>
    ))}
  </section>
);
