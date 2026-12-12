import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Sparkles,
  X,
  Send,
  Bot,
  User,
  ArrowRight,
  BookOpen,
  Layers,
  DollarSign,
  Package,
  Settings,
  HelpCircle,
} from 'lucide-react';
import { formatMoneyRealtime } from '../../utils/currencyUtils';

interface Message {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  timestamp: string;
  actions?: {
    label: string;
    module: string;
    submenu?: string;
  }[];
}

interface BookDoc {
  number: string;
  party: string;
  date: string;
  due: number;
  total: number;
  status: string;
}

interface AssistantContext {
  periodName: string;
  openInvoices: number;
  invoiceDue: number;
  billDue: number;
  journals: number;
  products: number;
  cash: number;
  currency: string;
  invoices: BookDoc[];
  bills: BookDoc[];
  journalRows: { number: string; date: string; description: string; total: number }[];
  productRows: { name: string; sku: string; kind: string; stock: number | null; sell: number }[];
  assetRows: { code: string; name: string; nbv: number; status: string }[];
  accountRows: { code: string; name: string; balance: number }[];
}

interface ErpAssistantBotProps {
  onNavigate: (module: string, submenu?: string) => void;
  currencySymbol?: string;
  companyName?: string;
  context?: AssistantContext;
}

function money(value: number, currency: string) {
  return formatMoneyRealtime(value, currency);
}

