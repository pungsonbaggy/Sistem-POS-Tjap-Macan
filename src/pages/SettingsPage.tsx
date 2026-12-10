import React, { useState } from 'react';
import {
  CheckCircle2,
  DatabaseBackup,
  HelpCircle,
  ImagePlus,
  QrCode,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type { PosDatabaseSnapshot, StoreSettings } from '../types/pos';
import { compressImageFile, downloadJSON } from '../lib/storage';
import { InteractiveCard } from '../components/InteractiveCard';

interface SettingsPageProps {
  settings: StoreSettings;
  snapshot: PosDatabaseSnapshot;
  onUpdateSettings: (next: StoreSettings) => void;
  onImportSnapshot: (snap: PosDatabaseSnapshot) => void;
  onClearTransactions: () => void;
  onResetDemo: () => void;
}

export function SettingsPage({
  settings,
  snapshot,
  onUpdateSettings,
  onImportSnapshot,
  onClearTransactions,
  onResetDemo,
}: SettingsPageProps) {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleQrisUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = await compressImageFile(file, 520, 0.85);
    const next = { ...form, qrisImageUrl: img };
    setForm(next);
    onUpdateSettings(next);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as PosDatabaseSnapshot;
      if (parsed && Array.isArray(parsed.menus) && Array.isArray(parsed.categories)) {
        onImportSnapshot(parsed);
        setForm(parsed.settings ?? form);
      }
    } catch {
      // Ignore malformed JSON
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1A1412]">
          Pengaturan Kafe &amp; Cadangan Data
        </h1>
        <p className="text-sm text-[#68594E]">
          Atur identitas struk, jam buka katalog IG, PIN kasir, pajak/service, QRIS statis, dan backup iPad.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Store Settings Form */}
        <form onSubmit={handleSave} className="lg:col-span-7 space-y-5">
          <InteractiveCard className="p-6 space-y-4">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#7A6A5C]">
              Identitas Struk, Kasir &amp; Katalog IG
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#1A1412] mb-1">Nama Kafe</label>
                <input
                  type="text"
                  value={form.storeName}
                  onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                  className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 text-sm focus:border-[#C81D1D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1A1412] mb-1">Nama Kasir Default</label>
                <input
                  type="text"
                  value={form.cashierName}
                  onChange={(e) => setForm({ ...form, cashierName: e.target.value })}
                  className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 text-sm focus:border-[#C81D1D] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#1A1412] mb-1">Tagline Kafe</label>
                <input
                  type="text"
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 text-sm focus:border-[#C81D1D] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#1A1412] mb-1">Alamat Kafe</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 text-sm focus:border-[#C81D1D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1A1412] mb-1">No. HP / Telepon</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 text-sm focus:border-[#C81D1D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1A1412] mb-1">Instagram</label>
                <input
                  type="text"
                  value={form.instagram}
                  onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                  className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 text-sm focus:border-[#C81D1D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1A1412] mb-1">
                  Jam Buka (Tampil di Katalog IG)
                </label>
                <input
                  type="text"
                  value={form.openHours || ''}
                  onChange={(e) => setForm({ ...form, openHours: e.target.value })}
                  placeholder="Setiap Hari • 08:00 – 22:00 WIB"
                  className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 text-sm focus:border-[#C81D1D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1A1412] mb-1">
                  WhatsApp Pemesanan (awalan 62)
                </label>
                <input
                  type="text"
                  value={form.whatsappOrder || ''}
                  onChange={(e) => setForm({ ...form, whatsappOrder: e.target.value })}
                  placeholder="6281234567890"
                  className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 font-num text-sm focus:border-[#C81D1D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1A1412] mb-1">
                  Target Omzet Harian (Rp)
                </label>
                <input
                  type="number"
                  value={form.dailyTarget}
                  onChange={(e) => setForm({ ...form, dailyTarget: Number(e.target.value) || 0 })}
                  className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 font-num text-sm focus:border-[#C81D1D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1A1412] mb-1">
                  Ukuran Kertas Thermal
                </label>
                <select
                  value={form.printerWidth}
                  onChange={(e) =>
                    setForm({ ...form, printerWidth: e.target.value as '58mm' | '80mm' })
                  }
                  className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 text-sm focus:border-[#C81D1D] focus:outline-none"
                >
                  <option value="58mm">58mm (Kertas Kasir Mini)</option>
                  <option value="80mm">80mm (Kertas Kasir Lebar)</option>
                </select>
              </div>
            </div>

            {/* Tax, Service & Cashier PIN */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#785A3C]/12 pt-4">
              <div className="rounded-2xl bg-[#FAF5EA]/70 p-3.5 space-y-2">
                <label className="flex items-center justify-between text-xs font-bold text-[#1A1412] cursor-pointer">
                  <span>Aktifkan Pajak / PB1 (%)</span>
                  <input
                    type="checkbox"
                    checked={form.taxEnabled}
                    onChange={(e) => setForm({ ...form, taxEnabled: e.target.checked })}
                    className="accent-[#C81D1D] h-4 w-4"
                  />
                </label>
                <input
                  type="number"
                  disabled={!form.taxEnabled}
                  value={form.taxPercent}
                  onChange={(e) => setForm({ ...form, taxPercent: Number(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-[#785A3C]/18 bg-white px-3 py-1.5 font-num text-xs disabled:opacity-50"
                />
              </div>

              <div className="rounded-2xl bg-[#FAF5EA]/70 p-3.5 space-y-2">
                <label className="flex items-center justify-between text-xs font-bold text-[#1A1412] cursor-pointer">
                  <span>Aktifkan Service Charge (%)</span>
                  <input
                    type="checkbox"
                    checked={form.serviceEnabled}
                    onChange={(e) => setForm({ ...form, serviceEnabled: e.target.checked })}
                    className="accent-[#C81D1D] h-4 w-4"
                  />
                </label>
                <input
                  type="number"
                  disabled={!form.serviceEnabled}
                  value={form.servicePercent}
                  onChange={(e) => setForm({ ...form, servicePercent: Number(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-[#785A3C]/18 bg-white px-3 py-1.5 font-num text-xs disabled:opacity-50"
                />
              </div>

              <div className="rounded-2xl bg-[#FAF5EA]/70 p-3.5 space-y-2 sm:col-span-2">
                <label className="flex items-center justify-between text-xs font-bold text-[#1A1412] cursor-pointer">
                  <span>Kunci PIN Kasir &amp; Dashboard (Pisahkan dari Katalog Publik IG)</span>
                  <input
                    type="checkbox"
                    checked={Boolean(form.cashierPinEnabled)}
                    onChange={(e) => setForm({ ...form, cashierPinEnabled: e.target.checked })}
                    className="accent-[#C81D1D] h-4 w-4"
                  />
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="password"
                    maxLength={6}
                    disabled={!form.cashierPinEnabled}
                    value={form.cashierPin || ''}
                    onChange={(e) => setForm({ ...form, cashierPin: e.target.value })}
                    placeholder="PIN (mis. 1234)"
                    className="w-40 rounded-lg border border-[#785A3C]/18 bg-white px-3 py-1.5 font-num text-xs disabled:opacity-50"
                  />
                  <span className="text-[11px] text-[#68594E]">
                    Jika aktif, kasir &amp; laporan omzet dikunci PIN; Katalog IG tetap terbuka bebas.
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1A1412] mb-1">
                Pesan Bawah Struk
              </label>
              <textarea
                rows={2}
                value={form.receiptFooter}
                onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
                className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 text-xs focus:border-[#C81D1D] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              {savedNotice ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" /> Pengaturan tersimpan!
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full bg-[#C81D1D] px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#A61414]"
              >
                <Save className="h-4 w-4" />
                <span>Simpan Pengaturan</span>
              </button>
            </div>
          </InteractiveCard>
        </form>

        {/* Right: QRIS Image, Backup & Beginner Guide */}
        <div className="lg:col-span-5 space-y-5">
          <InteractiveCard className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-[#C81D1D]" />
              <h2 className="text-sm font-extrabold text-[#1A1412]">Gambar QRIS Statis Toko</h2>
            </div>
            <p className="text-xs text-[#68594E]">
              Upload foto QRIS resmi milikmu (dari GoPay Merchant / BCA / BRI / Dana Bisnis). Saat
              pelanggan pilih bayar QRIS, gambar ini langsung muncul di layar iPad.
            </p>
            {form.qrisImageUrl && (
              <img
                src={form.qrisImageUrl}
                alt="Preview QRIS"
                className="mx-auto max-h-44 rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA] p-2 object-contain"
              />
            )}
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1A1412] px-4 py-2 text-xs font-bold text-white hover:bg-[#C81D1D] transition">
                <ImagePlus className="h-3.5 w-3.5" />
                <span>{form.qrisImageUrl ? 'Ganti Gambar QRIS' : 'Upload Gambar QRIS'}</span>
                <input type="file" accept="image/*" onChange={handleQrisUpload} className="hidden" />
              </label>
              {form.qrisImageUrl && (
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...form, qrisImageUrl: '' };
                    setForm(next);
                    onUpdateSettings(next);
                  }}
                  className="rounded-full border border-[#C81D1D]/25 px-3 py-2 text-xs font-bold text-[#C81D1D]"
                >
                  Hapus QRIS
                </button>
              )}
            </div>
          </InteractiveCard>

          <InteractiveCard className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <DatabaseBackup className="h-4 w-4 text-[#B47427]" />
              <h2 className="text-sm font-extrabold text-[#1A1412]">Cadangkan &amp; Mulai Bersih</h2>
            </div>
            <p className="text-xs text-[#68594E]">
              Simpan file cadangan menu &amp; transaksi secara berkala agar data aman walau pindah iPad.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadJSON(
                    snapshot,
                    `backup-tjap-macan-${new Date().toISOString().slice(0, 10)}.json`
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#785A3C]/22 bg-[#FAF5EA] py-2 text-xs font-bold text-[#1A1412] hover:bg-[#EFE3CE]"
              >
                <DatabaseBackup className="h-3.5 w-3.5" />
                <span>Export Backup</span>
              </button>

              <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#785A3C]/22 bg-white py-2 text-xs font-bold text-[#1A1412] hover:bg-[#FAF5EA]">
                <Upload className="h-3.5 w-3.5" />
                <span>Import Backup</span>
                <input type="file" accept=".json,application/json" onChange={handleImportFile} className="hidden" />
              </label>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-[#785A3C]/12 pt-3">
              <button
                type="button"
                onClick={onClearTransactions}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#C81D1D]/25 bg-[#C81D1D]/8 px-3 py-2 text-[11px] font-bold text-[#C81D1D] hover:bg-[#C81D1D] hover:text-white transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Kosongkan Riwayat Transaksi</span>
              </button>
              <button
                type="button"
                onClick={onResetDemo}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#785A3C]/20 bg-white px-3 py-2 text-[11px] font-bold text-[#68594E] hover:text-[#1A1412]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Demo</span>
              </button>
            </div>
          </InteractiveCard>

          <InteractiveCard className="p-5 space-y-2.5 bg-leopard-subtle">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-[#C81D1D]" />
              <h2 className="text-sm font-extrabold text-[#1A1412]">Panduan Singkat iPad, IG &amp; Dana</h2>
            </div>
            <ul className="space-y-1.5 text-xs text-[#68594E] list-disc pl-4">
              <li>
                <strong>Link Bio Instagram:</strong> Buka tab <em>Katalog IG</em> lalu klik{' '}
                <strong>Salin Link Menu IG</strong> (`?view=katalog`). Pengunjung IG hanya melihat menu &amp; harga.
              </li>
              <li>
                <strong>Pasang di iPad Kasir:</strong> Buka link utama di Safari iPad, tekan{' '}
                <em>Share → Add to Home Screen</em>.
              </li>
              <li>
                <strong>Uang Masuk Rekening:</strong> Tunai masuk laci kasir; QRIS masuk ke akun
                merchant GoPay/Bank-mu lalu cair otomatis ke rekening (H+1/instan).
              </li>
            </ul>
          </InteractiveCard>
        </div>
      </div>
    </div>
  );
}
