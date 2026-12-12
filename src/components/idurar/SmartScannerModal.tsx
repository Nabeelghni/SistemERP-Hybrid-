import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Camera,
  UploadCloud,
  Sparkles,
  CheckCircle2,
  FileText,
  RefreshCw,
  Edit3,
  AlertCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import { ScannedDocumentResult, ChartOfAccount } from '../../types/idurarErp';

interface SmartScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveDocument: (doc: ScannedDocumentResult) => void;
  coa: ChartOfAccount[];
  currencySymbol: string;
}

export const SmartScannerModal: React.FC<SmartScannerModalProps> = ({
  isOpen,
  onClose,
  onSaveDocument,
  coa,
  currencySymbol,
}) => {
  const [mode, setMode] = useState<'upload' | 'camera'>('upload');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [scannedResult, setScannedResult] = useState<ScannedDocumentResult | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Preset demo invoices for instantaneous test
  const demoPresets: ScannedDocumentResult[] = [
    {
      doc_type: 'PURCHASE_INVOICE',
      entity_name: 'PT Bayer CropScience Indonesia',
      doc_number: 'INV-BAYER-2026-881',
      date: '2026-11-03',
      subtotal: 3500000,
      tax: 385000,
      total: 3885000,
      suggested_account_code: '1-1410',
      suggested_bu: 'SERVICE',
      confidence: 0.96,
      items: [
        { description: 'Premise 200 SC Termiticide 1L', qty: 4, unit_price: 875000, total: 3500000 },
      ],
      raw_text: 'PT Bayer CropScience - Termiticide Order - Subtotal: 3.500.000 - PPN: 385.000 - Total: 3.885.000',
    },
    {
      doc_type: 'EXPENSE_RECEIPT',
      entity_name: 'PLN Distribusi Jakarta Pusat',
      doc_number: 'PLN-NOV-2026-091',
      date: '2026-11-03',
      subtotal: 1250000,
      tax: 0,
      total: 1250000,
      suggested_account_code: '6-2000',
      suggested_bu: 'COMMON',
      confidence: 0.98,
      items: [
        { description: 'Token Tagihan Listrik Gedung Kantor Bulan November', qty: 1, unit_price: 1250000, total: 1250000 },
      ],
      raw_text: 'PLN Persero - Bukti Pelunasan Listrik Pascabayar - IDPEL: 531092819 - Total: Rp 1.250.000',
    },
  ];

  // Start Camera
  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
      }
    } catch (err: any) {
      console.warn('Camera access denied or unavailable:', err);
      setCameraError('Kamera tidak dapat diakses pada browser ini. Silakan gunakan tab Unggah Berkas.');
      setMode('upload');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
      setCameraActive(false);
    }
  };

  const handleCapture = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg');
      setImagePreview(dataUrl);
      stopCamera();
      simulateOcrProcessing(demoPresets[0]);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setImagePreview(event.target?.result as string);
      // Pick appropriate demo preset based on file or default
      simulateOcrProcessing(demoPresets[0]);
    };
    reader.readAsDataURL(file);
  };

  const simulateOcrProcessing = (preset: ScannedDocumentResult) => {
    setIsProcessing(true);
    setTimeout(() => {
      setScannedResult({ ...preset });
      setIsProcessing(false);
    }, 700);
  };

  const handleLoadPreset = (preset: ScannedDocumentResult) => {
    setImagePreview(null);
    stopCamera();
    simulateOcrProcessing(preset);
  };

  const handleSave = () => {
    if (!scannedResult) return;
    onSaveDocument(scannedResult);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setImagePreview(null);
      setScannedResult(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl border border-zinc-200 flex flex-col">
        {/* Modal Header */}
        <div className="p-5 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-100 text-blue-700">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-zinc-900 text-base">Smart Scanner Nota & Faktur</h3>
              <p className="text-xs text-zinc-500">Pindai dokumen via kamera atau berkas, verifikasi isi, lalu bukukan</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Quick Demo Test Presets */}
          <div className="bg-zinc-50 border border-zinc-200/80 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-zinc-700 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-blue-600" /> Contoh Sampel Cepat:
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleLoadPreset(demoPresets[0])}
                className="px-2.5 py-1 rounded-lg bg-white border border-zinc-200 text-zinc-700 font-medium hover:bg-zinc-100 transition-all cursor-pointer"
              >
                1. Faktur Pembelian Bahan (Bayer)
              </button>
              <button
                type="button"
                onClick={() => handleLoadPreset(demoPresets[1])}
                className="px-2.5 py-1 rounded-lg bg-white border border-zinc-200 text-zinc-700 font-medium hover:bg-zinc-100 transition-all cursor-pointer"
              >
                2. Kuitansi Beban Listrik (PLN)
              </button>
            </div>
          </div>

          {/* Scanner Input Selectors: Camera vs Upload */}
          {!scannedResult && (
            <div className="space-y-4">
              <div className="flex bg-zinc-100 p-1 rounded-xl text-xs font-semibold w-fit">
                <button
                  type="button"
                  onClick={() => {
                    setMode('upload');
                    stopCamera();
                  }}
                  className={`px-4 py-1.5 rounded-lg transition-all ${
                    mode === 'upload' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
                  }`}
                >
                  Unggah Berkas (JPG, PNG, PDF)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('camera');
                    startCamera();
                  }}
                  className={`px-4 py-1.5 rounded-lg transition-all ${
                    mode === 'camera' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
                  }`}
                >
                  Kamera Langsung
                </button>
              </div>

              {/* Mode Upload File */}
              {mode === 'upload' && (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-zinc-300 hover:border-blue-500 rounded-3xl p-10 text-center cursor-pointer bg-zinc-50/50 hover:bg-blue-50/20 transition-all space-y-3"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-zinc-900">Klik untuk memilih atau seret berkas nota ke sini</p>
                    <p className="text-xs text-zinc-400 mt-1">Mendukung format gambar faktur/kuitansi atau dokumen PDF</p>
                  </div>
                </div>
              )}

              {/* Mode Camera Live */}
              {mode === 'camera' && (
                <div className="space-y-3">
                  {cameraError && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-xs">
                      {cameraError}
                    </div>
                  )}
                  <div className="relative bg-zinc-950 rounded-3xl overflow-hidden aspect-video flex items-center justify-center">
                    <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                    <div className="absolute inset-x-0 bottom-4 flex justify-center">
                      <button
                        type="button"
                        onClick={handleCapture}
                        className="px-5 py-2.5 rounded-full bg-white text-zinc-900 font-bold text-xs shadow-lg hover:bg-zinc-100 flex items-center gap-2 cursor-pointer"
                      >
                        <Camera className="w-4 h-4 text-blue-600" /> Ambil Foto Nota
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* OCR Processing Spinner */}
          {isProcessing && (
            <div className="py-12 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
              <p className="text-sm font-semibold text-zinc-800">Menganalisis & Mengekstrak Dokumen...</p>
              <p className="text-xs text-zinc-400">Membaca nomor faktur, vendor, item barang, tanggal, dan nilai pajak</p>
            </div>
          )}

          {/* Editable Document Result Form */}
          {scannedResult && !isProcessing && (
            <div className="space-y-5 animate-in fade-in duration-300">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span className="font-bold text-zinc-900 text-sm">Hasil Ekstraksi Dokumen Terpindai</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Akurasi {Math.round((scannedResult.confidence ?? 0.95) * 100)}%
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setScannedResult(null)}
                  className="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
                >
                  Pindai Ulang
                </button>
              </div>

              {/* Form Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Jenis Dokumen</label>
                  <select
                    value={scannedResult.doc_type}
                    onChange={(e) =>
                      setScannedResult({ ...scannedResult, doc_type: e.target.value as any })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-900"
                  >
                    <option value="PURCHASE_INVOICE">Faktur Pembelian (Hutang A/P)</option>
                    <option value="EXPENSE_RECEIPT">Kuitansi Pengeluaran Beban Kas</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Nama Pihak / Vendor</label>
                  <input
                    type="text"
                    value={scannedResult.entity_name}
                    onChange={(e) => setScannedResult({ ...scannedResult, entity_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Nomor Nota / Faktur</label>
                  <input
                    type="text"
                    value={scannedResult.doc_number}
                    onChange={(e) => setScannedResult({ ...scannedResult, doc_number: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Tanggal Dokumen</label>
                  <input
                    type="date"
                    value={scannedResult.date}
                    onChange={(e) => setScannedResult({ ...scannedResult, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Klasifikasi Akun Lawan (CoA)</label>
                  <select
                    value={scannedResult.suggested_account_code}
                    onChange={(e) => setScannedResult({ ...scannedResult, suggested_account_code: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-900"
                  >
                    {coa.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} — {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Unit Bisnis (BU)</label>
                  <select
                    value={scannedResult.suggested_bu}
                    onChange={(e) => setScannedResult({ ...scannedResult, suggested_bu: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-900"
                  >
                    <option value="MATERIAL">MATERIAL</option>
                    <option value="SERVICE">SERVICE (JASA)</option>
                    <option value="COMMON">COMMON (UMUM)</option>
                  </select>
                </div>
              </div>

              {/* Itemized Table */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-zinc-700">Rincian Item Nota Terbaca</label>
                <div className="bg-zinc-50 border border-zinc-200/80 rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-zinc-100 text-zinc-600 font-semibold border-b border-zinc-200">
                      <tr>
                        <th className="p-2.5">Deskripsi</th>
                        <th className="p-2.5 text-right w-20">Qty</th>
                        <th className="p-2.5 text-right w-32">Harga Satuan</th>
                        <th className="p-2.5 text-right w-36">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200/60 font-medium">
                      {scannedResult.items.map((it, idx) => (
                        <tr key={idx}>
                          <td className="p-2.5">
                            <input
                              type="text"
                              value={it.description}
                              onChange={(e) => {
                                const newItems = [...scannedResult.items];
                                newItems[idx].description = e.target.value;
                                setScannedResult({ ...scannedResult, items: newItems });
                              }}
                              className="w-full bg-white px-2 py-1 rounded-md border border-zinc-200 text-xs"
                            />
                          </td>
                          <td className="p-2.5 text-right">
                            <input
                              type="number"
                              value={it.qty}
                              onChange={(e) => {
                                const newItems = [...scannedResult.items];
                                const q = Number(e.target.value) || 0;
                                newItems[idx].qty = q;
                                newItems[idx].total = q * newItems[idx].unit_price;
                                const newTotal = newItems.reduce((s, i) => s + i.total, 0);
                                setScannedResult({ ...scannedResult, items: newItems, subtotal: newTotal, total: newTotal + scannedResult.tax });
                              }}
                              className="w-full bg-white px-2 py-1 rounded-md border border-zinc-200 text-xs text-right font-mono"
                            />
                          </td>
                          <td className="p-2.5 text-right">
                            <input
                              type="number"
                              value={it.unit_price}
                              onChange={(e) => {
                                const newItems = [...scannedResult.items];
                                const p = Number(e.target.value) || 0;
                                newItems[idx].unit_price = p;
                                newItems[idx].total = newItems[idx].qty * p;
                                const newTotal = newItems.reduce((s, i) => s + i.total, 0);
                                setScannedResult({ ...scannedResult, items: newItems, subtotal: newTotal, total: newTotal + scannedResult.tax });
                              }}
                              className="w-full bg-white px-2 py-1 rounded-md border border-zinc-200 text-xs text-right font-mono"
                            />
                          </td>
                          <td className="p-2.5 text-right font-mono font-semibold text-zinc-900">
                            {currencySymbol} {it.total.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Total & Summary */}
              <div className="flex justify-end pt-2">
                <div className="w-64 space-y-1.5 text-xs">
                  <div className="flex justify-between text-zinc-500">
                    <span>Subtotal:</span>
                    <span className="font-mono">{currencySymbol} {scannedResult.subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-zinc-500">
                    <span>Pajak (PPN):</span>
                    <span className="font-mono">{currencySymbol} {scannedResult.tax.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-zinc-900 pt-1.5 border-t border-zinc-200">
                    <span>Total Tagihan:</span>
                    <span className="font-mono text-blue-700">{currencySymbol} {scannedResult.total.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-zinc-100 flex items-center justify-between bg-zinc-50/70">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white border border-zinc-200 text-zinc-700 text-xs font-semibold hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            Batal
          </button>
          {scannedResult && (
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" /> Simpan & Bukukan ke Sistem
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
