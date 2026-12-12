import React, { useCallback, useEffect, useState, useMemo } from 'react';
import {
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Calendar,
  Layers,
  ChevronRight,
  ChevronDown,
  ShoppingBag,
  Sparkles,
  DollarSign,
  FileText,
  CreditCard,
  Building2,
  Package,
} from 'lucide-react';
import { SalesInvoice, Partner, JournalEntry, CashBankTransaction, PurchaseInvoice, PurchaseRequisition, SalesOrder } from '../../types/idurarErp';
import { formatMoneyRealtime, useForexExchangeRates } from '../../utils/currencyUtils';
import { ExportDropdown } from '../hybrid/ExportDropdown';
import { CountUp } from '../../motion/useErpMotion';

interface ModernDashboardProps {
  stats?: any;
  currencySymbol?: string;
  invoices?: SalesInvoice[];
  purchaseInvoices?: PurchaseInvoice[];
  purchaseRequisitions?: PurchaseRequisition[];
  salesOrders?: SalesOrder[];
  partners?: Partner[];
  journals?: JournalEntry[];
  cashBankTxs?: CashBankTransaction[];
  onNavigate?: (module: string, submenu?: string) => void;
  activeSubmenu?: string;
  currentUser?: {
    username: string;
    role: string;
    name: string;
  };
  glassStyle?: 'frosted' | 'crystal' | 'deep';
  onSelectGlassStyle?: (style: 'frosted' | 'crystal' | 'deep') => void;
}

