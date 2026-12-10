import tjapMacanLogo from '../assets/tjap-macan-logo.jpg';

interface TigerEmblemProps {
  className?: string;
  size?: number;
}

export function TigerEmblem({ className = '', size = 36 }: TigerEmblemProps) {
  return (
    <div
      style={{ width: size, height: size }}
      className={`relative shrink-0 overflow-hidden rounded-full border border-[#C81D1D]/30 bg-[#FAF4E6] shadow-2xs ${className}`}
    >
      <img
        src={tjapMacanLogo}
        alt="Stempel Tjap Macan"
        className="h-full w-full object-cover scale-110"
      />
    </div>
  );
}

export function BrandBadge({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#C81D1D]/25 bg-[#FAF4E6] shadow-xs">
        <img
          src={tjapMacanLogo}
          alt="Logo Kafe Tjap Macan"
          className="h-full w-full object-cover scale-110"
        />
      </div>
      {!compact && (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-heritage text-base font-bold tracking-tight text-[#1A1412] truncate">
              Tjap Macan
            </span>
            <span className="inline-flex items-center rounded-full bg-[#C81D1D]/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C81D1D]">
              POS
            </span>
          </div>
          <p className="text-[11px] font-medium text-[#68594E] truncate">Kasir &amp; Katalog Kafe</p>
        </div>
      )}
    </div>
  );
}
