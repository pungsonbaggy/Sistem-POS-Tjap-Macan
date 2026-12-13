import React, { useState } from 'react';
import {
  Edit3,
  FolderPlus,
  Plus,
  RefreshCw,
  Snowflake,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type { Category, MenuItem, MenuVariant, PromoConfig } from '../types';
import { formatIDR } from '../lib/helpers';
import { OFFICIAL_CATEGORIES, buildOfficialMenuItems } from '../lib/officialMenu';

interface SimpleMenuManagerProps {
  categories: Category[];
  menus: MenuItem[];
  promo: PromoConfig;
  onSavePromo: (promo: PromoConfig) => Promise<void>;
  onSaveMenu: (menu: MenuItem) => Promise<void>;
  onDeleteMenu: (id: string) => Promise<void>;
  onSaveCategory: (cat: Category) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
}

export function SimpleMenuManager({
  categories,
  menus,
  promo,
  onSavePromo,
  onSaveMenu,
  onDeleteMenu,
  onSaveCategory,
  onDeleteCategory,
}: SimpleMenuManagerProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [price, setPrice] = useState('');
  const [hpp, setHpp] = useState('');
  const [description, setDescription] = useState('');
  const [variants, setVariants] = useState<MenuVariant[]>([]);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isNewMenu, setIsNewMenu] = useState(true);
  const [newCatName, setNewCatName] = useState('');
  const [catOpen, setCatOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteMenuId, setConfirmDeleteMenuId] = useState<string | null>(null);
  const [syncingOfficial, setSyncingOfficial] = useState(false);

  // Promo Editor State (syncs with Firestore public/promo)
  const [promoEnabled, setPromoEnabled] = useState(promo.enabled);
  const [promoName, setPromoName] = useState(promo.name || 'Promo Event Tjap Macan');
  const [promoType, setPromoType] = useState<'percent' | 'nominal'>(promo.discountType || 'percent');
  const [promoValue, setPromoValue] = useState(String(promo.discountValue || 0));
  const [savingPromo, setSavingPromo] = useState(false);

  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPromo(true);
    setError(null);
    try {
      await onSavePromo({
        enabled: promoEnabled,
        name: promoName.trim() || 'Promo Tjap Macan',
        discountType: promoType,
        discountValue: Math.max(0, Number(promoValue) || 0),
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan promo.');
    } finally {
      setSavingPromo(false);
    }
  };

  const handleSyncOfficial = async () => {
    if (syncingOfficial) return;
    setSyncingOfficial(true);
    setError(null);
    try {
      for (const cat of OFFICIAL_CATEGORIES) {
        await onSaveCategory(cat);
      }
      const nextMenus = buildOfficialMenuItems(menus);
      const keepIds = new Set(nextMenus.map((m) => m.id));
      for (const m of nextMenus) {
        await onSaveMenu(m);
      }
      // Remove excluded items (e.g. Dirty Latte / Mont Blanc) if they exist
      for (const old of menus) {
        if (!keepIds.has(old.id)) {
          await onDeleteMenu(old.id);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyinkronkan menu resmi.');
    } finally {
      setSyncingOfficial(false);
    }
  };

  const openAdd = () => {
    setEditing(null);
    setName('');
    setCategoryId(categories[0]?.id ?? '');
    setPrice('');
    setHpp('');
    setDescription('');
    setVariants([{ id: 'var-ice', name: 'Ice', priceDelta: 0 }]);
    setIsBestSeller(false);
    setIsNewMenu(true);
    setModalOpen(true);
  };

  const openEdit = (m: MenuItem) => {
    setEditing(m);
    setName(m.name);
    setCategoryId(m.categoryId);
    setPrice(String(m.price));
    setHpp(m.hpp != null ? String(m.hpp) : '');
    setDescription(m.description);
    setVariants(m.variants ? m.variants.map((v) => ({ ...v })) : []);
    setIsBestSeller(Boolean(m.isBestSeller));
    setIsNewMenu(Boolean(m.isNewMenu));
    setModalOpen(true);
  };

  const toggleIceVariant = () => {
    const hasIce = variants.some((v) => v.name.trim().toLowerCase() === 'ice');
    if (hasIce) {
      setVariants((prev) => prev.filter((v) => v.name.trim().toLowerCase() !== 'ice'));
    } else {
      setVariants((prev) => [{ id: `var-ice-${Date.now()}`, name: 'Ice', priceDelta: 0 }, ...prev]);
    }
  };

  const addCustomVariant = () => {
    setVariants((prev) => [
      ...prev,
      { id: `var-${Date.now()}`, name: '', priceDelta: 0 },
    ]);
  };

  const updateVariant = (idx: number, patch: Partial<MenuVariant>) => {
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  };

  const removeVariant = (idx: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    setError(null);
    try {
      const cleanedVariants = variants
        .map((v) => ({
          id: v.id || `var-${Date.now()}`,
          name: v.name.trim(),
          priceDelta: Number.isFinite(v.priceDelta) ? v.priceDelta : 0,
        }))
        .filter((v) => v.name.length > 0);

      await onSaveMenu({
        ...(editing ?? {}),
        id: editing?.id ?? `menu-${Date.now()}`,
        name: name.trim(),
        categoryId: categoryId || categories[0]?.id || 'cat-kopi',
        price: Math.max(0, Number(price) || 0),
        hpp: hpp === '' ? undefined : Math.max(0, Number(hpp) || 0),
        description: description.trim(),
        imageUrl: editing?.imageUrl,
        available: editing?.available ?? true,
        isBestSeller,
        isNewMenu,
        variants: cleanedVariants,
        createdAt: editing?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan menu.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim() || saving) return;
    setSaving(true);
    setError(null);
    try {
      await onSaveCategory({
        id: `cat-${Date.now()}`,
        name: newCatName.trim(),
        emoji: '',
        order: categories.length + 1,
      });
      setNewCatName('');
      setCatOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambahkan kategori.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-[#1D140E]">Daftar Menu Tjap Macan</h2>
          <p className="text-xs text-[#624D3C]">
            Tersinkron otomatis dengan database Cloud Firestore Tjap Macan.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={syncingOfficial}
            onClick={handleSyncOfficial}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D97724]/35 bg-[#FAF2E2] px-4 py-2 text-xs font-extrabold text-[#B55B10] disabled:opacity-55"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncingOfficial ? 'animate-spin' : ''}`} />
            <span>{syncingOfficial ? 'Menyinkronkan...' : 'Terapkan Menu Resmi (16 Menu)'}</span>
          </button>
          <button
            type="button"
            onClick={() => setCatOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#8A5624]/22 bg-white px-4 py-2 text-xs font-extrabold text-[#1D140E]"
          >
            <FolderPlus className="h-3.5 w-3.5 text-[#D97724]" />
            <span>Kategori Baru</span>
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#C81D1D] px-4 py-2 text-xs font-extrabold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah Menu</span>
          </button>
        </div>
      </div>

      {/* Promo / Discount Event Setting Panel */}
      <form
        onSubmit={handleSavePromo}
        className="card-hover rounded-3xl border border-[#D97724]/25 bg-white p-4 sm:p-5 shadow-sm space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-[#C81D1D]" />
            <div>
              <h3 className="text-sm font-extrabold text-[#1D140E]">
                Pengaturan Promo / Diskon Event
              </h3>
              <p className="text-[11px] text-[#624D3C]">
                Aktifkan saat ada promo atau event — harga otomatis menyesuaikan di kasir &amp; struk.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPromoEnabled((v) => !v)}
            className={`rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
              promoEnabled
                ? 'bg-emerald-600 text-white'
                : 'border border-[#8A5624]/22 bg-[#FAF2E2] text-[#624D3C]'
            }`}
          >
            {promoEnabled ? 'Promo: ON' : 'Promo: OFF'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
          <input
            type="text"
            value={promoName}
            onChange={(e) => setPromoName(e.target.value)}
            placeholder="Nama promo / event"
            className="rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/45 px-3 py-2 text-xs font-bold"
          />
          <select
            value={promoType}
            onChange={(e) => setPromoType(e.target.value as 'percent' | 'nominal')}
            aria-label="Tipe diskon promo"
            className="rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/45 px-3 py-2 text-xs font-bold"
          >
            <option value="percent">Persentase (%)</option>
            <option value="nominal">Potongan Nominal (Rp)</option>
          </select>
          <input
            type="number"
            min={0}
            value={promoValue}
            onChange={(e) => setPromoValue(e.target.value)}
            placeholder={promoType === 'percent' ? 'Contoh: 10' : 'Contoh: 3000'}
            className="rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/45 px-3 py-2 font-num text-xs font-extrabold"
          />
          <button
            type="submit"
            disabled={savingPromo}
            className="rounded-full bg-[#1D140E] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#3a281d] disabled:opacity-55"
          >
            {savingPromo ? 'Menyimpan...' : 'Simpan Promo'}
          </button>
        </div>
      </form>

      {/* Category Chips */}
      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <span
            key={c.id}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#8A5624]/18 bg-white px-3 py-1 text-xs font-bold text-[#1D140E]"
          >
            <span>{c.name}</span>
            {categories.length > 1 && (
              <button
                type="button"
                onClick={() => onDeleteCategory(c.id)}
                className="text-[#937A65] hover:text-[#C81D1D]"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </span>
        ))}
      </div>

      {/* Menu Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {menus.map((m) => (
          <div
            key={m.id}
            className="card-hover flex items-center justify-between gap-3 rounded-2xl border border-[#8A5624]/16 bg-white p-4"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-sm font-extrabold text-[#1D140E] truncate">{m.name}</p>
                {m.isBestSeller && (
                  <span className="rounded-full bg-[#D97724]/15 px-2 py-0.5 text-[9px] font-extrabold text-[#B55B10]">
                    Best Seller
                  </span>
                )}
                {m.isNewMenu && (
                  <span className="rounded-full bg-[#C81D1D]/12 px-2 py-0.5 text-[9px] font-extrabold text-[#C81D1D]">
                    Baru
                  </span>
                )}
              </div>
              <p className="font-num text-xs font-bold text-[#C81D1D]">{formatIDR(m.price)}</p>
              <p className="mt-0.5 font-num text-[11px] font-semibold text-emerald-700">
                HPP: {m.hpp != null ? formatIDR(m.hpp) : 'Belum diatur'}
                {m.hpp != null ? ` • Laba: ${formatIDR(m.price - m.hpp)}` : ''}
              </p>
              {m.variants && m.variants.length > 0 && (
                <p className="mt-0.5 text-[11px] font-semibold text-[#624D3C] truncate">
                  Varian: {m.variants.map((v) => v.name).join(', ')}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => openEdit(m)}
                aria-label={`Edit ${m.name}`}
                className="rounded-full bg-[#FAF2E2] p-2 text-[#1D140E]"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              {confirmDeleteMenuId === m.id ? (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await onDeleteMenu(m.id);
                      setConfirmDeleteMenuId(null);
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Gagal menghapus menu.');
                    }
                  }}
                  className="rounded-full bg-[#C81D1D] px-2.5 py-1 text-[11px] font-extrabold text-white"
                >
                  Hapus?
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteMenuId(m.id)}
                  aria-label={`Hapus ${m.name}`}
                  className="rounded-full bg-red-50 p-2 text-[#C81D1D]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Menu Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveMenu}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#1D140E]">
                {editing ? 'Edit Menu' : 'Tambah Menu Baru'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-5 w-5 text-[#624D3C]" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold mb-1">Nama Menu *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#8A5624]/22 bg-[#FAF2E2]/40 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Kategori</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-[#8A5624]/22 bg-[#FAF2E2]/40 px-3 py-2 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Harga Jual (Rp) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full rounded-xl border border-[#8A5624]/22 bg-[#FAF2E2]/40 px-3.5 py-2 font-num text-sm font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  HPP / Modal per Cup (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={hpp}
                  onChange={(e) => setHpp(e.target.value)}
                  placeholder="Contoh: 7000"
                  className="w-full rounded-xl border border-[#8A5624]/22 bg-[#FAF2E2]/40 px-3.5 py-2 font-num text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Deskripsi Singkat</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-[#8A5624]/22 bg-[#FAF2E2]/40 px-3.5 py-2 text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setIsBestSeller((v) => !v)}
                  className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition ${
                    isBestSeller
                      ? 'bg-[#D97724] text-white'
                      : 'border border-[#8A5624]/22 bg-white text-[#624D3C]'
                  }`}
                >
                  {isBestSeller ? 'Best Seller: Aktif' : 'Tandai Best Seller'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsNewMenu((v) => !v)}
                  className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition ${
                    isNewMenu
                      ? 'bg-[#C81D1D] text-white'
                      : 'border border-[#8A5624]/22 bg-white text-[#624D3C]'
                  }`}
                >
                  {isNewMenu ? 'Menu Baru / Release: Aktif' : 'Tandai Menu Baru'}
                </button>
              </div>

              {/* Variants Editor (default preset: Ice) */}
              <div className="rounded-2xl border border-[#8A5624]/16 bg-[#FAF2E2]/45 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#1D140E]">Variasi Menu</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={toggleIceVariant}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
                        variants.some((v) => v.name.trim().toLowerCase() === 'ice')
                          ? 'bg-[#D97724] text-white'
                          : 'border border-[#8A5624]/25 bg-white text-[#1D140E]'
                      }`}
                    >
                      <Snowflake className="h-3 w-3" />
                      <span>Varian Ice</span>
                    </button>
                    <button
                      type="button"
                      onClick={addCustomVariant}
                      className="inline-flex items-center gap-1 rounded-full border border-[#8A5624]/25 bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#1D140E]"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Lainnya</span>
                    </button>
                  </div>
                </div>

                {variants.length === 0 ? (
                  <p className="text-[11px] text-[#624D3C]">
                    Belum ada variasi. Klik <strong>Varian Ice</strong> untuk menambahkan opsi Ice.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                    {variants.map((v, idx) => (
                      <div key={v.id || idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={v.name}
                          onChange={(e) => updateVariant(idx, { name: e.target.value })}
                          placeholder="Nama varian (mis. Ice)"
                          className="flex-1 min-w-0 rounded-xl border border-[#8A5624]/20 bg-white px-2.5 py-1.5 text-xs font-bold"
                        />
                        <input
                          type="number"
                          value={v.priceDelta}
                          onChange={(e) =>
                            updateVariant(idx, { priceDelta: Number(e.target.value) || 0 })
                          }
                          placeholder="+/- Rp"
                          aria-label="Selisih harga varian"
                          className="w-24 rounded-xl border border-[#8A5624]/20 bg-white px-2.5 py-1.5 font-num text-xs font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => removeVariant(idx)}
                          aria-label="Hapus varian"
                          className="rounded-full p-1 text-[#937A65] hover:text-[#C81D1D]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-bold text-[#C81D1D]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-full bg-[#C81D1D] py-3 text-xs font-extrabold text-white disabled:opacity-55"
            >
              {saving ? 'Menyimpan...' : 'Simpan Menu'}
            </button>
          </form>
        </div>
      )}

      {/* Add Category Modal */}
      {catOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setCatOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAddCat}
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#1D140E]">Kategori Baru</h3>
              <button type="button" onClick={() => setCatOpen(false)}>
                <X className="h-5 w-5 text-[#624D3C]" />
              </button>
            </div>
            <input
              type="text"
              required
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Nama kategori"
              className="w-full rounded-xl border border-[#8A5624]/22 bg-[#FAF2E2]/40 px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-full bg-[#D97724] py-2.5 text-xs font-extrabold text-white"
            >
              Simpan Kategori
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
