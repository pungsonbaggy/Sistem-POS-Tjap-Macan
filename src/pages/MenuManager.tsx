import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Edit3,
  Flame,
  FolderPlus,
  ImagePlus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { Category, MenuItem, MenuVariant } from '../types/pos';
import { compressImageFile, formatIDR } from '../lib/storage';
import { InteractiveCard } from '../components/InteractiveCard';

interface MenuManagerProps {
  categories: Category[];
  menus: MenuItem[];
  onSaveMenu: (menu: MenuItem) => void;
  onDeleteMenu: (menuId: string) => void;
  onToggleAvailability: (menuId: string) => void;
  onAddCategory: (cat: Category) => void;
  onDeleteCategory: (catId: string) => void;
}

const EMOJI_CHOICES = ['☕', '🍵', '🧋', '🍛', '🍜', '🥐', '🍰', '🥪', '🍨', '🥤'];

export function MenuManager({
  categories,
  menus,
  onSaveMenu,
  onDeleteMenu,
  onToggleAvailability,
  onAddCategory,
  onDeleteCategory,
}: MenuManagerProps) {
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('all');

  // Menu Editor Modal State
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [available, setAvailable] = useState(true);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isNewMenu, setIsNewMenu] = useState(false);
  const [variants, setVariants] = useState<MenuVariant[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Category Modal State
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatEmoji, setNewCatEmoji] = useState('☕');

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menus.filter((m) => {
      if (filterCat === 'bestseller' && !m.isBestSeller && !m.isFeatured) return false;
      if (filterCat === 'new' && !m.isNewMenu) return false;
      if (
        filterCat !== 'all' &&
        filterCat !== 'bestseller' &&
        filterCat !== 'new' &&
        m.categoryId !== filterCat
      ) {
        return false;
      }
      return !q || m.name.toLowerCase().includes(q);
    });
  }, [menus, search, filterCat]);

  const catMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const openCreateModal = () => {
    setEditingId(null);
    setName('');
    setCategoryId(categories[0]?.id ?? '');
    setPrice('');
    setDescription('');
    setImageUrl(undefined);
    setAvailable(true);
    setIsBestSeller(false);
    setIsNewMenu(true);
    setVariants([]);
    setEditorOpen(true);
  };

  const openEditModal = (menu: MenuItem) => {
    setEditingId(menu.id);
    setName(menu.name);
    setCategoryId(menu.categoryId);
    setPrice(String(menu.price));
    setDescription(menu.description);
    setImageUrl(menu.imageUrl);
    setAvailable(menu.available);
    setIsBestSeller(Boolean(menu.isBestSeller || menu.isFeatured));
    setIsNewMenu(Boolean(menu.isNewMenu));
    setVariants(menu.variants);
    setEditorOpen(true);
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const compressed = await compressImageFile(file, 480, 0.8);
      setImageUrl(compressed);
    } finally {
      setUploadingImage(false);
    }
  };

  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      { id: `var-${Date.now()}-${prev.length}`, name: '', priceDelta: 0 },
    ]);
  };

  const updateVariantRow = (idx: number, patch: Partial<MenuVariant>) => {
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  };

  const removeVariantRow = (idx: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveMenuForm = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Math.max(0, Number(price) || 0);
    if (!name.trim()) return;

    const cleanVariants = variants
      .filter((v) => v.name.trim().length > 0)
      .map((v) => ({ ...v, name: v.name.trim(), priceDelta: Number(v.priceDelta) || 0 }));

    const item: MenuItem = {
      id: editingId ?? `menu-${Date.now()}`,
      name: name.trim(),
      categoryId: categoryId || categories[0]?.id || 'cat-kopi',
      price: numericPrice,
      description: description.trim(),
      imageUrl,
      available,
      isFeatured: isBestSeller,
      isBestSeller,
      isNewMenu,
      variants: cleanVariants,
      createdAt: new Date().toISOString(),
    };

    onSaveMenu(item);
    setEditorOpen(false);
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    onAddCategory({
      id: `cat-${Date.now()}`,
      name: newCatName.trim(),
      emoji: newCatEmoji,
      order: categories.length + 1,
    });
    setNewCatName('');
    setCatModalOpen(false);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1D140E]">
            Kelola Menu Kafe
          </h1>
          <p className="text-sm text-[#624D3C]">
            Tambah menu, unggah foto produk, tandai <strong>Best Seller</strong> /{' '}
            <strong>Menu Baru</strong>, atau atur stok tersedia.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCatModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#8A5624]/24 bg-white px-4 py-2.5 text-xs font-extrabold text-[#1D140E] shadow-2xs transition hover:bg-[#FAF2E2]"
          >
            <FolderPlus className="h-4 w-4 text-[#D97724]" />
            <span>Kategori Baru</span>
          </button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#C81D1D] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#A61414]"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Menu Baru</span>
          </motion.button>
        </div>
      </div>

      {/* Category + Special Badges Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterCat('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
              filterCat === 'all'
                ? 'bg-[#1D140E] text-white'
                : 'border border-[#8A5624]/18 bg-white text-[#624D3C] hover:text-[#1D140E]'
            }`}
          >
            Semua ({menus.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterCat('bestseller')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
              filterCat === 'bestseller'
                ? 'bg-[#C81D1D] text-white'
                : 'border border-[#8A5624]/18 bg-white text-[#624D3C] hover:text-[#1D140E]'
            }`}
          >
            🔥 Best Seller
          </button>
          <button
            type="button"
            onClick={() => setFilterCat('new')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
              filterCat === 'new'
                ? 'bg-[#D97724] text-white'
                : 'border border-[#8A5624]/18 bg-white text-[#624D3C] hover:text-[#1D140E]'
            }`}
          >
            ✨ Menu Baru
          </button>

          {categories.map((cat) => (
            <div
              key={cat.id}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-extrabold transition ${
                filterCat === cat.id
                  ? 'bg-[#D97724] text-white'
                  : 'border border-[#8A5624]/18 bg-white text-[#624D3C]'
              }`}
            >
              <button type="button" onClick={() => setFilterCat(cat.id)}>
                {cat.emoji} {cat.name}
              </button>
              {categories.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    if (filterCat === cat.id) setFilterCat('all');
                    onDeleteCategory(cat.id);
                  }}
                  title="Hapus kategori"
                  aria-label={`Hapus kategori ${cat.name}`}
                  className="ml-1 opacity-60 hover:opacity-100"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="relative min-w-[220px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#937A65]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama menu..."
            aria-label="Cari daftar menu"
            className="w-full rounded-full border border-[#8A5624]/18 bg-white py-2 pl-10 pr-4 text-xs text-[#1D140E] focus:border-[#D97724] focus:outline-none"
          />
        </div>
      </div>

      {/* Menu Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {filteredMenus.map((menu, i) => {
          const cat = catMap.get(menu.categoryId);
          return (
            <InteractiveCard
              key={menu.id}
              delay={Math.min(i * 0.03, 0.25)}
              className="p-4 flex flex-col justify-between"
            >
              <div className="flex gap-3.5">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-leopard-subtle border border-[#8A5624]/14 flex items-center justify-center">
                  {menu.imageUrl ? (
                    <img src={menu.imageUrl} alt={menu.name} className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-3xl">{cat?.emoji || '☕'}</span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-extrabold text-[#1D140E] leading-snug line-clamp-1">
                    {menu.name}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-[#B55B10]">
                      {cat ? `${cat.emoji} ${cat.name}` : 'Tanpa Kategori'}
                    </span>
                    {(menu.isBestSeller || menu.isFeatured) && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#C81D1D]/12 px-2 py-0.5 text-[10px] font-extrabold text-[#C81D1D]">
                        <Flame className="h-2.5 w-2.5" /> Best Seller
                      </span>
                    )}
                    {menu.isNewMenu && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#D97724]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#B55B10]">
                        <Sparkles className="h-2.5 w-2.5" /> Baru
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#624D3C] line-clamp-2">
                    {menu.description || 'Belum ada deskripsi singkat.'}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#8A5624]/10 pt-3">
                <div>
                  <p className="font-num text-sm font-extrabold text-[#1D140E]">
                    {formatIDR(menu.price)}
                  </p>
                  <p className="text-[10px] text-[#7A624D]">
                    {menu.variants.length > 0 ? `${menu.variants.length} varian` : 'Harga standar'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleAvailability(menu.id)}
                    className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                      menu.available
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                        : 'bg-stone-100 text-stone-600 border border-stone-200 hover:bg-stone-200'
                    }`}
                  >
                    {menu.available ? 'Tersedia' : 'Habis'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(menu)}
                    aria-label={`Edit ${menu.name}`}
                    className="rounded-full border border-[#8A5624]/20 bg-[#FAF2E2] p-2 text-[#1D140E] hover:bg-[#EFE0C5]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMenu(menu.id)}
                    aria-label={`Hapus ${menu.name}`}
                    className="rounded-full border border-[#C81D1D]/20 bg-[#C81D1D]/8 p-2 text-[#C81D1D] hover:bg-[#C81D1D] hover:text-white transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </InteractiveCard>
          );
        })}
      </div>

      {/* Menu Add / Edit Modal */}
      <AnimatePresence>
        {editorOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D140E]/55 p-4 backdrop-blur-xs"
            onClick={() => setEditorOpen(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveMenuForm}
              className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-[#8A5624]/20 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#8A5624]/12 px-6 py-4">
                <h2 className="text-base font-extrabold text-[#1D140E]">
                  {editingId ? 'Edit Menu' : 'Tambah Menu Baru'}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-full p-1 text-[#624D3C] hover:bg-[#FAF2E2]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="overflow-y-auto p-6 space-y-4">
                {/* Photo Upload */}
                <div className="flex items-center gap-4">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-dashed border-[#8A5624]/30 bg-[#FAF2E2] flex items-center justify-center">
                    {imageUrl ? (
                      <img src={imageUrl} alt="Preview" className="h-full w-full object-cover" />
                    ) : (
                      <ImagePlus className="h-6 w-6 text-[#937A65]" />
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#8A5624]/22 bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#1D140E] hover:bg-[#FAF2E2]">
                      <ImagePlus className="h-3.5 w-3.5 text-[#D97724]" />
                      <span>{uploadingImage ? 'Memproses...' : 'Pilih Foto Menu'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImagePick}
                        className="hidden"
                      />
                    </label>
                    {imageUrl && (
                      <button
                        type="button"
                        onClick={() => setImageUrl(undefined)}
                        className="ml-2 text-xs font-bold text-[#C81D1D] hover:underline"
                      >
                        Hapus Foto
                      </button>
                    )}
                    <p className="text-[11px] text-[#624D3C]">
                      Foto otomatis dikompres agar ringan di iPad.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#1D140E] mb-1">
                      Nama Menu *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Butterscotch Sea Salt Latte"
                      className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/45 px-3.5 py-2.5 text-sm text-[#1D140E] focus:border-[#D97724] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#1D140E] mb-1">Kategori</label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/45 px-3.5 py-2.5 text-sm text-[#1D140E] focus:border-[#D97724] focus:outline-none"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.emoji} {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#1D140E] mb-1">
                      Harga Dasar (Rp) *
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="28000"
                      className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/45 px-3.5 py-2.5 font-num text-sm font-extrabold text-[#1D140E] focus:border-[#D97724] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1D140E] mb-1">
                    Deskripsi Singkat
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Jelaskan rasa atau komposisi singkat menu..."
                    className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/45 px-3.5 py-2 text-xs text-[#1D140E] focus:border-[#D97724] focus:outline-none"
                  />
                </div>

                {/* Variants Builder */}
                <div className="space-y-2 rounded-2xl border border-[#8A5624]/16 bg-[#FAF2E2]/55 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#1D140E]">
                      Varian Pilihan (mis. Hot / Ice / Oat Milk)
                    </span>
                    <button
                      type="button"
                      onClick={addVariantRow}
                      className="inline-flex items-center gap-1 rounded-full bg-white border border-[#8A5624]/20 px-2.5 py-1 text-[11px] font-extrabold text-[#D97724]"
                    >
                      <Plus className="h-3 w-3" /> Tambah Varian
                    </button>
                  </div>
                  {variants.length === 0 ? (
                    <p className="text-[11px] text-[#624D3C]">
                      Kosongkan jika menu ini hanya memiliki 1 harga standar.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {variants.map((v, idx) => (
                        <div key={v.id} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={v.name}
                            onChange={(e) => updateVariantRow(idx, { name: e.target.value })}
                            placeholder="Nama varian (mis. Ice)"
                            className="flex-1 rounded-lg border border-[#8A5624]/20 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="number"
                            value={v.priceDelta}
                            onChange={(e) =>
                              updateVariantRow(idx, { priceDelta: Number(e.target.value) || 0 })
                            }
                            placeholder="+Harga"
                            className="w-24 rounded-lg border border-[#8A5624]/20 bg-white px-2.5 py-1.5 font-num text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => removeVariantRow(idx)}
                            className="p-1 text-[#C81D1D]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Badges & Availability */}
                <div className="flex flex-wrap gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-extrabold text-[#1D140E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={available}
                      onChange={(e) => setAvailable(e.target.checked)}
                      className="accent-[#198754] h-4 w-4"
                    />
                    Tersedia
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-extrabold text-[#C81D1D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isBestSeller}
                      onChange={(e) => setIsBestSeller(e.target.checked)}
                      className="accent-[#C81D1D] h-4 w-4"
                    />
                    🔥 Best Seller
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-extrabold text-[#B55B10] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isNewMenu}
                      onChange={(e) => setIsNewMenu(e.target.checked)}
                      className="accent-[#D97724] h-4 w-4"
                    />
                    ✨ Menu Baru
                  </label>
                </div>
              </div>

              <div className="flex gap-3 border-t border-[#8A5624]/12 px-6 py-4 bg-[#FAF2E2]/60">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="flex-1 rounded-full border border-[#8A5624]/22 bg-white py-2.5 text-xs font-extrabold text-[#1D140E]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-[2] rounded-full bg-[#C81D1D] py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#A61414]"
                >
                  {editingId ? 'Simpan Perubahan' : 'Simpan Menu Baru'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* New Category Modal */}
      <AnimatePresence>
        {catModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D140E]/55 p-4 backdrop-blur-xs"
            onClick={() => setCatModalOpen(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleCreateCategory}
              className="w-full max-w-sm rounded-3xl border border-[#8A5624]/20 bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-[#1D140E]">Tambah Kategori</h3>
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="rounded-full p-1 text-[#624D3C]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1D140E] mb-1.5">Pilih Ikon</label>
                <div className="flex flex-wrap gap-2">
                  {EMOJI_CHOICES.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setNewCatEmoji(em)}
                      className={`h-9 w-9 rounded-xl text-lg transition ${
                        newCatEmoji === em
                          ? 'bg-[#D97724]/18 ring-2 ring-[#D97724]'
                          : 'bg-[#FAF2E2] hover:bg-[#EFE0C5]'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1D140E] mb-1">
                  Nama Kategori
                </label>
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Mis. Minuman Segar"
                  className="w-full rounded-xl border border-[#8A5624]/20 bg-[#FAF2E2]/50 px-3.5 py-2.5 text-sm focus:border-[#D97724] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-full bg-[#D97724] py-2.5 text-xs font-extrabold text-white hover:bg-[#B55B10]"
              >
                Simpan Kategori
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