type ChartPoint = {
  label: string;
  title: string;
  rev: number;
  exp: number;
  profit: number;
  goods: number;
  service: number;
  cashIn: number;
  cashOut: number;
  payroll: number;
  start: string;
  end: string;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const isoDate = (date: Date) => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

// Ledger only: every figure comes from posted journals, nothing simulated (BL-001).
export const buildSeries = (end: Date, units: number, detail: number, mode: 'day' | 'week' | 'month', journals: JournalEntry[]): ChartPoint[] => {
  const slots = Math.max(1, units) * Math.max(1, detail);
  return Array.from({ length: slots }, (_, index) => {
    const unitIndex = Math.floor(index / detail);
    const sub = index % detail;
    const fromEnd = units - 1 - unitIndex;
    const slotEnd = new Date(end);
    const slotStart = new Date(end);
    if (mode === 'day') {
      slotEnd.setDate(end.getDate() - fromEnd);
      slotStart.setTime(slotEnd.getTime());
    } else if (mode === 'week') {
      slotEnd.setDate(end.getDate() - fromEnd * 7);
      slotStart.setTime(slotEnd.getTime());
      slotStart.setDate(slotEnd.getDate() - 6);
    } else {
      slotEnd.setMonth(end.getMonth() - fromEnd, 1);
      slotEnd.setDate(new Date(slotEnd.getFullYear(), slotEnd.getMonth() + 1, 0).getDate());
      slotStart.setTime(slotEnd.getTime());
      slotStart.setDate(1);
    }
    const start = isoDate(slotStart);
    const finish = isoDate(slotEnd);
    let rev = 0;
    let exp = 0;
    let goods = 0;
    let service = 0;
    let cashIn = 0;
    let cashOut = 0;
    let payroll = 0;
    // Sub-slots split one date for zoom; book the date's journals once, on the first sub-slot.
    if (sub === 0) journals.forEach((journal) => {
        if (!journal.is_posted) return;
        if (!journal.date || journal.date < start || journal.date > finish) return;
        journal.lines.forEach((line) => {
          const code = line.account_code || '';
          if (code.startsWith('4')) {
            const amount = line.credit - line.debit;
            rev += amount;
            if (line.bu_code === 'SERVICE') service += amount;
            else goods += amount;
          } else if (code.startsWith('5') || code.startsWith('6') || code.startsWith('7')) {
            const amount = line.debit - line.credit;
            exp += amount;
            if (code.startsWith('6-1')) payroll += amount;
          } else if (code.startsWith('1-11') || code.startsWith('1-12')) {
            cashIn += line.debit;
            cashOut += line.credit;
          }
        });
      });
    const label = detail > 1 && mode === 'day'
      ? `${slotEnd.getDate()}.${String(sub).padStart(2, '0')}`
      : mode === 'month'
        ? MONTHS[slotEnd.getMonth()]
        : mode === 'week'
          ? `${slotEnd.getDate()} ${MONTHS[slotEnd.getMonth()]}`
          : String(slotEnd.getDate());
    const title = `${slotEnd.getDate()} ${MONTHS[slotEnd.getMonth()]} ${slotEnd.getFullYear()}`;
    return {
      label,
      title,
      rev: Math.max(0, rev),
      exp: Math.max(0, exp),
      profit: rev - exp,
      goods: Math.max(0, goods),
      service: Math.max(0, service),
      cashIn,
      cashOut,
      payroll: Math.max(0, payroll),
      start,
      end: finish,
    };
  });
};

const sparkPath = (values: number[]) => {
  if (values.length < 2) return '';
  const max = Math.max(...values);
  const min = Math.min(...values);
  return values.map((value, index) => {
    const x = (index / (values.length - 1)) * 100;
    const y = 22 - ((value - min) / (max - min || 1)) * 18;
    return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
};

export const ModernDashboard: React.FC<ModernDashboardProps> = ({
  currencySymbol = 'Rp',
  currentUser = {
    username: 'admin',
    name: 'Administrator',
    role: 'Sistem Manajemen Bisnis Anda',
  },
  onNavigate,
  journals = [],
  invoices = [],
  purchaseInvoices = [],
  purchaseRequisitions = [],
  salesOrders = [],
}) => {
  // Continuous 1-Hour Realtime Forex Synchronization Hook
  useForexExchangeRates();

  const [activeTab, setActiveTab] = useState<'Overview' | 'Pendapatan' | 'Pengeluaran' | 'Produk' | 'Tren'>('Overview');
  const [selectedPeriod, setSelectedPeriod] = useState<'7D' | '30D' | '3M' | '6M' | '1Y'>('30D');
  const [sliderDay, setSliderDay] = useState<number>(30);
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);
  const [hoveredSlice, setHoveredSlice] = useState<number | null>(null);
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);
  const [anchor, setAnchor] = useState({ year: 2026, month: 10, day: 6 });

  const periodUnits = selectedPeriod === '7D' ? 7 : selectedPeriod === '30D' ? 30 : selectedPeriod === '3M' ? 12 : selectedPeriod === '6M' ? 6 : 12;
  const rangeDays = activeTab === 'Tren' ? 12 : periodUnits;
  const zoomUnits = Math.min(sliderDay, rangeDays);

  useEffect(() => {
    setSliderDay(rangeDays);
    setHoveredPoint(null);
  }, [selectedPeriod, activeTab, rangeDays, anchor.year, anchor.month, anchor.day]);

  const formatVal = useCallback((idr: number) => formatMoneyRealtime(idr, currencySymbol), [currencySymbol]);
  const tasks = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const soon = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const open = <T extends { status: string; due_amount: number }>(list: T[]) => list.filter((row) => row.status !== 'CANCELLED' && row.status !== 'PAID' && row.due_amount > 0);
    const sum = (list: { due_amount: number }[]) => list.reduce((acc, row) => acc + row.due_amount, 0);
    const late = open(invoices).filter((row) => row.due_date < today);
    const due = open(purchaseInvoices).filter((row) => row.due_date <= soon);
    const waiting = purchaseRequisitions.filter((row) => row.status === 'SUBMITTED');
    const toBill = salesOrders.filter((so) => so.items.some((it) => it.delivered_qty > it.invoiced_qty));
    return [
      { label: 'Tagih piutang lewat jatuh tempo', count: late.length, detail: `${late.length} faktur`, value: formatVal(sum(late)), dot: 'bg-rose-500', module: 'ar', submenu: 'ar-due-overdue' },
      { label: 'Bayar tagihan jatuh tempo 7 hari', count: due.length, detail: `${due.length} tagihan`, value: formatVal(sum(due)), dot: 'bg-amber-500', module: 'ap', submenu: 'ap-outstanding' },
      { label: 'Setujui permintaan pembelian', count: waiting.length, detail: `${waiting.length} menunggu`, value: formatVal(waiting.reduce((acc, row) => acc + row.total, 0)), dot: 'bg-sky-500', module: 'procure', submenu: 'pr-requisition' },
      { label: 'Buat faktur dari pengiriman', count: toBill.length, detail: `${toBill.length} pesanan sudah dikirim`, value: '', dot: 'bg-emerald-500', module: 'sales', submenu: 'so-orders' },
    ];
  }, [invoices, purchaseInvoices, purchaseRequisitions, salesOrders, currencySymbol]);
  const daysInAnchor = new Date(anchor.year, anchor.month + 1, 0).getDate();
  const anchorDate = useMemo(() => new Date(anchor.year, anchor.month, Math.min(anchor.day, daysInAnchor)), [anchor, daysInAnchor]);

  const chartMode = activeTab === 'Tren' ? 'month' : selectedPeriod === '7D' || selectedPeriod === '30D' ? 'day' : selectedPeriod === '3M' ? 'week' : 'month';
  const detail = Math.min(18, Math.max(1, Math.round((rangeDays / Math.max(1, zoomUnits)) * 3)));
  const chartData = useMemo(() => {
    const rows = buildSeries(anchorDate, zoomUnits, detail, chartMode, journals);
    if (activeTab === 'Overview') {
      return rows.map((row) => ({ ...row, rev: row.cashIn, exp: row.cashOut, profit: row.cashIn - row.cashOut }));
    }
    if (activeTab === 'Pengeluaran') {
      return rows.map((row) => ({ ...row, rev: 0, profit: -row.exp }));
    }
    return rows;
  }, [anchorDate, zoomUnits, detail, chartMode, journals, activeTab]);

  const sumOf = (rows: ChartPoint[], key: 'rev' | 'exp' | 'profit' | 'goods' | 'service' | 'cashIn' | 'cashOut' | 'payroll') => rows.reduce((sum, row) => sum + row[key], 0);
  const revValue = sumOf(chartData, 'rev');
  const expValue = sumOf(chartData, 'exp');
  const profitValue = revValue - expValue;
  const goodsValue = sumOf(chartData, 'goods');
  const serviceValue = sumOf(chartData, 'service');
  const windowStart = chartData[0]?.start || '0000-01-01';
  const windowEnd = chartData[chartData.length - 1]?.end || '9999-12-31';
  const openReceivable = invoices.reduce((sum, item) => sum + item.due_amount, 0);
  const openPayable = purchaseInvoices.reduce((sum, item) => sum + (item.due_amount || 0), 0);
  const productRanks = Array.from(invoices.filter((item) => item.date >= windowStart && item.date <= windowEnd).reduce((map, invoice) => {
    invoice.items.forEach((line) => {
      const current = map.get(line.name) || 0;
      map.set(line.name, current + line.total);
    });
    return map;
  }, new Map<string, number>())).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const productTotal = productRanks.reduce((sum, item) => sum + item[1], 0) || 1;
  const recentJournals = journals
    .filter((item) => item.date >= windowStart && item.date <= windowEnd)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || b.journal_number.localeCompare(a.journal_number))
    .slice(0, 3);
  const ordersCount = invoices.filter((item) => item.date >= windowStart && item.date <= windowEnd).length;
  const avgOrderValue = ordersCount ? Math.round(revValue / ordersCount) : 0;
  const marginPct = revValue > 0 ? (profitValue / revValue) * 100 : 0;
  const gaugePct = activeTab === 'Pengeluaran'
    ? (revValue ? (expValue / revValue) * 100 : 0)
    : activeTab === 'Produk'
      ? (goodsValue + serviceValue ? (goodsValue / (goodsValue + serviceValue)) * 100 : 0)
      : marginPct;

  const showRev = activeTab === 'Overview' || activeTab === 'Pendapatan' || activeTab === 'Tren';
  const showExp = activeTab === 'Overview' || activeTab === 'Pengeluaran' || activeTab === 'Tren';
  const showProfit = activeTab === 'Overview';
  const showGoods = activeTab === 'Produk';
  const showService = activeTab === 'Produk';

  const seriesValue = (row: ChartPoint) => {
    if (activeTab === 'Pendapatan') return row.rev;
    if (activeTab === 'Pengeluaran') return row.exp;
    if (activeTab === 'Produk') return Math.max(row.goods, row.service);
    return Math.max(row.rev, row.exp, Math.abs(row.profit));
  };
  const maxY = Math.max(1000, ...chartData.map(seriesValue), 1) * 1.2;
  const getY = (val: number) => 220 - (val / maxY) * 190;
  const getX = (idx: number) => {
    if (chartData.length <= 1) return 380;
    return 50 + idx * ((710 - 50) / (chartData.length - 1));
  };
  const lineOf = (pick: (row: ChartPoint) => number) => chartData.map((row, index) => `${getX(index)},${getY(pick(row))}`).join(' ');
  const revPoints = showRev ? lineOf((row) => row.rev) : '';
  const expPoints = showExp ? lineOf((row) => row.exp) : '';
  const profitPoints = showProfit ? lineOf((row) => row.profit) : '';
  const goodsPoints = showGoods ? lineOf((row) => row.goods) : '';
  const servicePoints = showService ? lineOf((row) => row.service) : '';

  const distData = activeTab === 'Pendapatan' || activeTab === 'Produk'
    ? [
        { name: 'Barang', pct: goodsValue + serviceValue ? (goodsValue / (goodsValue + serviceValue)) * 100 : 0, color: '#059669' },
        { name: 'Jasa', pct: goodsValue + serviceValue ? (serviceValue / (goodsValue + serviceValue)) * 100 : 0, color: '#0ea5e9' },
      ]
    : activeTab === 'Tren'
      ? [
          { name: 'Pendapatan', pct: revValue + expValue ? (revValue / (revValue + expValue)) * 100 : 0, color: '#059669' },
          { name: 'Beban', pct: revValue + expValue ? (expValue / (revValue + expValue)) * 100 : 0, color: '#f59e0b' },
        ]
      : activeTab === 'Pengeluaran'
        ? [
            { name: 'Gaji', pct: expValue ? (sumOf(chartData, 'payroll') / expValue) * 100 : 0, color: '#f97316' },
            { name: 'Beban lain', pct: expValue ? ((expValue - sumOf(chartData, 'payroll')) / expValue) * 100 : 0, color: '#0284c7' },
          ]
        : [
            { name: 'Pendapatan', pct: revValue + expValue ? (revValue / (revValue + expValue)) * 100 : 50, color: '#059669' },
            { name: 'Beban', pct: revValue + expValue ? (expValue / (revValue + expValue)) * 100 : 50, color: '#f59e0b' },
          ];

  const barSlots = Math.min(6, Math.max(1, chartData.length));
  const barSource = Array.from({ length: barSlots }, (_, index) => {
    const size = Math.ceil(chartData.length / barSlots);
    const slice = chartData.slice(index * size, index * size + size);
    const row = slice[slice.length - 1] || chartData[chartData.length - 1];
    return row;
  });
  const barPeak = Math.max(1, ...barSource.map((row) => Math.max(row.rev, row.exp, row.goods, row.service)));
  const animKey = `${activeTab}-${selectedPeriod}-${anchor.year}-${anchor.month}-${anchor.day}`;
  const summarySparks = {
    rev: sparkPath(chartData.map((row) => row.rev)),
    exp: sparkPath(chartData.map((row) => row.exp)),
    profit: sparkPath(chartData.map((row) => row.profit)),
    goods: sparkPath(chartData.map((row) => row.goods)),
    service: sparkPath(chartData.map((row) => row.service)),
  };
  const lastRow = chartData[chartData.length - 1];
  const prevRow = chartData[chartData.length - 2];
  const move = (now = 0, prev = 0) => {
    if (!prev) return now ? 'baru' : '0%';
    const pct = ((now - prev) / Math.abs(prev)) * 100;
    return `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
  };
  const summaryCards = activeTab === 'Pendapatan'
    ? [
        { label: 'Total Pendapatan', value: revValue, delta: move(lastRow?.rev, prevRow?.rev), tone: 'text-emerald-600', stroke: 'var(--brand)', spark: summarySparks.rev },
        { label: 'Pendapatan Barang', value: goodsValue, delta: move(lastRow?.goods, prevRow?.goods), tone: 'text-emerald-600', stroke: 'var(--brand)', spark: summarySparks.goods },
        { label: 'Pendapatan Jasa', value: serviceValue, delta: move(lastRow?.service, prevRow?.service), tone: 'text-sky-600', stroke: '#0ea5e9', spark: summarySparks.service },
      ]
    : activeTab === 'Pengeluaran'
      ? [
          { label: 'Total Beban', value: expValue, delta: move(lastRow?.exp, prevRow?.exp), tone: 'text-rose-500', stroke: '#f43f5e', spark: summarySparks.exp },
          { label: 'Beban lain', value: Math.max(0, expValue - sumOf(chartData, 'payroll')), delta: move(lastRow?.exp, prevRow?.exp), tone: 'text-sky-600', stroke: '#0284c7', spark: summarySparks.exp },
          { label: 'Gaji', value: sumOf(chartData, 'payroll'), delta: move(lastRow?.payroll, prevRow?.payroll), tone: 'text-amber-600', stroke: '#f97316', spark: summarySparks.exp },
        ]
      : activeTab === 'Produk'
        ? [
            { label: 'Barang', value: goodsValue, delta: move(lastRow?.goods, prevRow?.goods), tone: 'text-emerald-600', stroke: 'var(--brand)', spark: summarySparks.goods },
            { label: 'Jasa', value: serviceValue, delta: move(lastRow?.service, prevRow?.service), tone: 'text-sky-600', stroke: '#0ea5e9', spark: summarySparks.service },
            { label: 'Gabungan', value: goodsValue + serviceValue, delta: move((lastRow?.goods || 0) + (lastRow?.service || 0), (prevRow?.goods || 0) + (prevRow?.service || 0)), tone: 'text-teal-600', stroke: '#0d9488', spark: summarySparks.rev },
          ]
        : activeTab === 'Tren'
          ? [
              { label: 'Periode ini', value: lastRow?.rev || 0, delta: move(lastRow?.rev, prevRow?.rev), tone: 'text-emerald-600', stroke: 'var(--brand)', spark: summarySparks.rev },
              { label: 'Periode lalu', value: prevRow?.rev || 0, delta: move(prevRow?.rev, chartData[chartData.length - 3]?.rev), tone: 'text-slate-500', stroke: '#64748b', spark: summarySparks.rev },
              { label: 'Beban periode ini', value: lastRow?.exp || 0, delta: move(lastRow?.exp, prevRow?.exp), tone: 'text-amber-600', stroke: '#f59e0b', spark: summarySparks.exp },
            ]
          : [
              { label: 'Penerimaan', value: revValue, delta: move(lastRow?.rev, prevRow?.rev), tone: 'text-emerald-600', stroke: 'var(--brand)', spark: summarySparks.rev },
              { label: 'Pengeluaran kas', value: expValue, delta: move(lastRow?.exp, prevRow?.exp), tone: 'text-rose-500', stroke: '#f43f5e', spark: summarySparks.exp },
              { label: 'Selisih kas', value: profitValue, delta: move(lastRow?.profit, prevRow?.profit), tone: 'text-emerald-600', stroke: 'var(--brand)', spark: summarySparks.profit },
            ];

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 space-y-6 max-w-[1700px] mx-auto select-none">
      <style>{`
        @keyframes chartDraw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
        .chart-draw { stroke-dasharray: 1; stroke-dashoffset: 0; animation: chartDraw 420ms ease; }
        @keyframes chartRise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        .chart-rise { animation: chartRise 280ms ease; }
      `}</style>
      
      {/* ROW 1: 3 CARDS (Executive Brand Card + Ringkasan Keuangan + Profit Margin Radial Gauge) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        
        {/* Card 1: today's work, each row opens the list or form that resolves it */}
        <div className="lg:col-span-4 rounded-3xl glass-apple-card p-6 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-slate-100/80 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-4 rounded-full bg-emerald-500" />
              <h3 className="text-sm font-black text-slate-900 tracking-tight">Pekerjaan hari ini</h3>
            </div>
            <span className="text-[11px] font-bold text-slate-500">{tasks.filter((t) => t.count > 0).length} perlu tindakan</span>
          </div>
          <ul className="flex flex-col gap-1">
            {tasks.map((task) => (
              <li key={task.label}>
                <button
                  type="button"
                  onClick={() => onNavigate?.(task.module, task.submenu)}
                  className="w-full flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-white/70 transition-colors cursor-pointer"
                >
                  <span className={`w-2 h-2 rounded-full shrink-0 ${task.count > 0 ? task.dot : 'bg-slate-300'}`} />
                  <span className="flex-1 min-w-0">
                    <span className="block text-xs font-bold text-slate-900 truncate">{task.label}</span>
                    <span className="block text-[11px] text-slate-500">{task.count > 0 ? task.detail : 'Tidak ada'}</span>
                  </span>
                  <span className="text-xs font-black text-slate-900 tabular-nums whitespace-nowrap">{task.count > 0 ? task.value : ''}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Card 2: Ringkasan Keuangan (30 Hari Terakhir, 3 Columns with Mini Sparklines) (Cols 5) */}
        <div className="lg:col-span-5 rounded-3xl glass-apple-card p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100/80 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-4 rounded-full bg-emerald-500" />
              <h3 className="text-sm font-black text-slate-900 tracking-tight">
                Ringkasan Keuangan
              </h3>
            </div>

            <div className="flex items-center gap-1">
              {([
                ['day', daysInAnchor, anchor.day],
                ['month', 12, anchor.month],
                ['year', 3, anchor.year],
              ] as const).map(([kind]) => (
                <select
                  key={kind}
                  aria-label={kind === 'day' ? 'Tanggal' : kind === 'month' ? 'Bulan' : 'Tahun'}
                  value={kind === 'day' ? Math.min(anchor.day, daysInAnchor) : kind === 'month' ? anchor.month : anchor.year}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    setAnchor((prev) => {
                      const draft = { ...prev, [kind]: next };
                      const maxDay = new Date(draft.year, draft.month + 1, 0).getDate();
                      return { ...draft, day: Math.min(draft.day, maxDay) };
                    });
                  }}
                  className="rounded-xl bg-white/70 border border-white/80 px-1.5 py-1 text-[11px] font-semibold text-slate-700 cursor-pointer"
                >
                  {kind === 'year' && [2024, 2025, 2026].map((year) => <option key={year} value={year}>{year}</option>)}
                  {kind === 'month' && MONTHS.map((name, index) => <option key={name} value={index}>{name}</option>)}
                  {kind === 'day' && Array.from({ length: daysInAnchor }, (_, index) => (
                    <option key={index + 1} value={index + 1}>{index + 1}</option>
                  ))}
                </select>
              ))}
            </div>
          </div>

          <div key={animKey} className="chart-rise grid grid-cols-3 gap-3 pt-1">
            {summaryCards.map((card, index) => (
              <div key={card.label} className={`space-y-1.5 ${index > 0 ? 'border-l border-slate-100/80 pl-3' : ''}`}>
                <span className="text-[11px] font-semibold text-slate-500 block truncate">{card.label}</span>
                <div className="text-sm sm:text-base font-black text-slate-900 tracking-tight"><CountUp value={card.value} format={formatVal} /></div>
                <div className={`flex items-center gap-1 text-[11px] font-bold ${card.tone}`}>
                  <ArrowUpRight className="w-3 h-3" />
                  <span>{card.delta}</span>
                </div>
                <svg className="w-full h-8 overflow-visible" viewBox="0 0 100 24">
                  <path d={card.spark} fill="none" stroke={card.stroke} strokeWidth="2.5" strokeLinecap="round" pathLength={1} className="chart-draw" />
                </svg>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500">Piutang terbuka {formatVal(openReceivable)}. Utang terbuka {formatVal(openPayable)}. Penerimaan mengurangi piutang, pembayaran mengurangi utang.</p>
        </div>

        {/* Card 3: Profit Margin Radial Gauge Donut (Cols 3) */}
        <div className="lg:col-span-3 rounded-3xl glass-apple-card p-6 flex flex-col justify-between items-center text-center">
          <div className="w-full flex items-center justify-between">
            <h3 className="text-xs font-black text-slate-700 tracking-tight">
              {activeTab === 'Pengeluaran' ? 'Rasio Beban' : activeTab === 'Pendapatan' ? 'Margin Pendapatan' : activeTab === 'Produk' ? 'Porsi Barang' : 'Profit Margin'}
            </h3>
          </div>

          {/* Radial Donut Gauge SVG (Image 4 exact) */}
          <div className="relative w-36 h-36 flex items-center justify-center my-1">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              {/* Background ring */}
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="10"
                strokeLinecap="round"
              />
              {/* Foreground progress ring: 43.5% = strokeDashoffset 251 * (1 - 0.435) = ~142 */}
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="var(--brand)"
                strokeWidth="10"
                strokeDasharray="251.2"
                strokeDashoffset={251.2 * (1 - Math.max(0, Math.min(100, gaugePct)) / 100)}
                style={{ transition: 'stroke-dashoffset 420ms ease' }}
                strokeLinecap="round"
              />
            </svg>

            {/* Inner Content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[10px] font-semibold text-slate-400">Profit Margin</span>
              <span className="text-2xl font-black text-slate-900 tracking-tight">{gaugePct.toFixed(1)}%</span>
            </div>
          </div>

          <p className="text-[10px] text-slate-400 font-medium">
            Rasio efisiensi laba bersih terhadap omset
          </p>
        </div>
      </div>

      {/* ROW 2: 5 LIQUID GLASS KPI CARDS IN A SINGLE HORIZONTAL ROW */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        
        {/* KPI 1: Revenue */}
        <div className={`rounded-3xl glass-apple-card p-4 space-y-2.5 ${activeTab === 'Pengeluaran' ? 'hidden' : ''}`}>
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-xl bg-emerald-100/70 text-emerald-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <svg className="w-16 h-6 overflow-visible" viewBox="0 0 60 20">
              <path d="M 0,16 Q 20,6 40,12 T 60,4" fill="none" stroke="#10b981" strokeWidth="2" />
            </svg>
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500">Pendapatan</span>
            <div className="text-sm font-black text-slate-900 tracking-tight truncate">
              <CountUp value={revValue} format={formatVal} />
            </div>
          </div>
          <div className="text-[10px] font-bold text-emerald-600 flex items-center gap-0.5">
            <ArrowUpRight className="w-3 h-3" />
            <span>{move(lastRow?.rev, prevRow?.rev)} pada penggaris</span>
          </div>
        </div>

        {/* KPI 2: Expenses */}
        <div className={`rounded-3xl glass-apple-card p-4 space-y-2.5 ${activeTab === 'Pendapatan' || activeTab === 'Produk' ? 'hidden' : ''}`}>
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-xl bg-sky-100/70 text-sky-700 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <svg className="w-16 h-6 overflow-visible" viewBox="0 0 60 20">
              <path d="M 0,12 Q 20,18 40,10 T 60,14" fill="none" stroke="#f43f5e" strokeWidth="2" />
            </svg>
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500">Beban</span>
            <div className="text-sm font-black text-slate-900 tracking-tight truncate">
              <CountUp value={expValue} format={formatVal} />
            </div>
          </div>
          <div className="text-[10px] font-bold text-rose-500 flex items-center gap-0.5">
            <ArrowUpRight className="w-3 h-3" />
            <span>{move(lastRow?.exp, prevRow?.exp)} pada penggaris</span>
          </div>
        </div>

        {/* KPI 3: Net Profit */}
        <div className={`rounded-3xl glass-apple-card p-4 space-y-2.5 ${activeTab === 'Overview' || activeTab === 'Tren' ? '' : 'hidden'}`}>
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-xl bg-emerald-100/70 text-emerald-700 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <svg className="w-16 h-6 overflow-visible" viewBox="0 0 60 20">
              <path d="M 0,18 Q 20,10 40,14 T 60,4" fill="none" stroke="#059669" strokeWidth="2" />
            </svg>
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500">Laba bersih</span>
            <div className="text-sm font-black text-slate-900 tracking-tight truncate">
              <CountUp value={profitValue} format={formatVal} />
            </div>
          </div>
          <div className="text-[10px] font-bold text-emerald-600 flex items-center gap-0.5">
            <ArrowUpRight className="w-3 h-3" />
            <span>{move(lastRow?.profit, prevRow?.profit)} pada penggaris</span>
          </div>
        </div>

        {/* KPI 4: Jumlah transaksi */}
        <div className="rounded-3xl glass-apple-card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-xl bg-sky-100/70 text-sky-700 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <svg className="w-16 h-6 overflow-visible" viewBox="0 0 60 20">
              <path d="M 0,14 Q 25,18 40,8 T 60,6" fill="none" stroke="#0ea5e9" strokeWidth="2" />
            </svg>
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500">Jumlah transaksi</span>
            <div className="text-sm font-black text-slate-900 tracking-tight">
              {ordersCount}
            </div>
          </div>
          <div className="text-[10px] font-bold text-sky-600 flex items-center gap-0.5">
            <ArrowUpRight className="w-3 h-3" />
            <span>{ordersCount} faktur pada penggaris</span>
          </div>
        </div>

        {/* KPI 5: Avg. Order Value */}
        <div className="rounded-3xl glass-apple-card p-4 space-y-2.5 col-span-2 md:col-span-1">
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-xl bg-teal-100/70 text-teal-700 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
            <svg className="w-16 h-6 overflow-visible" viewBox="0 0 60 20">
              <path d="M 0,16 Q 20,8 40,12 T 60,6" fill="none" stroke="#0d9488" strokeWidth="2" />
            </svg>
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500">Rata-rata nilai faktur</span>
            <div className="text-sm font-black text-slate-900 tracking-tight truncate">
              <CountUp value={avgOrderValue} format={formatVal} />
            </div>
          </div>
          <div className="text-[10px] font-bold text-teal-600 flex items-center gap-0.5">
            <ArrowUpRight className="w-3 h-3" />
            <span>rata-rata pada penggaris</span>
          </div>
        </div>
      </div>

      {/* ROW 3: ADVANCED FINANCIAL ANALYTICS (Matched 1:1 with Image 4) */}
      <div className="rounded-3xl glass-apple-card p-6 space-y-6">
        
        {/* Top Header: Navigation Tabs + Period Selectors */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100/80 pb-4">
          {/* Left Tabs (Overview, Pendapatan, Pengeluaran, Produk) */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white/50 border border-white/80 shadow-2xs w-fit">
            {([
              ['Overview', 'Ringkasan'],
              ['Pendapatan', 'Pendapatan'],
              ['Pengeluaran', 'Beban'],
              ['Produk', 'Barang & jasa'],
              ['Tren', 'Tren bulanan'],
            ] as const).map(([tab, label]) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === tab
                    ? 'text-white shadow-xs bg-[var(--brand,#059669)]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Right Periods (7D, 30D, 3M, 6M, 1Y) */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white/50 border border-white/80 shadow-2xs w-fit">
            {([
              ['7D', '7D'],
              ['30D', '30D'],
              ['3M', '3M'],
              ['6M', '6M'],
              ['1Y', '1Y'],
            ] as const).map(([p, label]) => (
              <button
                key={p}
                type="button"
                onClick={() => setSelectedPeriod(p)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedPeriod === p
                    ? 'bg-[var(--brand,#059669)] text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-white/40'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Embedded Interactive Fiscal Period Simulation Controller */}
        <div className="p-3.5 rounded-2xl bg-white/50 border border-white/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-800">
                {windowStart} – {windowEnd} · {zoomUnits} dari {rangeDays} · detail {detail}x
              </div>
              <div className="text-[10px] text-slate-500">
                Tanggal akhir mengikuti pilihan di atas. Perkecil penggaris untuk melihat titik yang lebih rapat.
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:w-72">
            <span className="text-[11px] font-mono font-bold text-slate-500">1</span>
            <input
              type="range"
              aria-label="Penggaris rentang"
              min={1}
              max={rangeDays}
              value={Math.min(sliderDay, rangeDays)}
              onChange={(e) => setSliderDay(Number(e.target.value))}
              className="w-full h-3 cursor-pointer appearance-none rounded-full border border-white/40"
              style={{ background: `linear-gradient(90deg, var(--brand, #059669) ${((Math.min(sliderDay, rangeDays) - 1) / Math.max(1, rangeDays - 1)) * 100}%, rgba(148,163,184,0.35) ${((Math.min(sliderDay, rangeDays) - 1) / Math.max(1, rangeDays - 1)) * 100}%)` }}
            />
            <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200 shrink-0">
              {Math.min(sliderDay, rangeDays)}/{rangeDays}
            </span>
          </div>
        </div>

        {/* Chart Content Split: Left (Performa Keuangan Line Chart) + Right (Distribusi Donut & Tren Bulanan) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT: Performa Keuangan Multi-Series Line Chart (Cols 8) */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-4 rounded-full bg-emerald-600" />
                  <h4 className="text-sm font-black text-slate-900 tracking-tight">
                    {activeTab === 'Pendapatan' ? 'Fokus Pendapatan' : activeTab === 'Pengeluaran' ? 'Fokus Beban' : activeTab === 'Produk' ? 'Barang & Jasa' : activeTab === 'Tren' ? 'Tren Bulanan' : 'Performa Keuangan'}
                  </h4>
                </div>

                <div className="hidden sm:flex items-center gap-3 text-[11px] font-semibold text-slate-600">
                  {showRev && <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /><span>{activeTab === 'Overview' ? 'Penerimaan' : 'Pendapatan'}</span></div>}
                  {showExp && <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /><span>{activeTab === 'Overview' ? 'Pengeluaran kas' : 'Beban'}</span></div>}
                  {showProfit && <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-sky-500" /><span>Laba Bersih</span></div>}
                  {showGoods && <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /><span>Barang</span></div>}
                  {showService && <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-sky-500" /><span>Jasa</span></div>}
                </div>
              </div>

              <ExportDropdown
                filename="ringkasan-dashboard"
                sheetName="Ringkasan"
                title="Ringkasan yang tampil"
                subtitle={`${activeTab} · ${windowStart} s.d. ${windowEnd}`}
                columns={[
                  { header: 'Periode', key: 'title' },
                  { header: 'Penerimaan atau pendapatan', key: 'rev' },
                  { header: 'Pengeluaran atau beban', key: 'exp' },
                  { header: 'Selisih', key: 'profit' },
                  { header: 'Barang', key: 'goods' },
                  { header: 'Jasa', key: 'service' },
                ]}
                data={chartData}
              />
            </div>

            {/* SVG Interactive Multi-Line Chart matching Image 4 */}
            <div key={animKey} className="chart-rise relative w-full h-[280px] bg-white/40 rounded-2xl border border-white/60 p-2 overflow-hidden">
              <svg className="w-full h-full" viewBox="0 0 760 260">
                <defs>
                  {/* Gradients for smooth area glow */}
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#059669" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#059669" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Horizontal Gridlines */}
                {[maxY, maxY * 0.66, maxY * 0.33, 0].map((v, idx) => {
                  const y = getY(v);
                  return (
                    <g key={idx}>
                      <line
                        x1="50"
                        y1={y}
                        x2="710"
                        y2={y}
                        stroke="#e2e8f0"
                        strokeDasharray="4,4"
                        strokeWidth="1"
                      />
                      <text
                        x="42"
                        y={y + 3}
                        textAnchor="end"
                        fontSize="10"
                        fill="#94a3b8"
                        fontFamily="sans-serif"
                      >
                        {v === 0 ? '0' : v >= 1000000 ? `${Math.round(v / 1000000)}jt` : `${Math.round(v / 1000)}rb`}
                      </text>
                    </g>
                  );
                })}

                {/* Vertical guides at hovered point */}
                {hoveredPoint !== null && (
                  <line
                    x1={getX(hoveredPoint)}
                    y1="30"
                    x2={getX(hoveredPoint)}
                    y2="220"
                    stroke="#10b981"
                    strokeWidth="1.5"
                    strokeDasharray="3,3"
                  />
                )}

                {revPoints && (
                <polygon
                  points={`${getX(0)},220 ${revPoints} ${getX(chartData.length - 1)},220`}
                  fill="url(#revGrad)"
                />
                )}

                {revPoints && <polyline points={revPoints} fill="none" stroke="var(--brand, #059669)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="chart-draw" />}
                {expPoints && <polyline points={expPoints} fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="chart-draw" />}
                {profitPoints && <polyline points={profitPoints} fill="none" stroke="#0ea5e9" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="chart-draw" />}
                {goodsPoints && <polyline points={goodsPoints} fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="chart-draw" />}
                {servicePoints && <polyline points={servicePoints} fill="none" stroke="#0ea5e9" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="chart-draw" />}

                {chartData.map((d, i) => {
                  const x = getX(i);
                  const isHovered = hoveredPoint === i;
                  const step = chartData.length <= 1 ? 80 : (710 - 50) / (chartData.length - 1);
                  const showLabel = chartData.length <= 14 || i % Math.ceil(chartData.length / 8) === 0 || i === chartData.length - 1;
                  return (
                    <g key={`${d.title}-${i}`}>
                      <rect x={x - step / 2} y={24} width={step} height={200} fill="transparent" onMouseEnter={() => setHoveredPoint(i)} />
                      {showLabel && (
                        <text x={x} y="242" textAnchor="middle" fontSize="10" fontWeight={isHovered ? 'bold' : 'normal'} fill={isHovered ? '#059669' : '#64748b'}>
                          {d.label}
                        </text>
                      )}
                      {isHovered && showRev && <circle cx={x} cy={getY(d.rev)} r={5} fill="#059669" stroke="#fff" strokeWidth="2" />}
                      {isHovered && showExp && <circle cx={x} cy={getY(d.exp)} r={5} fill="#f59e0b" stroke="#fff" strokeWidth="2" />}
                      {isHovered && showProfit && <circle cx={x} cy={getY(d.profit)} r={5} fill="#0ea5e9" stroke="#fff" strokeWidth="2" />}
                      {isHovered && showGoods && <circle cx={x} cy={getY(d.goods)} r={5} fill="#059669" stroke="#fff" strokeWidth="2" />}
                      {isHovered && showService && <circle cx={x} cy={getY(d.service)} r={5} fill="#0ea5e9" stroke="#fff" strokeWidth="2" />}
                    </g>
                  );
                })}
              </svg>

              {hoveredPoint !== null && chartData[hoveredPoint] && (
                <div
                  className="absolute pointer-events-none rounded-2xl bg-white border border-slate-200 shadow-xl p-2.5 z-20 text-xs space-y-1"
                  style={{
                    left: `${Math.min(78, Math.max(18, (getX(hoveredPoint) / 760) * 100))}%`,
                    top: '18px',
                    transform: 'translateX(-50%)',
                  }}
                >
                  <div className="font-bold text-slate-900 border-b border-slate-100 pb-1 text-[11px]">{chartData[hoveredPoint].title}</div>
                  {(showRev ? [['Pendapatan', chartData[hoveredPoint].rev, '#059669']] : [])
                    .concat(showExp ? [['Beban', chartData[hoveredPoint].exp, '#f59e0b']] : [])
                    .concat(showProfit ? [['Laba Bersih', chartData[hoveredPoint].profit, '#0ea5e9']] : [])
                    .concat(showGoods ? [['Barang', chartData[hoveredPoint].goods, '#059669']] : [])
                    .concat(showService ? [['Jasa', chartData[hoveredPoint].service, '#0ea5e9']] : [])
                    .map(([name, value, color]) => (
                      <div key={String(name)} className="flex items-center justify-between gap-4 text-[10px]">
                        <span className="flex items-center gap-1 text-slate-600"><span className="w-2 h-2 rounded-full" style={{ background: String(color) }} />{name}</span>
                        <span className="font-bold text-slate-900">{formatVal(Number(value))}</span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Distribusi Pengeluaran & Tren Bulanan (Cols 4) */}
          <div className="lg:col-span-4 space-y-5">
            
            {/* Top Widget: Distribusi Pengeluaran (Donut Chart) */}
            <div key={`donut-${animKey}`} className="chart-rise p-4 rounded-2xl bg-white/50 border border-white/80 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-black text-slate-800 tracking-tight">
                  {activeTab === 'Pendapatan' || activeTab === 'Produk' ? 'Komposisi Pendapatan' : activeTab === 'Tren' || activeTab === 'Overview' ? 'Komposisi Periode' : 'Distribusi Beban'}
                </h5>
                <span className="text-[10px] text-slate-500 font-semibold">{selectedPeriod}</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                    {distData.reduce<{ nodes: React.ReactNode[]; cursor: number }>((acc, slice, index) => {
                      const ring = 226.2;
                      const len = (slice.pct / 100) * ring;
                      acc.nodes.push(
                        <circle
                          key={slice.name}
                          cx="50"
                          cy="50"
                          r="36"
                          fill="none"
                          stroke={slice.color}
                          strokeWidth={hoveredSlice === index ? 16 : 12}
                          strokeDasharray={`${len} ${ring - len}`}
                          strokeDashoffset={-acc.cursor}
                          style={{ transition: 'stroke-dashoffset 420ms ease, stroke-width 180ms ease' }}
                          onMouseEnter={() => setHoveredSlice(index)}
                          onMouseLeave={() => setHoveredSlice(null)}
                        />
                      );
                      acc.cursor += len;
                      return acc;
                    }, { nodes: [], cursor: 0 }).nodes}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                    <span className="text-[9px] text-slate-400 font-medium">{hoveredSlice !== null ? distData[hoveredSlice].name : currencySymbol}</span>
                    <span className="text-sm font-black text-slate-900 tracking-tight">
                      {hoveredSlice !== null ? `${distData[hoveredSlice].pct.toFixed(1)}%` : `${Math.round((activeTab === 'Pengeluaran' ? expValue : activeTab === 'Produk' ? goodsValue + serviceValue : revValue) / 1_000_000)}jt`}
                    </span>
                  </div>
                </div>
                <div className="flex-1 space-y-1.5 text-[10px]">
                  {distData.map((slice, index) => (
                    <div key={slice.name} className="flex items-center justify-between" onMouseEnter={() => setHoveredSlice(index)} onMouseLeave={() => setHoveredSlice(null)}>
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: slice.color }} />
                        <span className="truncate">{slice.name}</span>
                      </div>
                      <span className="font-bold text-slate-800">{slice.pct.toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div key={`bars-${animKey}`} className="chart-rise p-4 rounded-2xl bg-white/50 border border-white/80 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-black text-slate-800 tracking-tight">
                  {activeTab === 'Tren' ? 'Tren Bulanan' : activeTab === 'Pendapatan' ? 'Tren Pendapatan' : activeTab === 'Pengeluaran' ? 'Tren Beban' : activeTab === 'Produk' ? 'Tren Barang & Jasa' : 'Tren Periode'}
                </h5>
              </div>
              <div className="flex items-end justify-between h-28 pt-2 px-1">
                {barSource.map((row, index) => {
                  const bars = activeTab === 'Pengeluaran'
                    ? [{ value: row.exp, color: '#f59e0b', name: 'Beban' }]
                    : activeTab === 'Pendapatan'
                      ? [{ value: row.rev, color: '#059669', name: 'Pendapatan' }]
                      : activeTab === 'Produk'
                        ? [{ value: row.goods, color: '#059669', name: 'Barang' }, { value: row.service, color: '#0ea5e9', name: 'Jasa' }]
                        : [{ value: row.rev, color: '#059669', name: 'Pendapatan' }, { value: row.exp, color: '#f59e0b', name: 'Beban' }];
                  return (
                    <div key={`${row.title}-${index}`} className="relative flex flex-col items-center gap-1" onMouseEnter={() => setHoveredBar(index)} onMouseLeave={() => setHoveredBar(null)}>
                      {hoveredBar === index && (
                        <div className="absolute bottom-full mb-1 z-10 w-max rounded-xl bg-white border border-slate-200 shadow-lg p-2 text-[10px] space-y-0.5">
                          <div className="font-bold text-slate-800">{row.title}</div>
                          {bars.map((bar) => <div key={bar.name} className="flex justify-between gap-3"><span>{bar.name}</span><span className="font-bold">{formatVal(bar.value)}</span></div>)}
                        </div>
                      )}
                      <div className="flex items-end gap-1 h-16">
                        {bars.map((bar) => (
                          <div key={bar.name} className="w-2.5 rounded-t-md" style={{ height: `${Math.max(8, (bar.value / barPeak) * 100)}%`, background: bar.color, transition: 'height 280ms ease' }} />
                        ))}
                      </div>
                      <span className="text-[9px] text-slate-500">{row.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* ROW 4: 3 CARDS (Produk Terlaris + Aktivitas Terbaru + Insight & Rekomendasi) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Card 1: Produk Terlaris (Cols 4) */}
        <div className="lg:col-span-4 rounded-3xl glass-apple-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-emerald-600" />
              <h4 className="text-xs font-black text-slate-900 tracking-tight">
                Produk Terlaris
              </h4>
            </div>
            <button
              type="button"
              onClick={() => onNavigate?.('produk', 'produk-material')}
              className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-0.5 cursor-pointer"
            >
              <span>Lihat Semua</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3 pt-1">
            {productRanks.length === 0 && <p className="text-xs text-slate-500">Belum ada barang terjual pada rentang penggaris ini.</p>}
            {productRanks.map(([name, amount], index) => (
              <div key={name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-black text-slate-500">{index + 1}</span>
                    <span className="font-bold text-slate-900 truncate">{name}</span>
                  </div>
                  <span className="font-black text-slate-800">{formatVal(amount)}</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full bg-emerald-600" style={{ width: `${Math.round((amount / productTotal) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Card 2: Aktivitas Terbaru (Cols 4) */}
        <div className="lg:col-span-4 rounded-3xl glass-apple-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-sky-600" />
              <h4 className="text-xs font-black text-slate-900 tracking-tight">
                Aktivitas Terbaru
              </h4>
            </div>
            <button
              type="button"
              onClick={() => onNavigate?.('gl', 'gl-general')}
              className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-0.5 cursor-pointer"
            >
              <span>Lihat Semua</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3 pt-1">
            {recentJournals.length === 0 && <p className="text-xs text-slate-500">Belum ada jurnal pada rentang penggaris ini.</p>}
            {recentJournals.map((journal) => (
              <div key={journal.id} className="flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 truncate">{journal.description}</div>
                  <div className="text-[10px] text-slate-400">{journal.date} · {journal.journal_number}</div>
                </div>
                <span className="font-black text-slate-800 text-xs shrink-0">{formatVal(journal.total_debit)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Card 3: Insight & Rekomendasi (Beta Badge) (Cols 4) */}
        <div className="lg:col-span-4 rounded-3xl glass-apple-card p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <h4 className="text-xs font-black text-slate-900 tracking-tight">
                Insight & Rekomendasi
              </h4>
            </div>
            <span className="text-[10px] font-bold text-emerald-700 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200">
              Beta
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/60 border border-white/80 space-y-2 flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100/70 text-emerald-700 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              Pada penggaris ini penerimaan {formatVal(activeTab === 'Overview' ? revValue : sumOf(chartData, 'cashIn'))} dan piutang yang masih terbuka {formatVal(openReceivable)}. Angka ini diambil dari jurnal dan sisa faktur, bukan dari contoh.
            </p>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => onNavigate?.('gl', 'gl-income-statement')}
              className="px-4 py-2 rounded-2xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <span>Lihat Detail</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};
