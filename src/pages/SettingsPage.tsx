import React, { useState } from 'react';
import {
  CheckCircle2,
  DatabaseBackup,
  HelpCircle,
  ImagePlus,
  Lock,
  QrCode,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type { PosDatabaseSnapshot, StoreSettings } from '../types/pos';
import { buildAppUrl, compressImageFile, downloadJSON } from '../lib/storage';
import { isFirebaseConfigured } from '../lib/firebase';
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
  const firebaseActive = isFirebaseConfigured();
  const [form, setForm] = useState<StoreSettings>(settings);
  const [cashierListText, setCashierListText] = useState(
    (settings.cashierList ?? []).join(', ')
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedCashiers = cashierListText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onUpdateSettings({
      ...form,
      cashierList: parsedCashiers.length > 0 ? parsedCashiers : [form.cashierName || 'Kasir Utama'],
    });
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

  const adminUrl = buildAppUrl({ mode: 'admin' });
  const kioskUrl = buildAppUrl({ mode: 'kiosk' });
  const katalogUrl = buildAppUrl({ view: 'katalog' });

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1D140E]">
          Pengaturan Tjap Macan, QRIS &amp; Keamanan Admin
        </h1>
        <p className="text-sm text-[#624D3C]">
          Atur identitas struk, login admin, string QRIS Dinamis EMVCo, daftar kasir shift, dan backup data.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Store Settings Form */}
        <form onSubmit={handleSave} className="lg:col-span-7 space-y-5">
          <InteractiveCard className="p-6 space-y-4">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#7A624D]">
              Identitas Struk, Kasir &amp; Instagram
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#1D140E] mb-1">Nama Gerai</label>
                <input
                  type="text"
                  value={form.storeName}
                  onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                  className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/50 px-3.5 py-2 text-sm focus:border-[#D97724] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1D140E] mb-1">
                  Kasir Default
                </label>
                <input
                  type="text"
                  value={form.cashierName}
                  onChange={(e) => setForm({ ...form, cashierName: e.target.value })}
                  className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/50 px-3.5 py-2 text-sm focus:border-[#D97724] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#1D140E] mb-1">
                  Daftar Pilihan Nama Kasir Shift (pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={cashierListText}
                  onChange={(e) => setCashierListText(e.target.value)}
                  placeholder="Romsi (Shift Pagi), Dina (Shift Sore), Kasir Utama"
                  className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/50 px-3.5 py-2 text-sm focus:border-[#D97724] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#1D140E] mb-1">Alamat Gerai</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/50 px-3.5 py-2 text-sm focus:border-[#D97724] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1D140E] mb-1">Handle Instagram</label>
                <input
                  type="text"
                  value={form.instagram}
                  onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                  className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/50 px-3.5 py-2 text-sm focus:border-[#D97724] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1D140E] mb-1">No. HP / Telepon</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/50 px-3.5 py-2 text-sm focus:border-[#D97724] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#1D140E] mb-1">
                  Link Profil Instagram Resmi
                </label>
                <input
                  type="url"
                  value={form.instagramUrl}
                  onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
                  className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/50 px-3.5 py-2 text-xs focus:border-[#D97724] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1D140E] mb-1">Jam Buka</label>
                <input
                  type="text"
                  value={form.openHours || ''}
                  onChange={(e) => setForm({ ...form, openHours: e.target.value })}
                  className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/50 px-3.5 py-2 text-sm focus:border-[#D97724] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1D140E] mb-1">
                  WhatsApp Order (62...)
                </label>
                <input
                  type="text"
                  value={form.whatsappOrder || ''}
                  onChange={(e) => setForm({ ...form, whatsappOrder: e.target.value })}
                  className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/50 px-3.5 py-2 font-num text-sm focus:border-[#D97724] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1D140E] mb-1">
                  Target Omzet Harian (Rp)
                </label>
                <input
                  type="number"
                  value={form.dailyTarget}
                  onChange={(e) => setForm({ ...form, dailyTarget: Number(e.target.value) || 0 })}
                  className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/50 px-3.5 py-2 font-num text-sm focus:border-[#D97724] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1D140E] mb-1">
                  Ukuran Kertas Thermal
                </label>
                <select
                  value={form.printerWidth}
                  onChange={(e) =>
                    setForm({ ...form, printerWidth: e.target.value as '58mm' | '80mm' })
                  }
                  className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/50 px-3.5 py-2 text-sm focus:border-[#D97724] focus:outline-none"
                >
                  <option value="58mm">58mm (Kertas Kasir Mini)</option>
                  <option value="80mm">80mm (Kertas Kasir Lebar)</option>
                </select>
              </div>
            </div>

            {/* Tax, Service & Local Admin Credentials */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#8A5624]/12 pt-4">
              <div className="rounded-2xl bg-[#FAF2E2]/70 p-3.5 space-y-2">
                <label className="flex items-center justify-between text-xs font-bold text-[#1D140E] cursor-pointer">
                  <span>Aktifkan Pajak / PB1 (%)</span>
                  <input
                    type="checkbox"
                    checked={form.taxEnabled}
                    onChange={(e) => setForm({ ...form, taxEnabled: e.target.checked })}
                    className="accent-[#D97724] h-4 w-4"
                  />
                </label>
                <input
                  type="number"
                  disabled={!form.taxEnabled}
                  value={form.taxPercent}
                  onChange={(e) => setForm({ ...form, taxPercent: Number(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-[#8A5624]/18 bg-white px-3 py-1.5 font-num text-xs disabled:opacity-50"
                />
              </div>

              <div className="rounded-2xl bg-[#FAF2E2]/70 p-3.5 space-y-2">
                <label className="flex items-center justify-between text-xs font-bold text-[#1D140E] cursor-pointer">
                  <span>Aktifkan Service Charge (%)</span>
                  <input
                    type="checkbox"
                    checked={form.serviceEnabled}
                    onChange={(e) => setForm({ ...form, serviceEnabled: e.target.checked })}
                    className="accent-[#D97724] h-4 w-4"
                  />
                </label>
                <input
                  type="number"
                  disabled={!form.serviceEnabled}
                  value={form.servicePercent}
                  onChange={(e) => setForm({ ...form, servicePercent: Number(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-[#8A5624]/18 bg-white px-3 py-1.5 font-num text-xs disabled:opacity-50"
                />
              </div>

              {!firebaseActive && (
                <div className="rounded-2xl bg-[#FAF2E2]/70 p-4 space-y-2.5 sm:col-span-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#1D140E]">
                    <Lock className="h-3.5 w-3.5 text-[#C81D1D]" />
                    <span>Akun Login Admin Lokal</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="email"
                      value={form.adminEmail || ''}
                      onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
                      placeholder="Email Admin"
                      className="rounded-lg border border-[#8A5624]/18 bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      type="password"
                      value={form.adminPassword || ''}
                      onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                      placeholder="Kata Sandi Admin"
                      className="rounded-lg border border-[#8A5624]/18 bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1D140E] mb-1">
                Pesan Bawah Struk
              </label>
              <textarea
                rows={2}
                value={form.receiptFooter}
                onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
                className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/50 px-3.5 py-2 text-xs focus:border-[#D97724] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              {savedNotice ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" /> Pengaturan tersimpan!
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full bg-[#C81D1D] px-6 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#A61414]"
              >
                <Save className="h-4 w-4" />
                <span>Simpan Pengaturan</span>
              </button>
            </div>
          </InteractiveCard>
        </form>

        {/* Right: Firebase Status, Dynamic QRIS, Backup & 3 URLs */}
        <div className="lg:col-span-5 space-y-5">
          <InteractiveCard className="p-5 space-y-2.5 border-emerald-600/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                <h2 className="text-sm font-extrabold text-[#1D140E]">Status Firebase Cloud</h2>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                  firebaseActive
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {firebaseActive ? 'Terhubung' : 'Mode Lokal'}
              </span>
            </div>
            <p className="text-xs text-[#624D3C] leading-relaxed">
              {firebaseActive
                ? 'Firebase Auth & Cloud Firestore aktif. Pesanan dari Kiosk langsung tersinkron lintas perangkat dan Admin dilindungi Firestore Security Rules.'
                : 'Aplikasi berjalan normal dengan IndexedDB + sinkronisasi 2-tab lokal. Isi variabel VITE_FIREBASE_* di .env.local atau Environment Vercel untuk mengaktifkan sinkronisasi Cloud Firestore lintas perangkat.'}
            </p>
          </InteractiveCard>

          <InteractiveCard className="p-5 space-y-3 border-[#D97724]/30">
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-[#D97724]" />
              <h2 className="text-sm font-extrabold text-[#1D140E]">
                QRIS Dinamis EMVCo (Kiosk &amp; Kasir)
              </h2>
            </div>
            <p className="text-xs text-[#624D3C] leading-relaxed">
              Tempel string QRIS statis resmi (awalan <code className="font-bold">000201...</code>)
              dari GoPay Merchant / BCA / BRI / Dana Bisnis agar Kiosk otomatis menghasilkan QR
              nominal terkunci sesuai total belanja.
            </p>
            <textarea
              rows={3}
              value={form.qrisStaticString || ''}
              onChange={(e) => setForm({ ...form, qrisStaticString: e.target.value })}
              placeholder="000201010211...5802ID...6304XXXX"
              className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/55 p-3 text-[11px] font-mono text-[#1D140E] focus:border-[#D97724] focus:outline-none"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings(form)}
                className="rounded-full bg-[#D97724] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#B55B10]"
              >
                Aktifkan String QRIS
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#8A5624]/22 bg-white px-3.5 py-2 text-xs font-bold text-[#1D140E] hover:bg-[#FAF2E2]">
                <ImagePlus className="h-3.5 w-3.5 text-[#C81D1D]" />
                <span>Upload Foto QRIS</span>
                <input type="file" accept="image/*" onChange={handleQrisUpload} className="hidden" />
              </label>
            </div>
          </InteractiveCard>

          <InteractiveCard className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <DatabaseBackup className="h-4 w-4 text-[#D97724]" />
              <h2 className="text-sm font-extrabold text-[#1D140E]">Cadangkan &amp; Mulai Bersih</h2>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadJSON(
                    snapshot,
                    `backup-tjap-macan-${new Date().toISOString().slice(0, 10)}.json`
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#8A5624]/22 bg-[#FAF2E2] py-2 text-xs font-extrabold text-[#1D140E] hover:bg-[#EFE0C5]"
              >
                <DatabaseBackup className="h-3.5 w-3.5" />
                <span>Export Backup</span>
              </button>

              <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#8A5624]/22 bg-white py-2 text-xs font-extrabold text-[#1D140E] hover:bg-[#FAF2E2]">
                <Upload className="h-3.5 w-3.5" />
                <span>Import Backup</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-[#8A5624]/12 pt-3">
              <button
                type="button"
                onClick={onClearTransactions}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#C81D1D]/25 bg-[#C81D1D]/8 px-3 py-2 text-[11px] font-extrabold text-[#C81D1D] hover:bg-[#C81D1D] hover:text-white transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Kosongkan Riwayat</span>
              </button>
              <button
                type="button"
                onClick={onResetDemo}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#8A5624]/20 bg-white px-3 py-2 text-[11px] font-bold text-[#624D3C] hover:text-[#1D140E]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Demo</span>
              </button>
            </div>
          </InteractiveCard>

          <InteractiveCard className="p-5 space-y-2.5 bg-leopard-subtle">
            <div className="rounded-2xl bg-white/94 p-4 space-y-2">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-[#C81D1D]" />
                <h2 className="text-sm font-extrabold text-[#1D140E]">Alamat Akses Tjap Macan</h2>
              </div>
              <ul className="space-y-1.5 text-[11px] text-[#624D3C] break-all">
                <li>
                  <strong>Admin (Login):</strong> <code>{adminUrl}</code>
                </li>
                <li>
                  <strong>Kiosk Pelanggan:</strong> <code>{kioskUrl}</code>
                </li>
                <li>
                  <strong>Katalog Bio IG:</strong> <code>{katalogUrl}</code>
                </li>
              </ul>
            </div>
          </InteractiveCard>
        </div>
      </div>
    </div>
  );
}
