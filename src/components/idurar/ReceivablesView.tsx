import React, { useState } from 'react';
import {
  ArrowDownLeft,
  Plus,
  AlertCircle,
  Calendar,
  Building2,
  DollarSign,
  Eye,
  CreditCard,
  Coins,
  RotateCcw,
  ShieldCheck,
  FileText,
} from 'lucide-react';
import { SalesInvoice, Partner, AgingBucket, BusinessUnit, FxOpenItem, CatalogProduct } from '../../types/idurarErp';
import { ProductPicker } from '../erp/ProductPicker';
import { ExportDropdown } from '../hybrid/ExportDropdown';
import { ExportColumn } from '../../utils/exportUtils';
import { formatMoneyRealtime } from '../../utils/currencyUtils';
import { todayIso } from '../../utils/dateUtils';
import { PartnerStatement } from './PartnerStatement';
import { CancelDocModal } from './CancelDocModal';
import { InvoiceForm } from './InvoiceForm';
import { NoteModal } from './NoteModal';
import { ListView, StatusBadge, statusLabel, downloadCsv } from '../erp/ListView';
import { CashBankTransaction, JournalEntry } from '../../types/idurarErp';

interface ReceivablesViewProps {
  activeSubmenu?: string;
  products?: CatalogProduct[];
  invoices: SalesInvoice[];
  partners: Partner[];
  agingAR: AgingBucket;
  currencySymbol: string;
  onCreateInvoice: (payload: {
    client_id: string;
    client_name?: string;
    so_ref?: string;
    date: string;
    due_date: string;
    items: { name: string; sku: string; qty: number; unit_price: number; bu: BusinessUnit }[];
    notes?: string;
  }) => void;
  onReceivePayment: (invoiceId: string, amount: number, paymentAccount: string, paymentDate?: string) => { ok: boolean; error?: string };
  fxItems?: FxOpenItem[];
  onPostCreditNote?: (invoiceId: string, amount: number, reason: string) => { ok: boolean; error?: string };
  cashBankTxs?: CashBankTransaction[];
  journals?: JournalEntry[];
  onCancelInvoice?: (invoiceId: string, reason: string, date: string) => { ok: boolean; error?: string };
  onRevalueFx?: (side: 'AP' | 'AR', rate: number, date: string) => { ok: boolean; error?: string };
  reportDate?: string; // aging and revaluation date: end of the active period, or today while it is open
}

