import { motion, AnimatePresence } from 'framer-motion';
import { Printer, X, CheckCircle2 } from 'lucide-react';
import type { StoreSettings, Transaction } from '../types/pos';
import { formatDateTimeID, formatIDR } from '../lib/storage';
import tjapMacanLogo from '../assets/tjap-macan-logo.jpg';

interface ReceiptModalProps {
  transaction: Transaction | null;
  settings: StoreSettings;
  onClose: () => void;
  justPaid?: boolean;
}

const PAYMENT_LABEL: Record<Transaction['paymentMethod'], string> = {
  cash: 'Tunai (Cash)',
  qris: 'QRIS',
  transfer: 'Transfer Bank',
  card: 'Kartu / EDC',
};

export function ReceiptModal({ transaction, settings, onClose, justPaid = false }: ReceiptModalProps) {
  if (!transaction) return null;

  const is80 = settings.printerWidth === '80mm';

  const handlePrint = () => {
    document.documentElement.style.setProperty('--receipt-width', settings.printerWidth);
    window.print();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D140E]/60 p-4 backdrop-blur-xs"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 18 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          onClick={(e) => e.stopPropagation()}
          className="relative flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-[#D97724]/30 bg-[#F6E9D2] shadow-2xl"
        >
          {/* Modal Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-[#8A5624]/15 bg-white px-5 py-3.5">
            <div className="flex items-center gap-2 min-w-0">
              {justPaid && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
              <h2 className="text-base font-extrabold text-[#1D140E] truncate">
                {justPaid ? 'Pembayaran Lunas!' : `Struk ${transaction.receiptNo}`}
              </h2>
              {transaction.queueNo && (
                <span className="rounded-full bg-[#D97724]/15 px-2 py-0.5 text-[11px] font-extrabold text-[#B55B10]">
                  Antrean #{transaction.queueNo}
                </span>
              )}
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

          {/* Scrollable Thermal Paper Container — items-start + h-fit guarantees paper grows infinitely! */}
          <div className="flex-1 overflow-y-auto px-5 py-6">
            <div className="flex justify-center items-start">
              <div
                id="thermal-receipt-print"
                className={`h-fit shrink-0 w-full rounded-2xl border border-dashed border-[#8A5624]/35 bg-white p-5 text-[#1D140E] shadow-md ${
                  is80 ? 'max-w-[340px]' : 'max-w-[290px]'
                }`}
              >
                <div className="flex flex-col items-center text-center border-b border-dashed border-neutral-300 pb-3.5">
                  <img
                    src={tjapMacanLogo}
                    alt="Logo Kafe Tjap Macan"
                    className="h-16 w-16 rounded-full object-cover border-2 border-[#D97724]/35 mb-2"
                  />
                  <p className="font-heritage text-base font-bold leading-tight">{settings.storeName}</p>
                  <p className="text-[11px] text-neutral-600 mt-0.5">{settings.address}</p>
                  <p className="text-[11px] text-neutral-600">
                    {settings.phone} {settings.instagram ? `• ${settings.instagram}` : ''}
                  </p>
                </div>

                <div className="my-3 space-y-1.5 border-b border-dashed border-neutral-300 pb-3 text-[11px]">
                  <div className="flex justify-between gap-2">
                    <span className="text-neutral-500">No. Struk</span>
                    <span className="font-num font-bold">{transaction.receiptNo}</span>
                  </div>
                  {transaction.queueNo && (
                    <div className="flex justify-between gap-2">
                      <span className="text-neutral-500">No. Antrean</span>
                      <span className="font-num font-bold text-[#C81D1D]">#{transaction.queueNo}</span>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <span className="text-neutral-500">Waktu</span>
                    <span className="font-num">{formatDateTimeID(transaction.createdAt)}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-neutral-500">Tipe</span>
                    <span className="font-semibold uppercase text-right">
                      {transaction.orderType === 'dine-in' ? 'Dine-In' : 'Takeaway'} •{' '}
                      {transaction.tableOrCustomer || '-'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-neutral-500">Kasir Bertugas</span>
                    <span className="font-bold text-right">{transaction.cashierName}</span>
                  </div>
                </div>

                {/* Unlimited Order Items List */}
                <div className="space-y-2.5 border-b border-dashed border-neutral-300 pb-3 text-xs">
                  {transaction.items.map((item) => (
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
                          <span className="italic text-right truncate max-w-[150px]">
                            "{item.note}"
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Summary & Change */}
                <div className="my-3 space-y-1.5 text-xs">
                  <div className="flex justify-between text-neutral-600">
                    <span>Subtotal</span>
                    <span className="font-num font-semibold">{formatIDR(transaction.subtotal)}</span>
                  </div>
                  {transaction.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Diskon</span>
                      <span className="font-num font-semibold">-{formatIDR(transaction.discountAmount)}</span>
                    </div>
                  )}
                  {transaction.serviceAmount > 0 && (
                    <div className="flex justify-between text-neutral-600">
                      <span>Service</span>
                      <span className="font-num">{formatIDR(transaction.serviceAmount)}</span>
                    </div>
                  )}
                  {transaction.taxAmount > 0 && (
                    <div className="flex justify-between text-neutral-600">
                      <span>Pajak</span>
                      <span className="font-num">{formatIDR(transaction.taxAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-neutral-300 pt-2 text-sm font-extrabold">
                    <span>TOTAL</span>
                    <span className="font-num">{formatIDR(transaction.total)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-neutral-600 pt-1">
                    <span>{PAYMENT_LABEL[transaction.paymentMethod]}</span>
                    <span className="font-num font-semibold">{formatIDR(transaction.amountPaid)}</span>
                  </div>
                  {transaction.paymentMethod === 'cash' && (
                    <div className="flex justify-between text-xs font-extrabold text-emerald-700 bg-emerald-50 rounded-lg px-2 py-1">
                      <span>Kembalian</span>
                      <span className="font-num">{formatIDR(transaction.changeAmount)}</span>
                    </div>
                  )}
                </div>

                <div className="border-t border-dashed border-neutral-300 pt-3 text-center text-[11px] text-neutral-600 whitespace-pre-line leading-relaxed">
                  {settings.receiptFooter}
                </div>
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex shrink-0 items-center gap-3 border-t border-[#8A5624]/15 bg-white px-5 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-full border border-[#8A5624]/25 bg-white px-4 py-2.5 text-sm font-bold text-[#1D140E] transition hover:bg-[#FAF2E2]"
            >
              Selesai
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#D97724] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#B55B10] active:scale-[0.98]"
            >
              <Printer className="h-4 w-4" />
              <span>Cetak Struk</span>
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