const knowledge: { keys: string[]; text: string; actions?: NonNullable<Message['actions']> }[] = [
  { keys: ['bisa jawab', 'bisa menjawab', 'siapa kamu', 'hycopilot', 'copilot', 'apa kamu'], text: 'Saya HyCopilot. Saya menjawab dari buku yang sedang terbuka dan dari panduan tiap menu. Di bawah jawaban ada tautan. Menekan tautan membuka halaman yang dimaksud.', actions: [{ label: 'Buku panduan', module: 'guide', submenu: 'sop' }, { label: 'Dashboard', module: 'dashboard' }] },
  { keys: ['double', 'debet', 'debit', 'kredit', 'berimbang', 'jurnal'], text: 'Setiap jurnal harus seimbang: jumlah debit sama dengan jumlah kredit. Jurnal pada tanggal di periode tertutup ditolak. Jurnal yang sudah masuk tidak diubah diam-diam; buat jurnal pembalik bila ada koreksi.', actions: [{ label: 'Journal', module: 'gl', submenu: 'gl-general' }, { label: 'Trial Balance', module: 'gl', submenu: 'gl-trial-balance' }] },
  { keys: ['template'], text: 'Journal Templates menyimpan pola akun. Menjalankannya membuat jurnal baru. Recurring Journal menjalankan jadwal sewa dan akrual, lalu menggeser tanggal berikutnya.', actions: [{ label: 'Journal Templates', module: 'gl', submenu: 'gl-template' }, { label: 'Recurring Journal', module: 'gl', submenu: 'gl-recurring' }] },
  { keys: ['aset', 'penyusutan', 'depresiasi', 'penghapusan'], text: 'Fixed Assets menyimpan harga perolehan, metode garis lurus atau saldo menurun, akumulasi, dan nilai buku. Tombol Susutkan membuat jurnal beban ke 6-5100 dan akumulasi ke 1-2900, dialokasikan ke divisi aset. Hapus buku mengeluarkan aset dari register.', actions: [{ label: 'Fixed Assets', module: 'gl', submenu: 'fa-register' }] },
  { keys: ['kurs', 'valas', 'forex', 'revaluasi'], text: 'Revaluasi menghitung selisih kurs USD atas pos terbuka dan menjurnalnya sekali ke piutang atau utang serta laba atau rugi selisih kurs. Menjalankan kurs yang sama lagi tidak membuat jurnal kedua.', actions: [{ label: 'AR Revaluation', module: 'ar', submenu: 'ar-forex' }, { label: 'AP Revaluation', module: 'ap', submenu: 'ap-forex' }] },
  { keys: ['nota', 'debit note', 'kredit'], text: 'Debit Note mengurangi utang tagihan pemasok dan menjurnalnya. Credit Note mengurangi piutang faktur penjualan dan menjurnalnya. Keduanya tidak hanya menambah baris contoh.', actions: [{ label: 'Debit Note', module: 'ap', submenu: 'ap-debit-note' }, { label: 'Credit Note', module: 'ar', submenu: 'ar-debit-note' }] },
  { keys: ['umur', 'aging'], text: 'AR Aging dan AP Aging mengelompokkan sisa tagihan menurut pelanggan atau pemasok dan umur jatuh tempo. Angkanya mengikuti sisa due_amount, bukan contoh tetap.', actions: [{ label: 'AR Aging', module: 'ar', submenu: 'ar-aging' }, { label: 'AP Aging', module: 'ap', submenu: 'ap-aging' }] },
  { keys: ['rekonsil', 'bank', 'kas'], text: 'Bank Reconciliation menampilkan mutasi akun 1-1200. Centang mutasi yang sudah ada di rekening koran. Selisih dihitung dari saldo koran, saldo buku, dan mutasi yang belum dicentang.', actions: [{ label: 'Bank Reconciliation', module: 'cb', submenu: 'cb-reconciliation' }, { label: 'Cash Movement', module: 'cb', submenu: 'cb-operational-pay' }] },
  { keys: ['tutup', 'periode', 'kunci'], text: 'Tombol Close period di bawah sidebar mengunci periode yang sedang dipilih. Jurnal yang tanggalnya jatuh di periode itu ditolak. Reopen period membuka kunci lagi.', actions: [{ label: 'Journal', module: 'gl', submenu: 'gl-general' }] },
  { keys: ['divisi', 'usd', 'mata uang', 'kurs laporan'], text: 'Buku pencatatan tetap IDR. Trial Balance punya filter divisi dan kolom mata uang laporan. Kurs laporan diubah di Settings, aturan bisnis.', actions: [{ label: 'Trial Balance', module: 'gl', submenu: 'gl-trial-balance' }, { label: 'Settings', module: 'settings' }] },
  { keys: ['faktur', 'invoice', 'piutang'], text: 'Sales Invoice mencatat penjualan dan menambah piutang. Terima Pembayaran mengurangi sisa dan menambah kas atau bank. Outstanding hanya menampilkan yang belum lunas.', actions: [{ label: 'Sales Invoice', module: 'ar', submenu: 'ar-invoices' }, { label: 'Receivables', module: 'ar', submenu: 'ar-outstanding' }] },
  { keys: ['tagihan', 'vendor', 'utang', 'hutang', 'bill'], text: 'Vendor Bill mencatat utang pemasok. Bayar Tagihan mengurangi sisa dan kas. Payables menampilkan tagihan yang masih terbuka.', actions: [{ label: 'Vendor Bill', module: 'ap', submenu: 'ap-invoices' }, { label: 'Payables', module: 'ap', submenu: 'ap-outstanding' }] },
  { keys: ['stok', 'produk', 'persediaan', 'jasa'], text: 'Stok barang dihitung dari faktur pembelian dikurangi faktur penjualan, ditambah penyesuaian beralasan. Jasa tidak punya stok. Penyesuaian stok tidak otomatis membuat jurnal.', actions: [{ label: 'Products', module: 'produk', submenu: 'produk-material' }, { label: 'Inventory', module: 'produk', submenu: 'produk-stok' }, { label: 'Services', module: 'produk', submenu: 'produk-jasa' }] },
  { keys: ['order', 'pembelian', 'penjualan'], text: 'Sales Orders dan Purchase Orders adalah dokumen pesanan. Faktur dan tagihan yang memindahkan uang dan stok.', actions: [{ label: 'Sales Orders', module: 'sales', submenu: 'so-orders' }, { label: 'Purchase Orders', module: 'procure', submenu: 'pr-orders' }] },
  { keys: ['pajak', 'ppn'], text: 'Tarif pajak ada di Settings, aturan bisnis. PPN dihitung dari dasar pengenaan, bukan dari jumlah yang sudah termasuk pajak.', actions: [{ label: 'Settings', module: 'settings' }] },
  { keys: ['lupa', 'sandi', 'password', 'kunci'], text: 'Lupa kata sandi meminta username dan kunci pemulihan. Super Admin menekan Atur ke default. Yang kembali ke bawaan hanya kata sandi, yaitu sama dengan username akun itu. Username, nama, dan peran tidak berubah, jadi banyak staf atau admin tetap terpisah.', actions: [{ label: 'Settings', module: 'settings' }, { label: 'Access Control', module: 'access' }] },
  { keys: ['peran', 'role', 'admin', 'staf', 'super'], text: 'Staf mengerjakan transaksi. Admin mengatur pajak dan modul. Super Admin mengelola akun dan tidak mengubah akun Developer. Logo hanya diubah Super Admin. Activity Log tidak mencatat Super Admin dan Developer.', actions: [{ label: 'Access Control', module: 'access' }, { label: 'Activity Log', module: 'audit' }] },
  { keys: ['whatsapp', 'email', 'notif'], text: 'WhatsApp di navbar membuka grup divisi. Email hanya untuk Admin, Super Admin, dan Developer. Lonceng menampilkan jatuh tempo dan permintaan reset kata sandi untuk Super Admin.', actions: [{ label: 'Dashboard', module: 'dashboard' }] },
  { keys: ['tema', 'gelap', 'light', 'logout', 'keluar', 'profil'], text: 'Akun, tema terang atau gelap, dan keluar ada di Settings. Periode fiskal ada di bawah sidebar.', actions: [{ label: 'Settings', module: 'settings' }] },
  { keys: ['panduan', 'sop', 'erd', 'bpmn', 'tombol'], text: 'Buku panduan menjelaskan tiap tombol menu, cara pakai, ERD tabel yang benar-benar dipakai, dan BPMN alur penjualan, kas, penyusutan, tutup periode, serta lupa kata sandi.', actions: [{ label: 'Panduan', module: 'guide', submenu: 'sop' }, { label: 'ERD', module: 'guide', submenu: 'erd' }, { label: 'BPMN', module: 'guide', submenu: 'bpmn' }] },
  { keys: ['ekspor', 'csv', 'excel'], text: 'Ekspor CSV memakai kutip dan pemisah koma agar kolom tidak pecah. Excel memakai header berwarna, garis tabel, dan batang grafik untuk kolom angka.', actions: [{ label: 'Trial Balance', module: 'gl', submenu: 'gl-trial-balance' }] },
  { keys: ['dashboard', 'grafik', 'zoom', 'penggaris'], text: 'Dashboard punya pilihan tanggal, bulan, dan tahun. Tab Pendapatan, Beban, Barang dan jasa, serta Tren bulanan mengubah semua grafik. Perkecil penggaris untuk melihat titik yang lebih rapat. Arahkan kursor untuk membaca angkanya.', actions: [{ label: 'Dashboard', module: 'dashboard' }] },
];

