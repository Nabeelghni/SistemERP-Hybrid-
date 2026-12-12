import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  ArrowRight,
  Bot,
  User,
  Compass,
  FileText,
  DollarSign,
  TrendingUp,
  Layers,
  ShieldCheck,
  Minimize2,
  Maximize2,
  RefreshCw,
} from 'lucide-react';
import { MainNavModule } from '../../types/idurarErp';

interface DirectAction {
  label: string;
  module: MainNavModule;
  submenuId?: string;
}

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  timestamp: string;
  actions?: DirectAction[];
}

interface HybridAssistantBotProps {
  onNavigate: (module: MainNavModule, submenuId?: string) => void;
  currencySymbol?: string;
  companyName?: string;
}

export const HybridAssistantBot: React.FC<HybridAssistantBotProps> = ({
  onNavigate,
  currencySymbol = 'Rp',
  companyName = 'PT HYBRID ENTERPRISE NUSANTARA',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: `Halo! Saya **HYBRID Copilot**, asisten cerdas sistem ERP ${companyName}. Saya siap membantu memandu Anda ke modul mana pun, menjelaskan pencatatan akuntansi double-entry, atau membuka diagram ERD & BPMN.`,
      timestamp: 'Baru saja',
      actions: [
        { label: 'Buka Dashboard BI', module: 'dashboard', submenuId: 'overview' },
        { label: 'Buku Panduan & ERD', module: 'guide', submenuId: 'guide-erd' },
        { label: 'General Ledger (Buku Besar)', module: 'gl', submenuId: 'gl-general' },
      ],
    },
  ]);

  const quickPrompts = [
    'Buka Laporan Laba Rugi',
    'Tampilkan Diagram ERD Database',
    'Bagaimana alur Pengadaan (PR ke PO)?',
    'Cek Hutang Vendor & Aging',
    'Perbedaan Unit Material vs Jasa',
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Intelligent Knowledge Engine & Router
  const generateAssistantResponse = (query: string): { reply: string; actions?: DirectAction[] } => {
    const q = query.toLowerCase().trim();

    if (q.includes('erd') || q.includes('database') || q.includes('tabel') || q.includes('skema') || q.includes('relasi')) {
      return {
        reply: `Sistem HYBRID ERP dibangun dengan arsitektur relasional 1 PT terstruktur: Tabel Akun CoA, Jurnal Umum, Faktur Penjualan (Invoices), Tagihan Pembelian (Bills), PO/PR, dan Kas Bank. Anda dapat melihat visualisasi skema entitas relasi lengkap pada modul Buku Panduan.`,
        actions: [
          { label: 'Buka Diagram ERD Interaktif', module: 'guide', submenuId: 'guide-erd' },
          { label: 'Buka Generator SQL Dump 1 PT', module: 'database', submenuId: 'db-sql-dump' },
        ],
      };
    }

    if (q.includes('bpmn') || q.includes('alur') || q.includes('flow') || q.includes('proses')) {
      return {
        reply: `Alur proses bisnis (BPMN) di sistem ini meliputi:
1. **Pengadaan**: PR diajukan -> Approval -> PO diterbitkan -> Penerimaan Barang/Jasa -> Terima Faktur (Bill) -> Pembayaran Kas/Bank.
2. **Penjualan**: Quotation -> Sales Order (SO) -> Delivery Order (DO) -> Faktur AR -> Penerimaan Kas Pelunasan.
3. **Akuntansi**: Setiap aksi transaksi otomatis menghasilkan jurnal penyeimbang Debit = Kredit di Buku Besar.`,
        actions: [
          { label: 'Buka Diagram Alur BPMN', module: 'guide', submenuId: 'guide-bpmn' },
          { label: 'Buka Modul Procurement', module: 'procure', submenuId: 'pr-requisition' },
        ],
      };
    }

    if (q.includes('laba') || q.includes('rugi') || q.includes('income') || q.includes('profit')) {
      return {
        reply: `Laporan Laba Rugi (Income Statement) mengkalkulasi Pendapatan Operasional dikurangi Harga Pokok Penjualan (HPP/COGS) untuk menghasilkan Laba Kotor, kemudian dikurangi Beban Operasional untuk menghasilkan Laba Bersih.`,
        actions: [
          { label: 'Buka Laporan Laba Rugi', module: 'gl', submenuId: 'gl-income-statement' },
          { label: 'Lihat Neraca Saldo (Trial Balance)', module: 'gl', submenuId: 'gl-trial-balance' },
        ],
      };
    }

    if (q.includes('neraca') || q.includes('balance sheet') || q.includes('aktiva') || q.includes('pasiva')) {
      return {
        reply: `Neraca (Balance Sheet) merangkum posisi keuangan: Aset = Liabilitas + Ekuitas. Seluruh transaksi di HYBRID ERP dijamin seimbang (Double-Entry Balanced).`,
        actions: [
          { label: 'Buka Neraca Keuangan', module: 'gl', submenuId: 'gl-balance-sheet' },
          { label: 'Buku Besar CoA', module: 'gl', submenuId: 'gl-ledger' },
        ],
      };
    }

    if (q.includes('material') || q.includes('jasa') || q.includes('entitas') || q.includes('unit bisnis')) {
      return {
        reply: `Perusahaan memiliki 2 unit bisnis inti:
- **Material**: Penjualan barang fisik, drum bahan kimia pestisida, dan sparepart mesin.
- **Jasa**: Layanan rekayasa teknis, pekerjaan kalibrasi, fumigasi, dan perawatan turbin.
Pada Dashboard BI, Anda dapat beralih filter antara Material, Jasa, atau Semua Entitas untuk melihat Top 5 & Bottom 5 performa item.`,
        actions: [
          { label: 'Buka Analitik Material vs Jasa', module: 'dashboard', submenuId: 'material-jasa' },
          { label: 'Buka Modul Sales B2B', module: 'sales', submenuId: 'so-orders' },
        ],
      };
    }

    if (q.includes('hutang') || q.includes('ap') || q.includes('payable') || q.includes('vendor') || q.includes('tagihan')) {
      return {
        reply: `Modul Account Payable (Hutang Pemasok) mengelola faktur tagihan masuk dari vendor, jadwal jatuh tempo, matriks umur hutang (Aging AP), dan nota debit pengurangan tagihan.`,
        actions: [
          { label: 'Buka Tagihan Pemasok (Bills)', module: 'ap', submenuId: 'ap-invoices' },
          { label: 'Laporan Umur Hutang (Aging)', module: 'ap', submenuId: 'ap-aging' },
          { label: 'Nota Debit A/P', module: 'ap', submenuId: 'ap-debit-note' },
        ],
      };
    }

    if (q.includes('piutang') || q.includes('ar') || q.includes('receivable') || q.includes('pelanggan') || q.includes('klien') || q.includes('overdue')) {
      return {
        reply: `Modul Account Receivable (Piutang Pelanggan) mengelola faktur penjualan yang belum lunas, nota kredit penyesuaian, revaluasi valas, dan penerimaan pelunasan pembayaran.`,
        actions: [
          { label: 'Buka Faktur Penjualan (Invoices)', module: 'ar', submenuId: 'ar-invoices' },
          { label: 'Laporan Umur Piutang (Aging)', module: 'ar', submenuId: 'ar-aging' },
          { label: 'Piutang Belum Tertagih', module: 'ar', submenuId: 'ar-outstanding' },
        ],
      };
    }

    if (q.includes('kas') || q.includes('bank') || q.includes('reconcile') || q.includes('rekonsiliasi') || q.includes('cashflow')) {
      return {
        reply: `Modul Kas & Bank mencatat seluruh mutasi kas operasional, petty cash, voucher kas masuk/keluar, kas di muka (advance), dan rekonsiliasi saldo buku vs rekening koran bank.`,
        actions: [
          { label: 'Buka Modul Kas & Bank', module: 'cb', submenuId: 'cb-operational-pay' },
          { label: 'Grafik Arus Kas & Likuiditas', module: 'cb', submenuId: 'cb-reconciliation' },
        ],
      };
    }

    if (q.includes('panduan') || q.includes('guide') || q.includes('manual') || q.includes('bantuan') || q.includes('help')) {
      return {
        reply: `Buku Panduan HYBRID ERP menyajikan dokumentasi lengkap penggunaan sistem per modul, prinsip double-entry, diagram ERD, flowchart BPMN, serta panduan ekspor data dalam opsi Bahasa Indonesia & English.`,
        actions: [
          { label: 'Buka Buku Panduan Sistem', module: 'guide', submenuId: 'guide-overview' },
          { label: 'Lihat ERD & BPMN', module: 'guide', submenuId: 'guide-erd' },
        ],
      };
    }

    // Default Fallback
    return {
      reply: `Saya memahami pertanyaan Anda terkait "${query}". Anda dapat mengakses modul terkait di bawah ini atau menanyakan topik spesifik seperti Jurnal Umum, Aging Piutang, Alur PO, Diagram ERD, atau Komparasi Material vs Jasa.`,
      actions: [
        { label: 'Buka Dashboard Utama', module: 'dashboard', submenuId: 'overview' },
        { label: 'Buku Panduan & Dokumentasi', module: 'guide', submenuId: 'guide-overview' },
      ],
    };
  };

  const handleSendMessage = (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim()) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    // Simulate intelligent response time
    setTimeout(() => {
      const response = generateAssistantResponse(text);
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: response.reply,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        actions: response.actions,
      };
      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
    }, 450);
  };

  const handleActionClick = (action: DirectAction) => {
    onNavigate(action.module, action.submenuId);
  };

  return (
    <>
      {/* Floating Trigger Launcher Button */}
      <div className="fixed bottom-6 right-6 z-50">
        {!isOpen && (
          <button
            onClick={() => setIsOpen(true)}
            className="group relative flex items-center gap-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-[#FF5B22] via-[#F95724] to-[#FFA07A] text-white shadow-xl shadow-orange-500/35 hover:shadow-orange-500/50 hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer"
            title="Buka HYBRID AI Assistant"
          >
            {/* Animated Ambient Glow Ring */}
            <span className="absolute -inset-1 rounded-full bg-orange-400 opacity-40 blur-md group-hover:opacity-75 transition-opacity pointer-events-none animate-pulse" />

            <div className="relative flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-white animate-spin-slow" />
              <span className="font-bold text-xs tracking-wide font-sans">HYBRID Copilot</span>
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-ping" />
            </div>
          </button>
        )}
      </div>

      {/* Expandable Glassmorphic Assistant Dialog */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[92vw] sm:w-[420px] h-[580px] max-h-[85vh] rounded-3xl glass-panel border border-white/90 shadow-[0_20px_50px_rgba(15,23,42,0.12)] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200 text-zinc-900">
          {/* Header */}
          <div className="p-4 bg-white/60 border-b border-zinc-200/60 text-zinc-900 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-[#FF5B22] to-[#FFA07A] flex items-center justify-center text-white shadow-md shadow-orange-500/25">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-sm text-zinc-900">HYBRID Copilot</h3>
                  <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Online
                  </span>
                </div>
                <p className="text-[10px] text-zinc-500">Asisten & Navigator ERP {companyName}</p>
              </div>
            </div>

            <div className="flex items-center gap-1 text-zinc-400">
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-xl hover:bg-zinc-100 hover:text-zinc-700 transition-colors cursor-pointer"
                title="Tutup Asisten"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Questions Pills in Glass */}
          <div className="px-3 py-2 bg-zinc-50/80 border-b border-zinc-200/60 overflow-x-auto scrollbar-none flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider shrink-0 pl-1">
              Topik Cepat:
            </span>
            {quickPrompts.map((qp, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(qp)}
                className="px-2.5 py-1 rounded-xl text-[11px] font-medium bg-white hover:bg-orange-50 text-zinc-600 hover:text-[#FF5B22] border border-zinc-200/80 whitespace-nowrap transition-colors shrink-0 cursor-pointer shadow-2xs"
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Messages Feed */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs font-sans">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'bot' && (
                  <div className="w-7 h-7 rounded-xl bg-orange-100 text-[#FF5B22] border border-orange-200 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl p-3.5 space-y-2.5 ${
                    msg.sender === 'user'
                      ? 'bg-[#FF5B22] text-white rounded-br-xs shadow-xs'
                      : 'bg-white/85 text-zinc-800 rounded-bl-xs border border-zinc-200/80 shadow-2xs'
                  }`}
                >
                  <p className="whitespace-pre-line leading-relaxed text-[12px]">{msg.text}</p>

                  {/* Direct User Navigation Action Buttons */}
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="pt-2 border-t border-zinc-200/60 space-y-1.5">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-[#FF5B22] block">
                        Aksi Navigasi Langsung:
                      </span>
                      <div className="flex flex-col gap-1">
                        {msg.actions.map((act, actIdx) => (
                          <button
                            key={actIdx}
                            onClick={() => handleActionClick(act)}
                            className="w-full text-left px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#FF5B22] text-zinc-800 hover:text-white font-semibold text-[11px] border border-zinc-200 hover:border-orange-500 transition-all flex items-center justify-between group cursor-pointer shadow-2xs"
                          >
                            <span className="truncate">{act.label}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#FF5B22] group-hover:text-white transition-colors shrink-0 ml-1" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <span
                    className={`block text-[9px] ${
                      msg.sender === 'user' ? 'text-orange-100 text-right' : 'text-zinc-400'
                    }`}
                  >
                    {msg.timestamp}
                  </span>
                </div>

                {msg.sender === 'user' && (
                  <div className="w-7 h-7 rounded-xl bg-orange-500 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="flex gap-2 items-center text-zinc-500 text-xs pl-9">
                <span className="w-2 h-2 rounded-full bg-[#FF5B22] animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-[#FF5B22] animate-bounce [animation-delay:0.2s]" />
                <span className="w-2 h-2 rounded-full bg-[#FF5B22] animate-bounce [animation-delay:0.4s]" />
                <span className="text-[11px] ml-1 text-orange-600 font-medium">HYBRID Copilot sedang menganalisis sistem...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 bg-white/70 border-t border-zinc-200/60 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Tanya sistem atau minta arahkan modul..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-zinc-200/80 text-xs text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-[#FF5B22] transition-all shadow-2xs"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isTyping}
              className="p-2.5 rounded-xl bg-[#FF5B22] hover:bg-[#e04e1c] disabled:opacity-50 text-white transition-all shadow-xs cursor-pointer shrink-0"
              title="Kirim Pesan"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
