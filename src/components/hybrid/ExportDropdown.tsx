import React, { useState, useRef, useEffect } from 'react';
import { Download, FileSpreadsheet, FileText, Code2, Printer, ChevronDown } from 'lucide-react';
import { exportToCsv, exportToExcel, exportToJson, printTableReport, ExportColumn } from '../../utils/exportUtils';

interface ExportDropdownProps<T> {
  filename: string;
  sheetName?: string;
  title: string;
  subtitle?: string;
  columns: ExportColumn<T>[];
  data: T[];
  companyName?: string;
  className?: string;
}

export function ExportDropdown<T>({
  filename,
  sheetName = 'Data',
  title,
  subtitle = 'Laporan Lengkap',
  columns,
  data,
  companyName,
  className = '',
}: ExportDropdownProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={`relative inline-block text-left ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-zinc-400"
      >
        <Download className="w-3.5 h-3.5 text-zinc-500" />
        <span>Ekspor ({data.length})</span>
        <ChevronDown className={`w-3 h-3 text-zinc-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-1.5 w-52 rounded-2xl bg-white shadow-xl ring-1 ring-black/5 border border-zinc-100 py-1.5 animate-in fade-in zoom-in-95 duration-100">
          <div className="px-3 py-1.5 border-b border-zinc-100 mb-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Pilih Format Ekspor</p>
          </div>

          <button
            onClick={() => {
              exportToExcel(filename, sheetName, columns, data);
              setIsOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors text-left"
          >
            <div className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <FileSpreadsheet className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="font-medium">Excel (.xls)</div>
              <div className="text-[11px] text-zinc-400">Tabel berwarna dan batang grafik</div>
            </div>
          </button>

          <button
            onClick={() => {
              exportToCsv(filename, columns, data);
              setIsOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-700 hover:bg-blue-50 hover:text-blue-700 transition-colors text-left"
          >
            <div className="w-6 h-6 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
              <FileText className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="font-medium">CSV (.csv)</div>
              <div className="text-[11px] text-zinc-400">Kolom berkutip, angka rata kanan</div>
            </div>
          </button>

          <button
            onClick={() => {
              exportToJson(filename, data);
              setIsOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-700 hover:bg-purple-50 hover:text-purple-700 transition-colors text-left"
          >
            <div className="w-6 h-6 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
              <Code2 className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="font-medium">JSON Data (.json)</div>
              <div className="text-[11px] text-zinc-400">Struktur data lengkap</div>
            </div>
          </button>

          <div className="border-t border-zinc-100 my-1" />

          <button
            onClick={() => {
              printTableReport(title, subtitle, columns, data, companyName);
              setIsOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-700 hover:bg-zinc-100 text-left"
          >
            <div className="w-6 h-6 rounded-lg bg-zinc-100 text-zinc-700 flex items-center justify-center">
              <Printer className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="font-medium">Cetak / Simpan PDF</div>
              <div className="text-[11px] text-zinc-400">Dialog cetak siap pakai</div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
