interface TigerEmblemProps {
  className?: string;
  size?: number;
}

export function TigerEmblem({ className = '', size = 36 }: TigerEmblemProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="64" cy="64" r="58" fill="#FAF4E6" stroke="#C81D1D" strokeWidth="5" />
      <circle cx="64" cy="64" r="51" stroke="#C81D1D" strokeWidth="1.6" strokeOpacity="0.65" />
      <path
        d="M35 45C31 32 36 24 46 28L51 34"
        stroke="#C81D1D"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#FDF8EE"
      />
      <path
        d="M93 45C97 32 92 24 82 28L77 34"
        stroke="#C81D1D"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#FDF8EE"
      />
      <path
        d="M34 62C33 44 46 31 64 31C82 31 95 44 94 62C93 74 87 82 81 87C76 92 71 97 64 97C57 97 52 92 47 87C41 82 35 74 34 62Z"
        fill="#FDF8EE"
        stroke="#C81D1D"
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <path d="M64 34V45M55 37L58 45M73 37L70 45" stroke="#C81D1D" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M37 58L47 61M39 68L48 68M91 58L81 61M89 68L80 68" stroke="#C81D1D" strokeWidth="3" strokeLinecap="round" />
      <path d="M46 57L56 60L51 63Z" fill="#C81D1D" />
      <path d="M82 57L72 60L77 63Z" fill="#C81D1D" />
      <path d="M58 70H70L64 77Z" fill="#C81D1D" />
      <path
        d="M64 77V83M55 83C58 86 62 85 64 83C66 85 70 86 73 83"
        stroke="#C81D1D"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M58 88C61 91 67 91 70 88" stroke="#C81D1D" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function BrandBadge({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#C81D1D]/25 bg-[#FAF4E6] shadow-xs">
        <img
          src="./tjap-macan-logo.jpg"
          alt="Logo Kafe Tjap Macan"
          className="h-full w-full object-cover"
        />
      </div>
      {!compact && (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-heritage text-base font-bold tracking-tight text-[#1C1512] truncate">
              Tjap Macan
            </span>
            <span className="inline-flex items-center rounded-full bg-[#C81D1D]/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C81D1D]">
              POS
            </span>
          </div>
          <p className="text-[11px] font-medium text-[#7A6A5C] truncate">Kasir &amp; Manajemen Kafe</p>
        </div>
      )}
    </div>
  );
}
