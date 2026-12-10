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
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1512]/55 p-4 backdrop-blur-xs"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 18 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          onClick={(e) => e.stopPropagation()}
          className="relative flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-[#785A3C]/20 bg-[#FAF5EA] shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-[#785A3C]/14 bg-white px-5 py-3.5">
            <div className="flex items-center gap-2">
              {justPaid && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
              <h2 className="text-base font-bold text-[#1C1512]">
                {justPaid ? 'Pembayaran Berhasil!' : `Struk ${transaction.receiptNo}`}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup struk"
              className="rounded-full p-1.5 text-[#68594E] transition hover:bg-[#F4ECE0] hover:text-[#1C1512]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="overflow-y-auto p-5 flex justify-center">
            <div
              id="thermal-receipt-print"
              className={`w-full rounded-xl border border-dashed border-[#785A3C]/30 bg-white p-5 text-[#1C1512] shadow-xs ${
                is80 ? 'max-w-[340px]' : 'max-w-[270px]'
              }`}
            >
              <div className="flex flex-col items-center text-center border-b border-dashed border-neutral-300 pb-3">
                <img
                  src={tjapMacanLogo}
                  alt="Logo Kafe Tjap Macan"
                  className="h-16 w-16 rounded-full object-cover border border-[#C81D1D]/30 mb-2"
                />
                <p className="font-heritage text-base font-bold leading-tight">{settings.storeName}</p>
                <p className="text-[11px] text-neutral-600 mt-0.5">{settings.address}</p>
                <p className="text-[11px] text-neutral-600">
                  {settings.phone} {settings.instagram ? `• ${settings.instagram}` : ''}
                </p>
              </div>

              <div className="my-2.5 space-y-1 border-b border-dashed border-neutral-300 pb-2.5 text-[11px] font-mono-num">
                <div className="flex justify-between">
                  <span className="text-neutral-500">No. Struk</span>
                  <span className="font-semibold">{transaction.receiptNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Waktu</span>
                  <span>{formatDateTimeID(transaction.createdAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Tipe</span>
                  <span className="uppercase">
                    {transaction.orderType === 'dine-in' ? 'Dine-In' : 'Takeaway'} •{' '}
                    {transaction.tableOrCustomer || '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Kasir</span>
                  <span>{transaction.cashierName}</span>
                </div>
              </div>

              <div className="space-y-2 border-b border-dashed border-neutral-300 pb-2.5 text-xs">
                {transaction.items.map((item) => (
                  <div key={item.cartKey}>
                    <div className="flex justify-between font-medium">
                      <span>
                        {item.name}
                        {item.variantName ? ` (${item.variantName})` : ''}
                      </span>
                      <span className="font-mono-num">{formatIDR(item.unitPrice * item.qty)}</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-neutral-500 font-mono-num">
                      <span>
                        {item.qty} x {formatIDR(item.unitPrice)}
                      </span>
                      {item.note && <span className="italic truncate max-w-[140px]">"{item.note}"</span>}
                    </div>
                  </div>
                ))}
              </div>

              <div className="my-2.5 space-y-1 text-xs font-mono-num">
                <div className="flex justify-between text-neutral-600">
                  <span>Subtotal</span>
                  <span>{formatIDR(transaction.subtotal)}</span>
                </div>
                {transaction.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Diskon</span>
                    <span>-{formatIDR(transaction.discountAmount)}</span>
                  </div>
                )}
                {transaction.serviceAmount > 0 && (
                  <div className="flex justify-between text-neutral-600">
                    <span>Service</span>
                    <span>{formatIDR(transaction.serviceAmount)}</span>
                  </div>
                )}
                {transaction.taxAmount > 0 && (
                  <div className="flex justify-between text-neutral-600">
                    <span>Pajak</span>
                    <span>{formatIDR(transaction.taxAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-neutral-300 pt-1.5 text-sm font-bold">
                  <span>TOTAL</span>
                  <span>{formatIDR(transaction.total)}</span>
                </div>
                <div className="flex justify-between text-[11px] text-neutral-600 pt-1">
                  <span>{PAYMENT_LABEL[transaction.paymentMethod]}</span>
                  <span>{formatIDR(transaction.amountPaid)}</span>
                </div>
                {transaction.paymentMethod === 'cash' && (
                  <div className="flex justify-between text-[11px] font-semibold">
                    <span>Kembalian</span>
                    <span>{formatIDR(transaction.changeAmount)}</span>
                  </div>
                )}
              </div>

              <div className="border-t border-dashed border-neutral-300 pt-3 text-center text-[11px] text-neutral-600 whitespace-pre-line">
                {settings.receiptFooter}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-[#785A3C]/14 bg-white px-5 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-full border border-[#785A3C]/25 bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1512] transition hover:bg-[#FAF5EA]"
            >
              Selesai
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#C81D1D] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#A61414] active:scale-[0.98]"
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
