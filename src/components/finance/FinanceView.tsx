import React, { useState } from 'react';
import {
  ErpState,
  SalesInvoice,
  PurchaseInvoice,
  ServiceOrder,
  CashAccount,
  Journal,
  ChartOfAccount,
  Item,
  Partner,
  StockBalance,
  Bom,
} from '../../types/erp';
import { FinancialReports } from './FinancialReports';
import { BomEditor } from './BomEditor';
import { NewPurchaseModal } from '../common/NewPurchaseModal';
import { NewCashTrxModal } from '../common/NewCashTrxModal';
import { NewJournalModal } from '../common/NewJournalModal';
import { ReceiptModal } from '../common/ReceiptModal';
import {
  Layers,
  FileText,
  ShoppingBag,
  Wrench,
  DollarSign,
  BookOpen,
  PieChart,
  ListTree,
  Plus,
  CheckCircle2,
  AlertCircle,
  Eye,
  RotateCcw,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';

interface FinanceViewProps {
  state: ErpState;
  onCompleteServiceOrder: (orderId: string) => void;
  onVoidSalesInvoice: (invoiceId: string, reason: string) => void;
  onCreatePurchaseInvoice: (params: any) => void;
  onCreateCashTransaction: (params: any) => void;
  onCreateManualJournal: (payload: any) => void;
}

export const FinanceView: React.FC<FinanceViewProps> = ({
  state,
  onCompleteServiceOrder,
  onVoidSalesInvoice,
  onCreatePurchaseInvoice,
  onCreateCashTransaction,
  onCreateManualJournal,
}) => {
  const [activeTab, setActiveTab] = useState<
    'REPORTS' | 'SALES' | 'PURCHASE' | 'SERVICE' | 'CASH' | 'JOURNALS' | 'COA' | 'BOM'
  >('REPORTS');

  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [showCashModal, setShowCashModal] = useState(false);
  const [showJournalModal, setShowJournalModal] = useState(false);
  const [receiptInvoice, setReceiptInvoice] = useState<SalesInvoice | null>(null);

  const itemsMap = new Map<string, any>(state.items.map((i: any) => [i.id, i]));
  const partnersMap = new Map<string, any>(state.partners.map((p: any) => [p.id, p]));
  const coaMap = new Map<string, any>(state.coa.map((c: any) => [c.id, c]));

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Sub-nav Tab Bar (Apple segmented pills) */}
      <div className="bg-white rounded-2xl p-2 border border-zinc-200/80 shadow-xs flex items-center gap-1 overflow-x-auto text-xs font-medium">
        <button
          onClick={() => setActiveTab('REPORTS')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all whitespace-nowrap ${
            activeTab === 'REPORTS'
              ? 'bg-zinc-950 text-white shadow-xs font-semibold'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <PieChart className="w-3.5 h-3.5" />
          Laporan Keuangan
        </button>

        <button
          onClick={() => setActiveTab('SALES')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all whitespace-nowrap ${
            activeTab === 'SALES'
              ? 'bg-zinc-950 text-white shadow-xs font-semibold'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Penjualan &amp; AR ({state.salesInvoices.length})
        </button>

        <button
          onClick={() => setActiveTab('PURCHASE')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all whitespace-nowrap ${
            activeTab === 'PURCHASE'
              ? 'bg-zinc-950 text-white shadow-xs font-semibold'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          Pembelian &amp; AP ({state.purchaseInvoices.length})
        </button>

        <button
          onClick={() => setActiveTab('SERVICE')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all whitespace-nowrap ${
            activeTab === 'SERVICE'
              ? 'bg-zinc-950 text-white shadow-xs font-semibold'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          Service Orders &amp; BOM ({state.serviceOrders.length})
        </button>

        <button
          onClick={() => setActiveTab('CASH')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all whitespace-nowrap ${
            activeTab === 'CASH'
              ? 'bg-zinc-950 text-white shadow-xs font-semibold'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <DollarSign className="w-3.5 h-3.5" />
          Kas &amp; Bank
        </button>

        <button
          onClick={() => setActiveTab('JOURNALS')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all whitespace-nowrap ${
            activeTab === 'JOURNALS'
              ? 'bg-zinc-950 text-white shadow-xs font-semibold'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Jurnal Umum ({state.journals.length})
        </button>

        <button
          onClick={() => setActiveTab('COA')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all whitespace-nowrap ${
            activeTab === 'COA'
              ? 'bg-zinc-950 text-white shadow-xs font-semibold'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <ListTree className="w-3.5 h-3.5" />
          Chart of Accounts ({state.coa.length})
        </button>

        <button
          onClick={() => setActiveTab('BOM')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all whitespace-nowrap ${
            activeTab === 'BOM'
              ? 'bg-zinc-950 text-white shadow-xs font-semibold'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          BOM &amp; Tarif
        </button>
      </div>

      {/* 1. REPORTS TAB */}
      {activeTab === 'REPORTS' && (
        <FinancialReports
          journals={state.journals}
          coa={state.coa}
          salesInvoices={state.salesInvoices}
          purchaseInvoices={state.purchaseInvoices}
          stockBalances={state.stockBalances}
          items={state.items}
        />
      )}

      {/* 2. SALES INVOICES & AR */}
      {activeTab === 'SALES' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-zinc-100 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-zinc-900 text-sm">
                Daftar Faktur Penjualan &amp; Piutang Usaha (AR)
              </h3>
              <p className="text-xs text-zinc-500">
                Pencatatan pendapatan material &amp; jasa beserta jurnal otomatis
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-zinc-50 text-zinc-600 font-semibold border-b border-zinc-200">
                <tr>
                  <th className="py-2.5 px-4">No. Faktur</th>
                  <th className="py-2.5 px-3">Tanggal</th>
                  <th className="py-2.5 px-4">Pelanggan</th>
                  <th className="py-2.5 px-3 text-center">Business Unit</th>
                  <th className="py-2.5 px-3 text-center">Metode</th>
                  <th className="py-2.5 px-4 text-right">Grand Total</th>
                  <th className="py-2.5 px-4 text-right">Sisa Piutang</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {state.salesInvoices.map((inv: any) => {
                  const cust = partnersMap.get(inv.customerId);
                  const isVoid = inv.status === 'VOID';
                  return (
                    <tr
                      key={inv.id}
                      className={`hover:bg-zinc-50/60 transition-colors ${
                        isVoid ? 'bg-zinc-50/50 opacity-60' : ''
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono font-medium text-zinc-900">
                        {inv.number}
                        {inv.notes && (
                          <div className="text-[10px] text-zinc-400 truncate max-w-xs">
                            {inv.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-zinc-600">{inv.invoiceDate}</td>
                      <td className="py-2.5 px-4 font-medium text-zinc-900">
                        {cust?.name || inv.customerId}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            inv.businessUnitId === 'MATERIAL'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {inv.businessUnitId}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span className="text-[10px] text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded-md">
                          {inv.paymentMethod}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold text-zinc-900">
                        Rp {inv.grandTotal.toLocaleString('id-ID')}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-zinc-600">
                        Rp {inv.balance.toLocaleString('id-ID')}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isVoid
                              ? 'bg-rose-100 text-rose-800'
                              : inv.paymentStatus === 'PAID'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {isVoid ? 'VOID (BATAL)' : inv.paymentStatus}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setReceiptInvoice(inv)}
                            title="Lihat Kuitansi"
                            className="p-1 rounded-lg text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {!isVoid && (
                            <button
                              onClick={() => {
                                const reason = prompt('Masukkan alasan pembatalan (VOID):', 'Salah input kasir');
                                if (reason) {
                                  onVoidSalesInvoice(inv.id, reason);
                                }
                              }}
                              title="Void Faktur & Balik Jurnal"
                              className="p-1 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. PURCHASE INVOICES & AP */}
      {activeTab === 'PURCHASE' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs overflow-hidden space-y-4">
          <div className="p-4 border-b border-zinc-100 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-zinc-900 text-sm">
                Faktur Pembelian &amp; Hutang Usaha (AP)
              </h3>
              <p className="text-xs text-zinc-500">
                Penerimaan stok bahan/material &amp; rekalkulasi Moving Average secara otomatis
              </p>
            </div>

            <button
              onClick={() => setShowPurchaseModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Buat Faktur Pembelian
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-zinc-50 text-zinc-600 font-semibold border-b border-zinc-200">
                <tr>
                  <th className="py-2.5 px-4">No. Faktur Beli</th>
                  <th className="py-2.5 px-3">Tanggal</th>
                  <th className="py-2.5 px-4">Vendor Pemasok</th>
                  <th className="py-2.5 px-3">Jatuh Tempo</th>
                  <th className="py-2.5 px-4 text-right">Grand Total</th>
                  <th className="py-2.5 px-4 text-right">Sisa Hutang</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {state.purchaseInvoices.map((inv: any) => {
                  const vend = partnersMap.get(inv.vendorId);
                  return (
                    <tr key={inv.id} className="hover:bg-zinc-50/60 transition-colors">
                      <td className="py-2.5 px-4 font-mono font-medium text-zinc-900">
                        {inv.number}
                        {inv.notes && (
                          <div className="text-[10px] text-zinc-400 truncate max-w-xs">
                            {inv.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-zinc-600">{inv.invoiceDate}</td>
                      <td className="py-2.5 px-4 font-medium text-zinc-900">
                        {vend?.name || inv.vendorId}
                      </td>
                      <td className="py-2.5 px-3 text-zinc-600 font-mono">{inv.dueDate}</td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold text-zinc-900">
                        Rp {inv.grandTotal.toLocaleString('id-ID')}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-zinc-600">
                        Rp {inv.balance.toLocaleString('id-ID')}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            inv.paymentStatus === 'PAID'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {inv.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. SERVICE ORDERS & BOM EXECUTION */}
      {activeTab === 'SERVICE' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-zinc-100 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-zinc-900 text-sm">
                Service Orders &amp; Eksekusi Resep BOM
              </h3>
              <p className="text-xs text-zinc-500">
                Selesaikan order jasa untuk memotong stok bahan kimia dan memposting 3 jurnal HPP secara otomatis
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-zinc-50 text-zinc-600 font-semibold border-b border-zinc-200">
                <tr>
                  <th className="py-2.5 px-4">Order ID</th>
                  <th className="py-2.5 px-4">Layanan Jasa</th>
                  <th className="py-2.5 px-3">BOM Versi</th>
                  <th className="py-2.5 px-3">Jadwal Pelaksanaan</th>
                  <th className="py-2.5 px-4 text-right">HPP Bahan</th>
                  <th className="py-2.5 px-4 text-right">HPP Upah</th>
                  <th className="py-2.5 px-4 text-right">HPP Overhead</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-4 text-center">Aksi Eksekusi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {state.serviceOrders.map((so: any) => {
                  const srv = itemsMap.get(so.serviceItemId);
                  const isDone = so.status === 'COMPLETED';
                  return (
                    <tr key={so.id} className="hover:bg-zinc-50/60 transition-colors">
                      <td className="py-2.5 px-4 font-mono font-medium text-zinc-900">
                        #{so.id}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-zinc-900">
                        {srv?.name}
                        {so.location && (
                          <div className="text-[10px] text-zinc-400">Lokasi: {so.location}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-zinc-600 font-mono">v{so.bomVersion}</td>
                      <td className="py-2.5 px-3 text-zinc-600">{so.scheduledAt}</td>
                      <td className="py-2.5 px-4 text-right font-mono text-zinc-800">
                        {so.materialCost > 0 ? `Rp ${so.materialCost.toLocaleString('id-ID')}` : '-'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-zinc-800">
                        {so.laborCost > 0 ? `Rp ${so.laborCost.toLocaleString('id-ID')}` : '-'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-zinc-800">
                        {so.overheadCost > 0 ? `Rp ${so.overheadCost.toLocaleString('id-ID')}` : '-'}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isDone
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {so.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        {!isDone ? (
                          <button
                            onClick={() => onCompleteServiceOrder(so.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 transition-all flex items-center gap-1 mx-auto cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Eksekusi BOM &amp; HPP
                          </button>
                        ) : (
                          <span className="text-[10px] text-emerald-700 font-medium">
                            Telah Dijurnal
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. CASH & BANK TAB */}
      {activeTab === 'CASH' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {state.cashAccounts.map((c: any) => (
              <div
                key={c.id}
                className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs flex items-center justify-between"
              >
                <div>
                  <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">
                    {c.code} • {c.type}
                  </span>
                  <h4 className="font-semibold text-zinc-900 text-sm">{c.name}</h4>
                  {c.bankName && (
                    <p className="text-[11px] text-zinc-500">
                      {c.bankName} - {c.accountNumber}
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <span className="text-[11px] text-zinc-400">Saldo Kas/Bank:</span>
                  <p className="text-base font-bold text-zinc-900 font-mono">
                    Rp {c.balance.toLocaleString('id-ID')}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-zinc-100 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-zinc-900 text-sm">
                  Riwayat Mutasi Kas &amp; Bank
                </h3>
                <p className="text-xs text-zinc-500">
                  Pencatatan kas masuk, kas keluar operasional, dan alokasi beban umum
                </p>
              </div>

              <button
                onClick={() => setShowCashModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Catat Transaksi Kas
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-zinc-50 text-zinc-600 font-semibold border-b border-zinc-200">
                  <tr>
                    <th className="py-2.5 px-4">No. Transaksi</th>
                    <th className="py-2.5 px-3">Tanggal</th>
                    <th className="py-2.5 px-3">Tipe</th>
                    <th className="py-2.5 px-4">Deskripsi / Memo</th>
                    <th className="py-2.5 px-3 text-center">Business Unit</th>
                    <th className="py-2.5 px-4 text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {state.cashTransactions.map((trx: any) => (
                    <tr key={trx.id} className="hover:bg-zinc-50/60">
                      <td className="py-2.5 px-4 font-mono font-medium text-zinc-900">
                        {trx.number}
                      </td>
                      <td className="py-2.5 px-3 text-zinc-600">{trx.trxDate}</td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            trx.type === 'IN'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {trx.type === 'IN' ? 'KAS MASUK' : 'KAS KELUAR'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-medium text-zinc-900">
                        {trx.description}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span className="text-[10px] font-semibold text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded-md">
                          {trx.businessUnitId || 'COMMON'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold text-zinc-900">
                        Rp {trx.amount.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 6. GENERAL JOURNALS (BUKU JURNAL UMUM) */}
      {activeTab === 'JOURNALS' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs overflow-hidden space-y-4">
          <div className="p-4 border-b border-zinc-100 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-zinc-900 text-sm">
                Buku Jurnal Umum (General Ledger Journals)
              </h3>
              <p className="text-xs text-zinc-500">
                Jurnal bersifat immutable dengan kepatuhan double-entry 100% (Debit = Kredit)
              </p>
            </div>

            <button
              onClick={() => setShowJournalModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Buat Jurnal Manual
            </button>
          </div>

          <div className="divide-y divide-zinc-200">
            {state.journals.map((jrn: any) => (
              <div key={jrn.id} className="p-4 hover:bg-zinc-50/50 transition-colors space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs text-zinc-900">
                      {jrn.journalNo}
                    </span>
                    <span className="text-[10px] text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-md">
                      {jrn.sourceType}
                    </span>
                    <span className="text-xs text-zinc-500">Tgl: {jrn.journalDate}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-semibold text-zinc-900">
                      Total: Rp {jrn.totalDebit.toLocaleString('id-ID')}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        jrn.status === 'POSTED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {jrn.status}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-zinc-700 italic">{jrn.description}</p>

                {/* Journal lines breakdown */}
                <div className="bg-zinc-50 rounded-xl p-2.5 border border-zinc-200/60 overflow-x-auto">
                  <table className="w-full text-[11px] text-left">
                    <thead>
                      <tr className="text-zinc-500 border-b border-zinc-200 pb-1">
                        <th className="py-1 px-2">Akun CoA</th>
                        <th className="py-1 px-2">BU Dimensi</th>
                        <th className="py-1 px-2">Memo</th>
                        <th className="py-1 px-2 text-right">Debit</th>
                        <th className="py-1 px-2 text-right">Kredit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200/50">
                      {jrn.lines.map((line: any) => {
                        const acc = coaMap.get(line.accountId);
                        return (
                          <tr key={line.id} className="py-1">
                            <td className="py-1 px-2 font-mono text-zinc-800">
                              {acc?.code} — {acc?.name}
                            </td>
                            <td className="py-1 px-2 text-zinc-600">
                              {line.businessUnitId ? (
                                <span className="font-semibold text-zinc-700">
                                  {line.businessUnitId}
                                </span>
                              ) : (
                                '-'
                              )}
                            </td>
                            <td className="py-1 px-2 text-zinc-500">{line.memo || '-'}</td>
                            <td className="py-1 px-2 text-right font-mono font-medium text-zinc-900">
                              {line.debit > 0 ? `Rp ${line.debit.toLocaleString('id-ID')}` : '-'}
                            </td>
                            <td className="py-1 px-2 text-right font-mono font-medium text-zinc-900">
                              {line.credit > 0 ? `Rp ${line.credit.toLocaleString('id-ID')}` : '-'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. CHART OF ACCOUNTS (CoA) TAB */}
      {activeTab === 'COA' && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-zinc-100 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-zinc-900 text-sm">
                Master Chart of Accounts (CoA) Standar ERP
              </h3>
              <p className="text-xs text-zinc-500">
                Struktur akun hierarkis dengan pemisahan akun Pendapatan &amp; HPP per Business Unit (PRD Lampiran A)
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-zinc-50 text-zinc-600 font-semibold border-b border-zinc-200">
                <tr>
                  <th className="py-2.5 px-4">Kode Akun</th>
                  <th className="py-2.5 px-4">Nama Akun</th>
                  <th className="py-2.5 px-3">Tipe Akun</th>
                  <th className="py-2.5 px-2 text-center">Saldo Normal</th>
                  <th className="py-2.5 px-3 text-center">Wajib BU?</th>
                  <th className="py-2.5 px-3 text-center">Postable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {state.coa.map((account: any) => (
                  <tr key={account.id} className="hover:bg-zinc-50/60 transition-colors">
                    <td className="py-2 px-4 font-mono font-semibold text-zinc-900">
                      {account.code}
                    </td>
                    <td className="py-2 px-4 font-medium text-zinc-800">
                      {account.name}
                    </td>
                    <td className="py-2 px-3">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          account.type === 'ASSET'
                            ? 'bg-blue-50 text-blue-700'
                            : account.type === 'LIABILITY'
                            ? 'bg-amber-50 text-amber-700'
                            : account.type === 'EQUITY'
                            ? 'bg-purple-50 text-purple-700'
                            : account.type === 'REVENUE'
                            ? 'bg-emerald-50 text-emerald-700'
                            : account.type === 'COGS'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-zinc-100 text-zinc-700'
                        }`}
                      >
                        {account.type}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-center font-mono font-semibold text-zinc-700">
                      {account.normalBalance}
                    </td>
                    <td className="py-2 px-3 text-center">
                      {account.requiresBu ? (
                        <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                          YA (BU Wajib)
                        </span>
                      ) : (
                        <span className="text-[10px] text-zinc-400">-</span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-center">
                      <span className="text-[10px] font-medium text-emerald-700">
                        {account.isPostable ? 'Postable' : 'Header'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 8. BOM & SERVICE COSTING TAB */}
      {activeTab === 'BOM' && (
        <BomEditor
          boms={state.boms}
          items={state.items}
          stockBalances={state.stockBalances}
        />
      )}

      {/* Modals */}
      {showPurchaseModal && (
        <NewPurchaseModal
          items={state.items}
          partners={state.partners}
          stockBalances={state.stockBalances}
          onClose={() => setShowPurchaseModal(false)}
          onSubmit={onCreatePurchaseInvoice}
        />
      )}

      {showCashModal && (
        <NewCashTrxModal
          cashAccounts={state.cashAccounts}
          coa={state.coa}
          onClose={() => setShowCashModal(false)}
          onSubmit={onCreateCashTransaction}
        />
      )}

      {showJournalModal && (
        <NewJournalModal
          coa={state.coa}
          onClose={() => setShowJournalModal(false)}
          onSubmit={onCreateManualJournal}
        />
      )}

      {receiptInvoice && (
        <ReceiptModal
          invoice={receiptInvoice}
          items={state.items}
          partners={state.partners}
          onClose={() => setReceiptInvoice(null)}
        />
      )}
    </div>
  );
};
