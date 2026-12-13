import { useEffect, useState } from 'react';
import { Check, Copy, Landmark, ShieldCheck } from 'lucide-react';
import { ThreeMacanBadge } from './ThreeMacanBadge';

export function BankTransferPage() {
  const accountNumber = '2940798054';
  const [copied, setCopied] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setReady(true), 220);
    return () => clearTimeout(id);
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(accountNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Fallback copy
      const el = document.createElement('textarea');
      el.value = accountNumber;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  if (!ready) {
    return (
      <div className="mx-auto max-w-4xl space-y-5 pb-10">
        <div className="h-72 rounded-3xl skeleton-shimmer" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-28 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      {/* Interactive BCA Transfer Showcase with Three.js Tjap Macan Logo */}
      <section className="leopard-accent relative overflow-hidden rounded-3xl border border-[#D97724]/35 p-4 sm:p-8 text-white shadow-2xl">
        <div className="grid grid-cols-1 items-center gap-4 sm:gap-6 md:grid-cols-12">
          <div className="md:col-span-5 flex flex-col items-center justify-center">
            <ThreeMacanBadge size={180} />
            <span className="mt-1 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#ECA036]">
              Official Tjap Macan 3D Emblem
            </span>
          </div>

          <div className="md:col-span-7 space-y-3 sm:space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#00529C] px-3.5 py-1 text-xs font-extrabold text-white shadow-sm">
              <Landmark className="h-3.5 w-3.5" />
              <span>BANK BCA (TRANSFER RESMI)</span>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#ECA036]">
                Nomor Rekening Pembayaran
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <span className="font-num text-3xl sm:text-4xl font-extrabold tracking-wide text-white">
                  {accountNumber}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#D97724] px-4 py-2 text-xs font-extrabold text-white shadow-md transition hover:bg-[#B55B10] active:scale-95"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  <span>{copied ? 'Nomor Tersalin' : 'Salin Rekening'}</span>
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#ECA036]">
                Penerima Resmi
              </p>
              <p className="font-heritage text-xl font-bold text-[#FAF2E2]">Tjap Macan</p>
              <p className="text-xs text-[#FAF2E2]/80">
                Pastikan nominal transfer sesuai total pesanan dan tunjukkan bukti transfer ke
                kasir.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Guide Cards with Card Hover */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card-hover rounded-2xl border border-[#8A5624]/16 bg-white p-5 space-y-1.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#D97724]/15 font-num text-xs font-extrabold text-[#B55B10]">
            1
          </span>
          <h3 className="text-sm font-extrabold text-[#1D140E]">Salin Nomor BCA</h3>
          <p className="text-xs text-[#624D3C] leading-relaxed">
            Klik tombol Salin Rekening untuk menyalin nomor <strong>2940798054</strong> tanpa
            salah ketik.
          </p>
        </div>

        <div className="card-hover rounded-2xl border border-[#8A5624]/16 bg-white p-5 space-y-1.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#D97724]/15 font-num text-xs font-extrabold text-[#B55B10]">
            2
          </span>
          <h3 className="text-sm font-extrabold text-[#1D140E]">Transfer Sesuai Total</h3>
          <p className="text-xs text-[#624D3C] leading-relaxed">
            Lakukan transfer melalui m-Banking atau ATM sesuai total tagihan yang disebutkan kasir.
          </p>
        </div>

        <div className="card-hover rounded-2xl border border-[#8A5624]/16 bg-white p-5 space-y-1.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 font-num text-xs font-extrabold text-emerald-800">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <h3 className="text-sm font-extrabold text-[#1D140E]">Simpan Bukti Foto</h3>
          <p className="text-xs text-[#624D3C] leading-relaxed">
            Kasir memfoto bukti transfer untuk dicatat otomatis ke sistem dan laporan Excel.
          </p>
        </div>
      </section>
    </div>
  );
}