export const ReceivablesView: React.FC<ReceivablesViewProps> = ({
  activeSubmenu = 'ar-invoices',
  products = [],
  invoices,
  partners,
  agingAR,
  currencySymbol,
  onCreateInvoice,
  onReceivePayment,
  fxItems = [],
  onPostCreditNote,
  cashBankTxs = [],
  journals = [],
  onCancelInvoice,
  onRevalueFx,
  reportDate = todayIso(),
}) => {
  const [cancelDoc, setCancelDoc] = useState<SalesInvoice | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const openInvoice = invoices.find((i) => i.id === openId) || null;
  const canCancel = (inv: SalesInvoice) => inv.status !== 'CANCELLED' && inv.paid_amount === 0 && Math.abs(inv.due_amount - inv.total) < 0.005;
  const fmt = (v: number) => formatMoneyRealtime(v, currencySymbol);
  const [showAddModal, setShowAddModal] = useState(false);
  const [paymentModalInvoice, setPaymentModalInvoice] = useState<SalesInvoice | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payAccount, setPayAccount] = useState<string>('1-1200');
  const [payDate, setPayDate] = useState(() => todayIso());
  const [selectedClientForStatement, setSelectedClientForStatement] = useState<string>(
    partners.find((p) => p.type === 'CUSTOMER')?.id || 'p-1'
  );

  // New Invoice Form State
  const [clientId, setClientId] = useState<string>(partners[0]?.id || '');
  const [invDate, setInvDate] = useState(() => todayIso());
  const [invDueDate, setInvDueDate] = useState(() => todayIso(30));
  const [invItems, setInvItems] = useState([
    { name: '', sku: '', qty: 1, unit_price: 0, bu: 'SERVICE' as BusinessUnit },
  ]);

  // Credit notes are read from the ledger: every posted 'Nota kredit piutang' journal.
  const [noteOpen, setNoteOpen] = useState(false);
  const creditNotes = journals
    .filter((j) => j.description.startsWith('Nota kredit piutang '))
    .map((j) => ({
      id: j.id,
      number: j.journal_number,
      client_name: invoices.find((i) => i.number === j.source_ref)?.client_name || '-',
      invoice_ref: j.source_ref || '-',
      date: j.date,
      reason: j.description.split(': ').slice(1).join(': '),
      amount: j.lines.find((l) => l.account_code === '1-1300')?.credit || 0,
      status: j.is_reversed ? 'DIBALIK' : 'DIPOSTING',
    }));

  const [fxRate, setFxRate] = useState(16150);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const forexReceivables = fxItems.filter((item) => item.side === 'AR').map((item) => ({
    id: item.id,
    invoice_no: item.number,
    client: item.partner,
    currency: item.currency,
    original_amount: item.foreignAmount,
    book_rate: item.bookRate,
    current_bi_rate: item.currency === 'USD' ? fxRate : item.bookRate,
    unrealized_gain: Math.round(item.foreignAmount * ((item.currency === 'USD' ? fxRate : item.bookRate) - item.bookRate)),
  }));


  const handleOpenReceive = (inv: SalesInvoice) => {
    setFormError(null);
    setPaymentModalInvoice(inv);
    setPayAmount(inv.due_amount);
  };

  const handleConfirmReceive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalInvoice) return;
    const result = onReceivePayment(paymentModalInvoice.id, payAmount, payAccount, payDate);
    if (!result.ok) {
      setFormError(result.error || 'Pembayaran gagal dicatat.');
      return;
    }
    setPaymentModalInvoice(null);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const partner = partners.find((p) => p.id === clientId);
    if (!partner) {
      setFormError('Pelanggan wajib dipilih.');
      return;
    }
    if (invItems.some((it) => !it.name.trim() || !it.sku.trim())) {
      setFormError('Pilih produk dari katalog, atau isi nama dan SKU item baru.');
      return;
    }
    try {
      onCreateInvoice({
        client_id: clientId,
        client_name: partner.name,
        date: invDate,
        due_date: invDueDate,
        items: invItems.map((it) => ({ ...it, name: it.name.trim(), sku: it.sku.trim() })),
      });
    } catch (err) {
      setFormError((err as Error).message);
      return;
    }
    setShowAddModal(false);
  };

  const invExportColumns: ExportColumn<SalesInvoice>[] = [
    { header: 'No. Faktur AR', key: 'number' },
    { header: 'Klien / Pelanggan', key: 'client_name' },
    { header: 'Ref SO', key: 'so_ref' },
    { header: 'Tgl Faktur', key: 'date' },
    { header: 'Jatuh Tempo', key: 'due_date' },
    { header: 'Status', key: 'status' },
    {
      header: 'Total Nilai',
      key: 'total',
      format: (val) => fmt(Number(val)),
    },
    {
      header: 'Diterima',
      key: 'paid_amount',
      format: (val) => fmt(Number(val)),
    },
    {
      header: 'Sisa Piutang',
      key: 'due_amount',
      format: (val) => fmt(Number(val)),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {openInvoice ? (
        <InvoiceForm
          invoice={openInvoice}
          kind="sale"
          journals={journals}
          cashRows={cashBankTxs}
          fmt={fmt}
          onBack={() => setOpenId(null)}
          onReceive={openInvoice.status !== 'CANCELLED' && openInvoice.due_amount > 0 ? () => handleOpenReceive(openInvoice) : undefined}
          onCancel={onCancelInvoice && canCancel(openInvoice) ? () => setCancelDoc(openInvoice) : undefined}
        />
      ) : (
      <>
      {/* Sleek Minimalist Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-200/60">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200/60">
              Account Receivable
            </span>
            <h2 className="text-xl font-bold tracking-tight text-zinc-900">
              Piutang Usaha & Pelanggan (A/R)
            </h2>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Faktur penjualan, penerimaan pelunasan, nota kredit, dan pemantauan umur tagihan
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportDropdown
            filename="Laporan_Piutang_AR_HYBRID"
            title="Laporan Piutang Usaha & Pelanggan (A/R)"
            columns={invExportColumns}
            data={invoices}
          />

          <button
            onClick={() => { setFormError(null); setShowAddModal(true); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Terbitkan Faktur Baru</span>
          </button>
        </div>
      </div>

      {/* Aging AR Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <span className="text-[10px] font-semibold uppercase text-zinc-400">Belum Jatuh Tempo</span>
          <p className="text-sm md:text-base font-bold text-zinc-900 font-mono mt-1">
            {fmt(agingAR.current)}
          </p>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <span className="text-[10px] font-semibold uppercase text-amber-500">1 - 30 Hari</span>
          <p className="text-sm md:text-base font-bold text-zinc-900 font-mono mt-1">
            {fmt(agingAR.days30)}
          </p>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <span className="text-[10px] font-semibold uppercase text-amber-600">31 - 60 Hari</span>
          <p className="text-sm md:text-base font-bold text-zinc-900 font-mono mt-1">
            {fmt(agingAR.days60)}
          </p>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <span className="text-[10px] font-semibold uppercase text-rose-500">61 - 90 Hari</span>
          <p className="text-sm md:text-base font-bold text-zinc-900 font-mono mt-1">
            {fmt(agingAR.days90)}
          </p>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-zinc-200/80 shadow-xs">
          <span className="text-[10px] font-semibold uppercase text-rose-600">&gt; 90 Hari</span>
          <p className="text-sm md:text-base font-bold text-zinc-900 font-mono mt-1">
            {fmt(agingAR.days90Plus)}
          </p>
        </div>
      </div>

      {/* VIEW SUB-MENU: A/R DEBIT NOTE / CREDIT NOTE */}
      {activeSubmenu === 'ar-debit-note' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Nota Kredit / Nota Penyesuaian A/R</h3>
              <p className="text-xs text-zinc-400">Pengurangan piutang pelanggan untuk retur jasa, diskon khusus, atau kompensasi klaim</p>
              {actionMessage && <p className="text-xs font-semibold text-slate-700 mt-1">{actionMessage}</p>}
            </div>
            <button
              onClick={() => setNoteOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Buat Nota Penyesuaian</span>
            </button>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-2.5 px-3">No. Nota</th>
                <th className="py-2.5 px-3">Pelanggan</th>
                <th className="py-2.5 px-3">Ref Faktur Asal</th>
                <th className="py-2.5 px-3">Alasan Koreksi</th>
                <th className="py-2.5 px-3 text-right">Nilai Koreksi</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 font-mono">
              {creditNotes.map((cn) => (
                <tr key={cn.id} className="hover:bg-zinc-50">
                  <td className="py-2.5 px-3 font-bold text-emerald-700">{cn.number}</td>
                  <td className="py-2.5 px-3 font-sans font-semibold text-zinc-800">{cn.client_name}</td>
                  <td className="py-2.5 px-3 text-zinc-500">{cn.invoice_ref}</td>
                  <td className="py-2.5 px-3 font-sans text-zinc-600">{cn.reason}</td>
                  <td className="py-2.5 px-3 text-right font-bold text-rose-600">
                    -{fmt(cn.amount)}
                  </td>
                  <td className="py-2.5 px-3 text-center font-sans">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                      {cn.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* VIEW SUB-MENU: STATEMENT OF ACCOUNT (Pelanggan) */}
      {activeSubmenu === 'ar-statement' && (
        <PartnerStatement
          title="Rekening pelanggan"
          subtitle="Faktur, pelunasan, dan sisa piutang per pelanggan"
          partnerLabel="Pelanggan"
          chargeLabel="Ditagih"
          settleLabel="Diterima"
          partners={partners.filter((p) => p.type === 'CUSTOMER')}
          selectedId={selectedClientForStatement}
          onSelect={setSelectedClientForStatement}
          docs={invoices.filter((i) => i.client_id === selectedClientForStatement && i.status !== 'CANCELLED')}
          cashRows={cashBankTxs.filter((tx) => tx.type === 'IN')}
          fmt={fmt}
        />
      )}

      {/* VIEW SUB-MENU: AGING ANALYSIS SCHEDULE (Matrix Table) */}
      {activeSubmenu === 'ar-aging' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs p-5 space-y-4">
          <div className="pb-3 border-b border-zinc-100">
            <h3 className="text-sm font-bold text-zinc-900">Jadwal Umur Piutang Pelanggan (A/R Aging Schedule Matrix)</h3>
            <p className="text-xs text-zinc-400">Analisis kolektibilitas dan batas kredit piutang per klien</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px] font-sans">
                <tr>
                  <th className="py-3 px-4">Nama Pelanggan</th>
                  <th className="py-3 px-4 text-right">Belum Tempo</th>
                  <th className="py-3 px-4 text-right">1-30 Hari</th>
                  <th className="py-3 px-4 text-right">31-60 Hari</th>
                  <th className="py-3 px-4 text-right">61-90 Hari</th>
                  <th className="py-3 px-4 text-right">&gt; 90 Hari</th>
                  <th className="py-3 px-4 text-right">Total Piutang</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {Array.from(invoices.filter((item) => item.due_amount > 0).reduce((map, item) => {
                  const row = map.get(item.client_name) || { current: 0, d30: 0, d60: 0, d90: 0, d90p: 0 };
                  const diff = Math.floor((new Date(reportDate).getTime() - new Date(item.due_date).getTime()) / 86400000);
                  if (diff <= 0) row.current += item.due_amount;
                  else if (diff <= 30) row.d30 += item.due_amount;
                  else if (diff <= 60) row.d60 += item.due_amount;
                  else if (diff <= 90) row.d90 += item.due_amount;
                  else row.d90p += item.due_amount;
                  map.set(item.client_name, row);
                  return map;
                }, new Map<string, { current: number; d30: number; d60: number; d90: number; d90p: number }>())).map(([name, row]) => (
                  <tr key={name} className="hover:bg-zinc-50">
                    <td className="py-3 px-4 font-sans font-bold text-zinc-900">{name}</td>
                    <td className="py-3 px-4 text-right">{fmt(row.current)}</td>
                    <td className="py-3 px-4 text-right">{fmt(row.d30)}</td>
                    <td className="py-3 px-4 text-right">{fmt(row.d60)}</td>
                    <td className="py-3 px-4 text-right">{fmt(row.d90)}</td>
                    <td className="py-3 px-4 text-right">{fmt(row.d90p)}</td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-600">{fmt(row.current + row.d30 + row.d60 + row.d90 + row.d90p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW SUB-MENU: AUTO FOREX A/R REVALUATION */}
      {activeSubmenu === 'ar-forex' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Revaluasi Otomatis Piutang Valuta Asing (Auto Forex A/R)</h3>
              <p className="text-xs text-zinc-400">Selisih kurs USD dibukukan sekali ke piutang dan akun laba atau rugi kurs.</p>
              {actionMessage && <p className="text-xs font-semibold text-slate-700 mt-1">{actionMessage}</p>}
            </div>
            <label className="text-[11px] font-bold text-slate-600">Kurs USD
              <input type="number" value={fxRate} onChange={(event) => setFxRate(Number(event.target.value))} className="mt-1 w-28 rounded-xl border border-slate-200 px-2 py-1.5 text-xs" />
            </label>
            <button
              onClick={() => {
                try {
                  const result = onRevalueFx?.('AR', fxRate, reportDate);
                  setActionMessage(result?.ok ? 'Jurnal revaluasi piutang USD masuk ke 1-1300, 7-1100, dan 8-1100.' : result?.error || 'Revaluasi ditolak.');
                } catch (error) {
                  setActionMessage(error instanceof Error ? error.message : 'Revaluasi ditolak.');
                }
              }}
              className="px-3 py-1.5 rounded-xl bg-[#FF5B22] hover:bg-[#e04e1c] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Hitung Ulang Kurs Tengah BI</span>
            </button>
          </div>

          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-zinc-50 text-zinc-500 uppercase tracking-wider text-[10px] font-sans">
              <tr>
                <th className="py-3 px-3">No. Faktur Valas</th>
                <th className="py-3 px-3">Klien Internasional</th>
                <th className="py-3 px-3">Mata Uang</th>
                <th className="py-3 px-3 text-right">Nilai Tagihan</th>
                <th className="py-3 px-3 text-right">Kurs Asal</th>
                <th className="py-3 px-3 text-right">Kurs BI Hari Ini</th>
                <th className="py-3 px-3 text-right">Potensi Laba Kurs (IDR)</th>
                <th className="py-3 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {forexReceivables.map((fx) => (
                <tr key={fx.id} className="hover:bg-zinc-50">
                  <td className="py-3 px-3 font-bold text-emerald-700">{fx.invoice_no}</td>
                  <td className="py-3 px-3 font-sans text-zinc-800">{fx.client}</td>
                  <td className="py-3 px-3 font-bold text-[#FF5B22]">{fx.currency}</td>
                  <td className="py-3 px-3 text-right font-bold">{fx.original_amount.toLocaleString('en-US')}</td>
                  <td className="py-3 px-3 text-right text-zinc-500">Rp {fx.book_rate.toLocaleString('id-ID')}</td>
                  <td className="py-3 px-3 text-right text-zinc-900 font-bold">Rp {fx.current_bi_rate.toLocaleString('id-ID')}</td>
                  <td className="py-3 px-3 text-right font-bold text-emerald-600">+Rp {fx.unrealized_gain.toLocaleString('id-ID')}</td>
                  <td className="py-3 px-3 text-center font-sans">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Laba Kurs Akrual
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Invoice list (Odoo-style: search, filters, group by, totals; a row opens the invoice form) */}
      <ListView
        key={activeSubmenu}
        title="Faktur penjualan"
        rows={invoices}
        rowKey={(inv) => inv.id}
        searchText={(inv) => `${inv.number} ${inv.client_name} ${inv.so_ref || ''}`}
        filters={[
          { id: 'open', label: 'Belum lunas', test: (inv) => inv.status !== 'CANCELLED' && inv.due_amount > 0 },
          { id: 'overdue', label: 'Lewat tempo', test: (inv) => inv.status !== 'CANCELLED' && inv.due_amount > 0 && inv.due_date < todayIso() },
        ]}
        initialFilters={activeSubmenu === 'ar-outstanding' ? ['open'] : activeSubmenu === 'ar-due-overdue' ? ['overdue'] : []}
        groups={[
          { id: 'client', label: 'Pelanggan', key: (inv) => inv.client_name },
          { id: 'status', label: 'Status', key: (inv) => statusLabel(inv.status) },
          { id: 'month', label: 'Bulan', key: (inv) => inv.date.slice(0, 7) },
        ]}
        bulkActions={[
          {
            label: 'Ekspor CSV',
            run: (list) => downloadCsv(`faktur-terpilih.csv`, list, [
              ['Nomor', (inv) => inv.number],
              ['Pelanggan', (inv) => inv.client_name],
              ['Tanggal', (inv) => inv.date],
              ['Jatuh tempo', (inv) => inv.due_date],
              ['Status', (inv) => statusLabel(inv.status)],
              ['Total', (inv) => inv.total],
              ['Sisa', (inv) => inv.due_amount],
            ]),
          },
        ]}
        columns={[
          { key: 'number', sortValue: (inv) => inv.number, label: 'Nomor', render: (inv) => <span className="font-mono font-semibold text-zinc-900">{inv.number}</span> },
          { key: 'client', sortValue: (inv) => inv.client_name, label: 'Pelanggan', render: (inv) => <span className="text-zinc-800">{inv.client_name}</span> },
          { key: 'date', sortValue: (inv) => inv.date, label: 'Tanggal', render: (inv) => <span className="text-zinc-600">{inv.date}</span> },
          { key: 'due', sortValue: (inv) => inv.due_date, label: 'Jatuh tempo', render: (inv) => <span className={inv.status !== 'CANCELLED' && inv.due_amount > 0 && inv.due_date < todayIso() ? 'text-rose-700 font-semibold' : 'text-zinc-600'}>{inv.due_date}</span> },
          { key: 'status', label: 'Status', render: (inv) => <StatusBadge status={inv.status} /> },
          { key: 'total', label: 'Total', render: (inv) => fmt(inv.total), amount: (inv) => (inv.status === 'CANCELLED' ? 0 : inv.total) },
          { key: 'due_amount', label: 'Sisa', render: (inv) => fmt(inv.due_amount), amount: (inv) => inv.due_amount },
        ]}
        onOpen={(inv) => setOpenId(inv.id)}
        formatAmount={fmt}
        emptyText="Tidak ada faktur yang cocok."
      />
      </>
      )}

      {noteOpen && onPostCreditNote && (
        <NoteModal
          title="Nota kredit"
          docLabel="Faktur"
          docs={invoices.filter((i) => i.status !== 'CANCELLED' && i.due_amount > 0).map((i) => ({ id: i.id, label: `${i.number} · ${i.client_name}`, due: i.due_amount }))}
          fmt={fmt}
          onPost={onPostCreditNote}
          onDone={(message) => { setActionMessage(message); setNoteOpen(false); }}
          onClose={() => setNoteOpen(false)}
        />
      )}

      {/* Payment Receive Modal */}
      {paymentModalInvoice && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-zinc-900">Terima Pembayaran Pelanggan</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Faktur: {paymentModalInvoice.number} • {paymentModalInvoice.client_name}
            </p>

            <form onSubmit={handleConfirmReceive} className="mt-4 space-y-4">
              {formError && <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{formError}</p>}
              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Akun Rekening Kas/Bank Tujuan
                </label>
                <select
                  value={payAccount}
                  onChange={(e) => setPayAccount(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 bg-white"
                >
                  <option value="1-1200">1-1200 - Bank BCA Utama (IDR)</option>
                  <option value="1-1210">1-1210 - Bank Mandiri Operasional</option>
                  <option value="1-1100">1-1100 - Kas Kasir / Tunai</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">Tanggal penerimaan</label>
                <input type="date" value={payDate} onChange={(event) => setPayDate(event.target.value)} className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200" />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Jumlah Penerimaan (IDR)
                </label>
                <input
                  type="number"
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  max={paymentModalInvoice.due_amount}
                  min={1}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 font-mono font-bold"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentModalInvoice(null)}
                  className="px-4 py-2 text-xs font-medium text-zinc-500 hover:text-zinc-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold shadow-xs cursor-pointer"
                >
                  Konfirmasi Penerimaan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Invoice Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-zinc-900">Terbitkan Faktur Penjualan Baru</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Menerbitkan invoice piutang resmi dan otomatis mencatat piutang di General Ledger
            </p>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              {formError && <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{formError}</p>}
              <div>
                <label className="text-xs font-semibold text-zinc-700 block mb-1">
                  Pilih Pelanggan / Klien
                </label>
                <select
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 bg-white"
                >
                  {partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Tanggal Faktur
                  </label>
                  <input
                    type="date"
                    value={invDate}
                    onChange={(e) => setInvDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Tanggal Jatuh Tempo
                  </label>
                  <input
                    type="date"
                    value={invDueDate}
                    onChange={(e) => setInvDueDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200"
                  />
                </div>
              </div>

              <ProductPicker
                id="inv-product"
                products={products}
                side="sell"
                value={{ name: invItems[0].name, sku: invItems[0].sku }}
                onChange={(line) => setInvItems([{
                  ...invItems[0],
                  name: line.name,
                  sku: line.sku,
                  unit_price: line.unit_price ?? invItems[0].unit_price,
                  bu: line.bu ?? invItems[0].bu,
                }])}
              />

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">Jumlah</label>
                  <input
                    type="number"
                    value={invItems[0].qty}
                    onChange={(e) => {
                      setInvItems([{ ...invItems[0], qty: Number(e.target.value) }]);
                    }}
                    min={1}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">
                    Harga Satuan (IDR)
                  </label>
                  <input
                    type="number"
                    value={invItems[0].unit_price}
                    onChange={(e) => {
                      setInvItems([{ ...invItems[0], unit_price: Number(e.target.value) }]);
                    }}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-200 font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-700 block mb-1">Unit Bisnis</label>
                  <select
                    value={invItems[0].bu}
                    onChange={(e) => {
                      setInvItems([{ ...invItems[0], bu: e.target.value as BusinessUnit }]);
                    }}
                    className="w-full text-xs px-2 py-2 rounded-xl border border-zinc-200 bg-white"
                  >
                    <option value="MATERIAL">Material</option>
                    <option value="SERVICE">Jasa (Service)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium text-zinc-500 hover:text-zinc-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold shadow-xs cursor-pointer"
                >
                  Simpan & Terbitkan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
