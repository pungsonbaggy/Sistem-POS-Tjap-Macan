import type { NavTab } from '../types/pos';

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-busy="true" aria-label="Memuat dashboard">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="skeleton-shimmer h-7 w-44 rounded-lg" />
          <div className="skeleton-shimmer h-4 w-72 rounded-md" />
        </div>
        <div className="skeleton-shimmer h-10 w-36 rounded-full" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-[#785A3C]/12 bg-white p-5 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="skeleton-shimmer h-3.5 w-24 rounded" />
              <div className="skeleton-shimmer h-7 w-7 rounded-lg" />
            </div>
            <div className="skeleton-shimmer h-8 w-36 rounded-lg" />
            <div className="skeleton-shimmer h-2 w-full rounded-full" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-[#785A3C]/12 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="skeleton-shimmer h-5 w-44 rounded" />
            <div className="skeleton-shimmer h-8 w-32 rounded-full" />
          </div>
          <div className="flex items-end gap-3 h-52 pt-4">
            {[45, 70, 52, 85, 64, 92, 76].map((h, idx) => (
              <div
                key={idx}
                className="skeleton-shimmer flex-1 rounded-t-xl"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-[#785A3C]/12 bg-white p-6 space-y-4">
          <div className="skeleton-shimmer h-5 w-36 rounded" />
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="skeleton-shimmer h-10 w-10 rounded-full shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="skeleton-shimmer h-3.5 w-3/4 rounded" />
                <div className="skeleton-shimmer h-3 w-1/2 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PosSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12" role="status" aria-busy="true" aria-label="Memuat kasir">
      <div className="lg:col-span-8 space-y-4">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton-shimmer h-10 w-28 rounded-full" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-[#785A3C]/12 bg-white p-3.5 space-y-3">
              <div className="skeleton-shimmer h-28 w-full rounded-xl" />
              <div className="skeleton-shimmer h-4 w-4/5 rounded" />
              <div className="flex justify-between items-center">
                <div className="skeleton-shimmer h-4 w-20 rounded" />
                <div className="skeleton-shimmer h-8 w-8 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="lg:col-span-4 rounded-2xl border border-[#785A3C]/12 bg-white p-5 space-y-4 h-96">
        <div className="skeleton-shimmer h-6 w-40 rounded" />
        <div className="skeleton-shimmer h-14 w-full rounded-xl" />
        <div className="skeleton-shimmer h-14 w-full rounded-xl" />
        <div className="skeleton-shimmer h-12 w-full rounded-full mt-auto" />
      </div>
    </div>
  );
}

export function TableSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-busy="true" aria-label="Memuat data">
      <div className="flex items-center justify-between">
        <div className="skeleton-shimmer h-8 w-48 rounded-lg" />
        <div className="skeleton-shimmer h-10 w-36 rounded-full" />
      </div>
      <div className="rounded-2xl border border-[#785A3C]/12 bg-white p-5 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 py-2">
            <div className="skeleton-shimmer h-12 w-12 rounded-xl shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="skeleton-shimmer h-4 w-1/3 rounded" />
              <div className="skeleton-shimmer h-3 w-1/2 rounded" />
            </div>
            <div className="skeleton-shimmer h-8 w-24 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function TabSkeleton({ tab }: { tab: NavTab }) {
  if (tab === 'pos') return <PosSkeleton />;
  if (tab === 'menu' || tab === 'reports' || tab === 'settings') return <TableSkeleton />;
  return <DashboardSkeleton />;
}
