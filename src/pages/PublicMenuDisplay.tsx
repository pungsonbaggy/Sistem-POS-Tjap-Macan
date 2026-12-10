import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Clock,
  Copy,
  Check,
  ExternalLink,
  Flame,
  Globe,
  MapPin,
  MessageCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { Category, MenuItem, StoreSettings } from '../types/pos';
import { formatIDR } from '../lib/storage';
import tjapMacanLogo from '../assets/tjap-macan-logo.jpg';
import { InteractiveCard } from '../components/InteractiveCard';

interface PublicMenuDisplayProps {
  categories: Category[];
  menus: MenuItem[];
  settings: StoreSettings;
  isStandalonePublic?: boolean;
}

export function PublicMenuDisplay({
  categories,
  menus,
  settings,
  isStandalonePublic = false,
}: PublicMenuDisplayProps) {
  const [selectedCat, setSelectedCat] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const igShareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '?view=katalog';
    const url = new URL(window.location.href);
    url.searchParams.delete('mode');
    url.searchParams.set('view', 'katalog');
    return url.toString();
  }, []);

  const catMap = useMemo(() => {
    const m = new Map<string, Category>();
    for (const c of categories) m.set(c.id, c);
    return m;
  }, [categories]);

  const bestSellers = useMemo(
    () => menus.filter((m) => (m.isBestSeller || m.isFeatured) && m.available).slice(0, 4),
    [menus]
  );

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menus.filter((m) => {
      if (selectedCat === 'bestseller' && !m.isBestSeller && !m.isFeatured) return false;
      if (selectedCat === 'new' && !m.isNewMenu) return false;
      if (
        selectedCat !== 'all' &&
        selectedCat !== 'bestseller' &&
        selectedCat !== 'new' &&
        m.categoryId !== selectedCat
      ) {
        return false;
      }
      return !q || m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
    });
  }, [menus, selectedCat, search]);

  const handleCopyIgLink = async () => {
    try {
      await navigator.clipboard.writeText(igShareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(false);
    }
  };

  const buildWhatsappLink = (item: MenuItem) => {
    const cleanPhone = (settings.whatsappOrder || settings.phone || '').replace(/\D/g, '');
    const phone = cleanPhone.startsWith('0') ? `62${cleanPhone.slice(1)}` : cleanPhone;
    const text = encodeURIComponent(
      `Halo ${settings.storeName}, saya mau pesan ${item.name} (${formatIDR(item.price)}).`
    );
    return `https://wa.me/${phone}?text=${text}`;
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Admin-only IG Link Toolbar when previewing inside POS */}
      {!isStandalonePublic && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#8A5624]/18 bg-white p-4 shadow-2xs">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D97724]/15 text-[#D97724]">
              <Globe className="h-4 w-4" />
            </span>
            <div>
              <p className="font-extrabold text-[#1D140E]">
                Etalase Link Bio Instagram ({settings.instagram})
              </p>
              <p className="text-[11px] text-[#624D3C]">
                Pelanggan yang membuka link ini hanya melihat daftar menu, foto, dan harga tanpa akses kasir.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyIgLink}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1D140E] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#D97724]"
            >
              {copiedLink ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedLink ? 'Link Tersalin!' : 'Salin Link Menu IG'}</span>
            </button>
            <a
              href={igShareUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#8A5624]/24 bg-[#FAF2E2] px-4 py-2 text-xs font-extrabold text-[#1D140E] hover:bg-[#EFE0C5]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Buka Halaman Publik</span>
            </a>
          </div>
        </div>
      )}

      {/* Branded Kafe Tjap Macan Public Showcase Hero with Rich Leopard Banner */}
      <section className="relative overflow-hidden rounded-3xl border-2 border-[#D97724]/28 bg-white shadow-[0_18px_46px_-22px_rgba(29,20,14,0.22)]">
        <div className="h-28 sm:h-32 w-full bg-leopard-motif border-b border-[#8A5624]/20 relative">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#1D140E]/20" />
        </div>

        <div className="px-5 sm:px-8 pb-6 pt-0">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-14">
            <div className="flex items-end gap-4">
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-[#FAF2E2] shadow-md">
                <img
                  src={tjapMacanLogo}
                  alt={settings.storeName}
                  className="h-full w-full object-cover scale-105"
                />
              </div>
              <div className="pt-12 sm:pt-14">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-heritage text-2xl sm:text-3xl font-bold text-[#1D140E]">
                    {settings.storeName}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                    Buka Hari Ini
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-medium text-[#624D3C] mt-0.5">
                  {settings.tagline}
                </p>
              </div>
            </div>

            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 self-start sm:self-end rounded-full bg-[#D97724] px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#C81D1D]"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Follow {settings.instagram}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#8A5624]/10 pt-3.5 text-xs text-[#624D3C]">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Clock className="h-3.5 w-3.5 text-[#D97724]" />
              {settings.openHours || 'Setiap Hari • 08:00 – 22:00 WIB'}
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <MapPin className="h-3.5 w-3.5 text-[#C81D1D]" />
              {settings.address}
            </span>
          </div>
        </div>
      </section>

      {/* Best Seller Strip */}
      {bestSellers.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[#C81D1D]" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#1D140E]">
              Best Seller Tjap Macan
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {bestSellers.map((item, idx) => (
              <InteractiveCard
                key={item.id}
                delay={idx * 0.05}
                onClick={() => setSelectedItem(item)}
                className="cursor-pointer p-3 flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 w-full overflow-hidden rounded-xl bg-leopard-subtle">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-4xl">
                        {catMap.get(item.categoryId)?.emoji || '☕'}
                      </div>
                    )}
                    <div className="absolute left-2.5 top-2.5 flex gap-1">
                      <span className="rounded-full bg-[#C81D1D] px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                        Best Seller
                      </span>
                      {item.isNewMenu && (
                        <span className="rounded-full bg-[#D97724] px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                          Baru
                        </span>
                      )}
                    </div>
                  </div>
                  <h3 className="mt-3 text-sm font-extrabold text-[#1D140E]">{item.name}</h3>
                  <p className="mt-1 text-xs text-[#624D3C] line-clamp-2">{item.description}</p>
                </div>
                <p className="mt-3 font-num text-sm font-extrabold text-[#C81D1D]">
                  {formatIDR(item.price)}
                </p>
              </InteractiveCard>
            ))}
          </div>
        </section>
      )}

      {/* Search + Category / Best Seller / Menu Baru Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCat('all')}
            className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
              selectedCat === 'all'
                ? 'bg-[#1D140E] text-white'
                : 'border border-[#8A5624]/18 bg-white text-[#624D3C]'
            }`}
          >
            Semua Menu
          </button>
          <button
            type="button"
            onClick={() => setSelectedCat('bestseller')}
            className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
              selectedCat === 'bestseller'
                ? 'bg-[#C81D1D] text-white'
                : 'border border-[#8A5624]/18 bg-white text-[#624D3C]'
            }`}
          >
            🔥 Best Seller
          </button>
          <button
            type="button"
            onClick={() => setSelectedCat('new')}
            className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
              selectedCat === 'new'
                ? 'bg-[#D97724] text-white'
                : 'border border-[#8A5624]/18 bg-white text-[#624D3C]'
            }`}
          >
            ✨ Menu Baru
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCat(cat.id)}
              className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
                selectedCat === cat.id
                  ? 'bg-[#D97724] text-white'
                  : 'border border-[#8A5624]/18 bg-white text-[#624D3C] hover:text-[#1D140E]'
              }`}
            >
              {cat.emoji} {cat.name}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#937A65]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari Americano, Butterscotch, Matcha..."
            className="w-full rounded-full border border-[#8A5624]/18 bg-white py-2 pl-10 pr-4 text-xs focus:border-[#D97724] focus:outline-none"
          />
        </div>
      </div>

      {/* Full Public Menu List */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredMenus.map((item, idx) => {
          const cat = catMap.get(item.categoryId);
          return (
            <motion.button
              key={item.id}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx * 0.025, 0.2) }}
              whileHover={{ y: -3 }}
              onClick={() => setSelectedItem(item)}
              className={`flex items-center gap-3.5 rounded-2xl border bg-white p-3.5 text-left shadow-2xs transition ${
                item.available
                  ? 'border-[#8A5624]/16 hover:border-[#D97724] hover:shadow-md'
                  : 'border-stone-200 opacity-60'
              }`}
            >
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-leopard-subtle">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-3xl">
                    {cat?.emoji || '☕'}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#B55B10]">
                    {cat?.name}
                  </span>
                  {item.isNewMenu && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#D97724]/15 px-1.5 py-0.5 text-[9px] font-extrabold text-[#B55B10]">
                      <Sparkles className="h-2.5 w-2.5" /> Baru
                    </span>
                  )}
                  {!item.available && (
                    <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-bold text-stone-700">
                      Habis
                    </span>
                  )}
                </div>
                <h3 className="mt-0.5 text-sm font-extrabold text-[#1D140E] line-clamp-1">
                  {item.name}
                </h3>
                <p className="mt-1 text-xs text-[#624D3C] line-clamp-2">{item.description}</p>
                <p className="mt-2 font-num text-sm font-extrabold text-[#C81D1D]">
                  {formatIDR(item.price)}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Item Detail Modal */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
            onClick={() => setSelectedItem(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 14 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-3xl border border-[#8A5624]/20 bg-white shadow-2xl"
            >
              <div className="relative h-64 w-full bg-leopard-subtle">
                {selectedItem.imageUrl ? (
                  <img
                    src={selectedItem.imageUrl}
                    alt={selectedItem.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-6xl">
                    {catMap.get(selectedItem.categoryId)?.emoji || '☕'}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  aria-label="Tutup detail menu"
                  className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-[#1D140E] shadow-sm"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#B55B10]">
                    {catMap.get(selectedItem.categoryId)?.name}
                  </span>
                  <div className="mt-1 flex items-start justify-between gap-3">
                    <h3 className="text-lg font-extrabold text-[#1D140E]">{selectedItem.name}</h3>
                    <span className="font-num text-lg font-extrabold text-[#C81D1D] shrink-0">
                      {formatIDR(selectedItem.price)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#624D3C]">
                    {selectedItem.description}
                  </p>
                </div>

                {selectedItem.variants.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#624D3C]">
                      Pilihan Varian
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {selectedItem.variants.map((v) => (
                        <span
                          key={v.id}
                          className="rounded-full border border-[#8A5624]/18 bg-[#FAF2E2] px-3 py-1 text-xs font-bold text-[#1D140E]"
                        >
                          {v.name} {v.priceDelta > 0 ? `(+${formatIDR(v.priceDelta)})` : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedItem.available ? (
                  <a
                    href={buildWhatsappLink(selectedItem)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#198754] py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#146c43]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Pesan via WhatsApp Kafe</span>
                  </a>
                ) : (
                  <div className="rounded-full bg-stone-200 py-3 text-center text-xs font-bold text-stone-600">
                    Sedang Habis Hari Ini
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
