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
      // Ignore malformed JSON silently or handled in parent
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1512]">
          Pengaturan Kafe &amp; Cadangan Data
        </h1>
        <p className="text-sm text-[#68594E]">
          Atur identitas struk, pajak/service, gambar QRIS statis toko, dan backup database iPad.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Store Settings Form */}
        <form onSubmit={handleSave} className="lg:col-span-7 space-y-5">
          <InteractiveCard className="p-6 space-y-4">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#7A6A5C]">
              Identitas Struk &amp; Kasir
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#1C1512] mb-1">Nama Kafe</label>
                <input
                  type="text"
                  value={form.storeName}
                  onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                  className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 text-sm focus:border-[#C81D1D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1C1512] mb-1">Nama Kasir Default</label>
                <input
                  type="text"
                  value={form.cashierName}
                  onChange={(e) => setForm({ ...form, cashierName: e.target.value })}
                  className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 text-sm focus:border-[#C81D1D] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#1C1512] mb-1">Alamat Kafe</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 text-sm focus:border-[#C81D1D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1C1512] mb-1">No. HP / WhatsApp</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 text-sm focus:border-[#C81D1D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1C1512] mb-1">Instagram</label>
                <input
                  type="text"
                  value={form.instagram}
                  onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                  className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 text-sm focus:border-[#C81D1D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1C1512] mb-1">
                  Target Omzet Harian (Rp)
                </label>
                <input
                  type="number"
                  value={form.dailyTarget}
                  onChange={(e) => setForm({ ...form, dailyTarget: Number(e.target.value) || 0 })}
                  className="w-full rounded-xl border border-[#785A3C]/20 bg-[#FAF5EA]/50 px-3.5 py-2 font-mono-num text-sm focus:border-[#C81D1D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1C1512] mb-1">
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

            {/* Tax & Service */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#785A3C]/12 pt-4">
              <div className="rounded-2xl bg-[#FAF5EA]/70 p-3.5 space-y-2">
                <label className="flex items-center justify-between text-xs font-bold text-[#1C1512] cursor-pointer">
                  <span>Aktifkan Pajak / PB1</span>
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
                  className="w-full rounded-lg border border-[#785A3C]/18 bg-white px-3 py-1.5 font-mono-num text-xs disabled:opacity-50"
                />
              </div>

              <div className="rounded-2xl bg-[#FAF5EA]/70 p-3.5 space-y-2">
                <label className="flex items-center justify-between text-xs font-bold text-[#1C1512] cursor-pointer">
                  <span>Aktifkan Service Charge</span>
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
                  className="w-full rounded-lg border border-[#785A3C]/18 bg-white px-3 py-1.5 font-mono-num text-xs disabled:opacity-50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1C1512] mb-1">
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
          {/* Static QRIS Upload */}
          <InteractiveCard className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-[#C81D1D]" />
              <h2 className="text-sm font-extrabold text-[#1C1512]">Gambar QRIS Statis Toko</h2>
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
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1C1512] px-4 py-2 text-xs font-bold text-white hover:bg-[#C81D1D] transition">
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

          {/* Backup & Reset */}
          <InteractiveCard className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <DatabaseBackup className="h-4 w-4 text-[#B47427]" />
              <h2 className="text-sm font-extrabold text-[#1C1512]">Cadangkan &amp; Mulai Bersih</h2>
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
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#785A3C]/22 bg-[#FAF5EA] py-2 text-xs font-bold text-[#1C1512] hover:bg-[#EFE3CE]"
              >
                <DatabaseBackup className="h-3.5 w-3.5" />
                <span>Export Backup</span>
              </button>

              <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#785A3C]/22 bg-white py-2 text-xs font-bold text-[#1C1512] hover:bg-[#FAF5EA]">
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
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#785A3C]/20 bg-white px-3 py-2 text-[11px] font-bold text-[#68594E] hover:text-[#1C1512]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Demo</span>
              </button>
            </div>
          </InteractiveCard>

          {/* Beginner Guide */}
          <InteractiveCard className="p-5 space-y-2.5 bg-gradient-to-br from-[#FAF4E6] to-white">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-[#C81D1D]" />
              <h2 className="text-sm font-extrabold text-[#1C1512]">Panduan Singkat iPad &amp; Dana</h2>
            </div>
            <ul className="space-y-1.5 text-xs text-[#68594E] list-disc pl-4">
              <li>
                <strong>Pasang di iPad:</strong> Buka link aplikasi ini di Safari iPad, tekan ikon{' '}
                <em>Share</em> lalu pilih <strong>Add to Home Screen</strong>.
              </li>
              <li>
                <strong>Uang Masuk Rekening:</strong> Dana Tunai masuk laci kasir; dana QRIS masuk ke
                akun GoPay/Bank QRIS milikmu dan cair otomatis ke rekening (biasanya H+1/instan).
              </li>
              <li>
                <strong>Printer Thermal:</strong> Gunakan printer Bluetooth iOS atau Wi-Fi/LAN 58mm/80mm.
              </li>
            </ul>
          </InteractiveCard>
        </div>
      </div>
    </div>
  );
}
