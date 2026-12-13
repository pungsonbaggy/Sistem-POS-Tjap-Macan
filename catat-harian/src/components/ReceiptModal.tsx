import { useState } from 'react';
import { CheckCircle2, Printer, X } from 'lucide-react';
import type { DailyLog } from '../types';
import { formatDateTimeID, formatIDR } from '../lib/helpers';
import tjapMacanLogo from '../assets/tjap-macan-logo.jpg';

interface ReceiptModalProps {
  log: DailyLog | null;
  onClose: () => void;
  justSaved?: boolean;
}

const WIDTH_STORAGE_KEY = 'tjap_macan_printer_width';

function getInitialWidth(): '58mm' | '80mm' {
  try {
    const saved = localStorage.getItem(WIDTH_STORAGE_KEY);
    return saved === '80mm' ? '80mm' : '58mm';
  } catch {
    return '58mm';
  }
}

function getReceiptNo(id: string): string {
  const digits = id.replace(/\D/g, '');
  const tail = digits.slice(-6) || '000001';
  return `TM-${tail}`;
}

export function ReceiptModal({ log, onClose, justSaved = false }: ReceiptModalProps) {
  const [printerWidth, setPrinterWidth] = useState<'58mm' | '80mm'>(getInitialWidth);

  if (!log) return null;

  const is80 = printerWidth === '80mm';
  const receiptNo = getReceiptNo(log.id);
  const paymentLabel = log.paymentMethod === 'cash' ? 'Tunai (Cash)' : 'Transfer Bank (BCA)';

  const handleWidthChange = (w: '58mm' | '80mm') => {
    setPrinterWidth(w);
    try {
      localStorage.setItem(WIDTH_STORAGE_KEY, w);
    } catch {
      // ignore storage errors
    }
  };

  const handlePrint = () => {
    document.documentElement.style.setProperty('--receipt-width', printerWidth);
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D140E]/60 p-3 sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-[#D97724]/30 bg-[#F6E9D2] shadow-2xl"
      >
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#8A5624]/15 bg-white px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            {justSaved && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
            <h2 className="text-sm sm:text-base font-extrabold text-[#1D140E] truncate">
              {justSaved ? 'Transaksi Tersimpan' : `Struk ${receiptNo}`}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="inline-flex rounded-full bg-[#FAF2E2] p-0.5 border border-[#8A5624]/18">
              <button
                type="button"
                onClick={() => handleWidthChange('58mm')}
                className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold transition ${
                  !is80 ? 'bg-[#1D140E] text-white' : 'text-[#624D3C]'
                }`}
              >
                58mm
              </button>
              <button
                type="button"
                onClick={() => handleWidthChange('80mm')}
                className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold transition ${
                  is80 ? 'bg-[#1D140E] text-white' : 'text-[#624D3C]'
                }`}
              >
                80mm
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup struk"
              className="rounded-full p-1.5 text-[#624D3C] transition hover:bg-[#FAF2E2] hover:text-[#1D140E]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Thermal Paper Container (grows automatically for unlimited items) */}
        <div className="flex-1 overflow-y-auto px-4 py-5">
          <div className="flex justify-center items-start">
            <div
              id="thermal-receipt-print"
              className={`h-fit shrink-0 w-full rounded-2xl border border-dashed border-[#8A5624]/35 bg-white p-5 text-[#1D140E] shadow-md ${
                is80 ? 'max-w-[340px]' : 'max-w-[285px]'
              }`}
            >
              <div className="flex flex-col items-center text-center border-b border-dashed border-neutral-300 pb-3.5">
                <img
                  src={tjapMacanLogo}
                  alt="Logo Tjap Macan"
                  className="h-14 w-14 rounded-full object-cover border-2 border-[#D97724]/35 mb-2"
                />
                <p className="font-heritage text-base font-bold leading-tight">Tjap Macan</p>
                <p className="text-[11px] text-neutral-600 mt-0.5">@tjapmacancoffee</p>
              </div>

              <div className="my-3 space-y-1.5 border-b border-dashed border-neutral-300 pb-3 text-[11px]">
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-500">No. Struk</span>
                  <span className="font-num font-bold">{receiptNo}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-500">Waktu</span>
                  <span className="font-num">{formatDateTimeID(log.createdAt)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-500">Pelanggan</span>
                  <span className="font-bold text-right truncate max-w-[160px]">
                    {log.customerName || 'Pelanggan'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-500">Kasir</span>
                  <span className="font-bold text-right truncate max-w-[160px]">
                    {log.cashierName || log.recordedBy || 'Fasya'}
                  </span>
                </div>
              </div>

              {/* Order Items List */}
              <div className="space-y-2.5 border-b border-dashed border-neutral-300 pb-3 text-xs">
                {log.items.map((item) => (
                  <div key={item.cartKey} className="space-y-0.5">
                    <div className="flex justify-between gap-3 font-semibold">
                      <span className="leading-snug">
                        {item.name}
                        {item.variantName ? ` (${item.variantName})` : ''}
                      </span>
                      <span className="font-num shrink-0 font-bold">
                        {formatIDR(item.unitPrice * item.qty)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 text-[11px] text-neutral-500">
                      <span className="font-num">
                        {item.qty} x {formatIDR(item.unitPrice)}
                      </span>
                      {item.note && (
                        <span className="italic text-right truncate max-w-[140px]">
                          &quot;{item.note}&quot;
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Summary & Change */}
              <div className="my-3 space-y-1.5 text-xs">
                {log.discountAmount && log.discountAmount > 0 && (
                  <>
                    <div className="flex justify-between text-neutral-600">
                      <span>Subtotal</span>
                      <span className="font-num font-semibold">
                        {formatIDR(log.subtotal ?? log.total + log.discountAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Diskon ({log.promoName || 'Promo'})</span>
                      <span className="font-num">-{formatIDR(log.discountAmount)}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between text-sm font-extrabold border-t border-neutral-200 pt-1.5">
                  <span>TOTAL</span>
                  <span className="font-num">{formatIDR(log.total)}</span>
                </div>
                <div className="flex justify-between text-[11px] text-neutral-600 pt-1">
                  <span>{paymentLabel}</span>
                  <span className="font-num font-semibold">{formatIDR(log.amountPaid)}</span>
                </div>
                {log.paymentMethod === 'cash' && (
                  <div className="flex justify-between text-xs font-extrabold text-emerald-700 bg-emerald-50 rounded-lg px-2 py-1">
                    <span>Kembalian</span>
                    <span className="font-num">{formatIDR(log.changeAmount)}</span>
                  </div>
                )}
                {log.note && (
                  <p className="pt-1 text-[10px] italic text-neutral-500">
                    Catatan: {log.note}
                  </p>
                )}
              </div>

              <div className="border-t border-dashed border-neutral-300 pt-3 text-center text-[11px] text-neutral-600 whitespace-pre-line leading-relaxed">
                {'Terima kasih sudah singgah di Tjap Macan!\nSampai jumpa di tegukan berikutnya.'}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex shrink-0 items-center gap-3 border-t border-[#8A5624]/15 bg-white px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full border border-[#8A5624]/25 bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-[#1D140E] transition hover:bg-[#FAF2E2]"
          >
            Selesai
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#D97724] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-[#B55B10] active:scale-[0.98]"
          >
            <Printer className="h-4 w-4" />
            <span>Cetak Struk</span>
          </button>
        </div>
      </div>
    </div>
  );
}