const emptyBooks = (): AssistantContext => ({
  periodName: 'periode terbuka',
  openInvoices: 0,
  invoiceDue: 0,
  billDue: 0,
  journals: 0,
  products: 0,
  cash: 0,
  currency: 'Rp',
  invoices: [],
  bills: [],
  journalRows: [],
  productRows: [],
  assetRows: [],
  accountRows: [],
});

function listDocs(rows: BookDoc[], currency: string) {
  if (!rows.length) return 'tidak ada';
  return rows.slice(0, 5).map((row) => `${row.number} ${row.party} sisa ${money(row.due, currency)} (${row.status})`).join('; ');
}

function answerErpQuestion(query: string, ctx: AssistantContext): { text: string; actions?: Message['actions'] } {
  const q = query.toLowerCase();
  const asksFigure = /berapa|sisa|total|daftar|siapa|terakhir|terbaru|outstanding|saldo|nilai|stok|ada/.test(q);
  const words = q.split(/[^a-z0-9]+/).filter((word) => word.length > 3);

  const namedInvoice = ctx.invoices.find((row) => q.includes(row.number.toLowerCase()));
  const namedBill = ctx.bills.find((row) => q.includes(row.number.toLowerCase()));
  const namedJournal = ctx.journalRows.find((row) => q.includes(row.number.toLowerCase()));
  const namedProduct = ctx.productRows.find((row) => q.includes(row.name.toLowerCase()) || q.includes(row.sku.toLowerCase()));
  const namedAsset = ctx.assetRows.find((row) => q.includes(row.code.toLowerCase()) || q.includes(row.name.toLowerCase()));
  const namedAccount = ctx.accountRows.find((row) => q.includes(row.code.toLowerCase()));

  if (namedInvoice) {
    return {
      text: `Faktur ${namedInvoice.number} untuk ${namedInvoice.party}, tanggal ${namedInvoice.date}, status ${namedInvoice.status}. Total ${money(namedInvoice.total, ctx.currency)}, sisa ${money(namedInvoice.due, ctx.currency)}. Angka ini dari buku saat ini, bukan dari halaman yang sedang terbuka.`,
      actions: [{ label: 'Sales Invoice', module: 'ar', submenu: 'ar-invoices' }],
    };
  }
  if (namedBill) {
    return {
      text: `Tagihan ${namedBill.number} dari ${namedBill.party}, tanggal ${namedBill.date}, status ${namedBill.status}. Total ${money(namedBill.total, ctx.currency)}, sisa ${money(namedBill.due, ctx.currency)}.`,
      actions: [{ label: 'Vendor Bill', module: 'ap', submenu: 'ap-invoices' }],
    };
  }
  if (namedJournal) {
    return {
      text: `Jurnal ${namedJournal.number} tanggal ${namedJournal.date}: ${namedJournal.description}. Nilai ${money(namedJournal.total, ctx.currency)}.`,
      actions: [{ label: 'Journal', module: 'gl', submenu: 'gl-general' }],
    };
  }
  if (namedProduct && (asksFigure || /produk|stok|harga|jasa|barang/.test(q))) {
    const stock = namedProduct.stock === null ? 'jasa, tanpa stok' : `stok ${namedProduct.stock}`;
    return {
      text: `${namedProduct.name} (${namedProduct.sku}) harga jual ${money(namedProduct.sell, ctx.currency)}, ${stock}. Stok dihitung dari faktur beli, faktur jual, dan penyesuaian.`,
      actions: [{ label: 'Products', module: 'produk', submenu: namedProduct.kind === 'SERVICE' ? 'produk-jasa' : 'produk-material' }],
    };
  }
  if (namedAsset) {
    return {
      text: `Aset ${namedAsset.code} ${namedAsset.name} berstatus ${namedAsset.status}. Nilai buku ${money(namedAsset.nbv, ctx.currency)}.`,
      actions: [{ label: 'Fixed Assets', module: 'gl', submenu: 'fa-register' }],
    };
  }
  if (namedAccount) {
    return {
      text: `Akun ${namedAccount.code} ${namedAccount.name} bersaldo ${money(namedAccount.balance, ctx.currency)} pada buku saat ini.`,
      actions: [{ label: 'Chart of Accounts', module: 'gl', submenu: 'gl-coa9' }],
    };
  }

  if (asksFigure && /piutang|faktur|invoice|pelanggan/.test(q)) {
    const party = ctx.invoices.find((row) => q.includes(row.party.toLowerCase()));
    const rows = party ? ctx.invoices.filter((row) => row.party === party.party && row.due > 0) : ctx.invoices.filter((row) => row.due > 0);
    const total = rows.reduce((sum, row) => sum + row.due, 0);
    return {
      text: party
        ? `Piutang ${party.party} tersisa ${money(total, ctx.currency)}. ${listDocs(rows, ctx.currency)}.`
        : `Piutang terbuka ${money(ctx.invoiceDue, ctx.currency)} dari ${ctx.openInvoices} faktur. ${listDocs(rows.sort((a, b) => b.due - a.due), ctx.currency)}.`,
      actions: [{ label: 'Receivables', module: 'ar', submenu: 'ar-outstanding' }],
    };
  }
  if (asksFigure && /utang|hutang|tagihan|bill|pemasok|vendor/.test(q)) {
    const party = ctx.bills.find((row) => q.includes(row.party.toLowerCase()));
    const rows = party ? ctx.bills.filter((row) => row.party === party.party && row.due > 0) : ctx.bills.filter((row) => row.due > 0);
    const total = rows.reduce((sum, row) => sum + row.due, 0);
    return {
      text: party
        ? `Utang ${party.party} tersisa ${money(total, ctx.currency)}. ${listDocs(rows, ctx.currency)}.`
        : `Utang terbuka ${money(total, ctx.currency)}. ${listDocs(rows.sort((a, b) => b.due - a.due), ctx.currency)}.`,
      actions: [{ label: 'Payables', module: 'ap', submenu: 'ap-outstanding' }],
    };
  }
  if (asksFigure && /kas|bank/.test(q)) {
    const rows = ctx.accountRows.filter((row) => row.code.startsWith('1-11') || row.code.startsWith('1-12'));
    const detail = rows.map((row) => `${row.code} ${row.name} ${money(row.balance, ctx.currency)}`).join('; ') || 'tidak ada saldo kas';
    return {
      text: `Kas dan bank ${money(ctx.cash, ctx.currency)}. ${detail}.`,
      actions: [{ label: 'Cash & Bank', module: 'cb', submenu: 'cb-transactions' }],
    };
  }
  if (asksFigure && /jurnal/.test(q)) {
    const latest = [...ctx.journalRows].sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number)).slice(0, 3);
    const detail = latest.map((row) => `${row.number} ${row.date} ${row.description}`).join('; ') || 'belum ada jurnal';
    return {
      text: `Jurnal tercatat ${ctx.journals}. Yang terbaru: ${detail}.`,
      actions: [{ label: 'Journal', module: 'gl', submenu: 'gl-general' }],
    };
  }
  if (asksFigure && /produk|stok|persediaan/.test(q)) {
    const goods = ctx.productRows.filter((row) => row.kind !== 'SERVICE').slice(0, 5);
    const detail = goods.map((row) => `${row.name} stok ${row.stock ?? 0}`).join('; ') || 'tidak ada barang';
    return {
      text: `Produk tercatat ${ctx.products}. ${detail}.`,
      actions: [{ label: 'Inventory', module: 'produk', submenu: 'produk-stok' }],
    };
  }
  if (asksFigure && /aset|penyusutan/.test(q)) {
    const active = ctx.assetRows.filter((row) => row.status === 'ACTIVE');
    const total = active.reduce((sum, row) => sum + row.nbv, 0);
    const detail = active.slice(0, 4).map((row) => `${row.code} ${money(row.nbv, ctx.currency)}`).join('; ') || 'tidak ada aset aktif';
    return {
      text: `Nilai buku aset aktif ${money(total, ctx.currency)}. ${detail}.`,
      actions: [{ label: 'Fixed Assets', module: 'gl', submenu: 'fa-register' }],
    };
  }
  if (/periode|period|fiskal/.test(q)) {
    return { text: `Periode yang sedang dipilih ${ctx.periodName}. Angka HyCopilot tetap diambil dari seluruh buku yang tersimpan, bukan hanya dari halaman ini.` };
  }

  const ranked = knowledge
    .map((item) => ({ item, score: item.keys.filter((key) => q.includes(key)).length }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
  if (ranked[0]) return { text: ranked[0].item.text, actions: ranked[0].item.actions };

  const close = knowledge
    .map((item) => ({
      item,
      score: item.keys.filter((key) => words.some((word) => word.includes(key) || key.includes(word))).length,
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  if (close.length) {
    const hints = close.map((row) => row.item.actions?.[0]?.label || row.item.keys[0]);
    return {
      text: `Saya tidak paham maksud pertanyaan itu. Apakah yang Anda maksud: ${hints.join(', ')}?`,
      actions: close.flatMap((row) => row.item.actions || []).slice(0, 3),
    };
  }
  return {
    text: 'Saya tidak paham maksud pertanyaan itu. Saya membaca buku yang tersimpan: jurnal, faktur, tagihan, kas, produk, dan aset, plus cara memakai menu. Sebut nomor dokumen atau salah satu topik itu.',
  };
}

export const ErpAssistantBot: React.FC<ErpAssistantBotProps> = ({ onNavigate, context }) => {
  const ctx = context || emptyBooks();
  const [isOpen, setIsOpen] = useState(false);
  const [inputVal, setInputVal] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'm-1',
      sender: 'bot',
      text: 'HyCopilot membaca buku yang tersimpan, dari halaman mana pun. Tanyakan sisa piutang, nomor faktur, jurnal terakhir, stok, atau cara pakai menu.',
      timestamp: 'Baru saja',
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const quickPrompts = [
    { q: 'Bagaimana cara menggunakan Template Jurnal?', key: 'template' },
    { q: 'Jelaskan aturan double-entry D = K', key: 'double_entry' },
    { q: 'Di mana melihat Visual BPMN & ERD?', key: 'bpmn_erd' },
    { q: 'Cara rekonsiliasi Kas & Bank', key: 'cashbank' },
  ];

  const handleSendMessage = (textToSend?: string) => {
    const query = (textToSend || inputVal).trim();
    if (!query) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputVal('');

    // System contextual response generator
    setTimeout(() => {
      const reply = answerErpQuestion(query, ctx);
      setMessages((prev) => [...prev, {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: reply.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        actions: reply.actions,
      }]);
    }, 350);
  };

  return (
    <>
      {!isOpen && (
      <div className="fixed bottom-6 right-6 z-[60]">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="relative group p-3.5 rounded-2xl glass-apple-active hover:scale-105 active:scale-95 transition-all shadow-xl flex items-center gap-2.5 cursor-pointer text-white"
          title="HyCopilot"
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-xs font-bold hidden sm:inline tracking-wide">
            HyCopilot
          </span>
        </button>
      </div>
      )}

      {isOpen && createPortal(
        <aside
          className="copilot-panel fixed z-[90] bottom-6 right-6 w-[min(380px,calc(100vw-2rem))] h-[min(520px,calc(100vh-3rem))] rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden bg-white"
        >
          {/* Header */}
          <div className="p-4 border-b border-white/80 bg-white/40 backdrop-blur-md flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow-md">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <span>HyCopilot</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                </h4>
                <p className="text-[10px] text-slate-500">Tanya jurnal, faktur, pajak, dan persediaan</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-xl hover:bg-slate-200/60 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 min-h-0 p-4 overflow-y-auto space-y-3.5 text-xs bg-slate-50">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-2.5 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.sender === 'bot' && (
                  <div className="w-7 h-7 rounded-lg bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                )}

                <div className={`max-w-[80%] space-y-2 ${m.sender === 'user' ? 'text-right' : 'text-left'}`}>
                  <div
                    className={`p-3 rounded-2xl leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-gradient-to-tr from-emerald-600 to-teal-500 text-white rounded-br-none shadow-sm'
                        : 'bg-white/85 border border-white text-slate-800 rounded-bl-none shadow-xs'
                    }`}
                  >
                    {m.text}
                  </div>

                  {m.actions?.map((action) => (
                    <button
                      key={action.label}
                      type="button"
                      onClick={() => {
                        onNavigate(action.module, action.submenu);
                        setIsOpen(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold cursor-pointer transition-all shadow-2xs mr-1"
                    >
                      <span>{action.label}</span>
                      <ArrowRight className="w-3 h-3 text-emerald-600" />
                    </button>
                  ))}

                  <span className="text-[9px] text-slate-400 block px-1">{m.timestamp}</span>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts Chips */}
          <div className="px-3 py-2 border-t border-white/60 bg-white/20 overflow-x-auto scrollbar-none flex gap-1.5">
            {quickPrompts.map((qp, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendMessage(qp.q)}
                className="px-2.5 py-1 rounded-xl bg-white/80 hover:bg-white border border-white text-slate-600 hover:text-emerald-700 text-[10px] font-medium whitespace-nowrap cursor-pointer transition-colors shadow-2xs shrink-0"
              >
                {qp.q}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 border-t border-white/80 bg-white/50 backdrop-blur-md flex items-center gap-2"
          >
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Tanyakan jurnal, faktur, atau pajak..."
              className="flex-1 text-xs px-3.5 py-2 rounded-xl bg-white border border-slate-200/80 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={!inputVal.trim()}
              className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white cursor-pointer transition-all shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </aside>,
        document.body,
      )}
    </>
  );
};
