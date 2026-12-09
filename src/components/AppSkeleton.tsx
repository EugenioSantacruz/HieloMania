import { IceLoader } from './IceLoader';

export function AppSkeleton() {
  return (
    <div className="min-h-screen bg-[#f4f8fc] pb-20 lg:pb-8">
      {/* Header Skeleton */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="skeleton-ice h-9 w-9 rounded-xl" />
            <div className="space-y-1.5">
              <div className="skeleton-ice h-4 w-28 rounded-md" />
              <div className="skeleton-ice h-3 w-20 rounded-md" />
            </div>
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="skeleton-ice h-9 w-24 rounded-xl" />
            ))}
          </div>

          <div className="skeleton-ice h-8 w-24 rounded-xl" />
        </div>
      </header>

      {/* Main Content Skeleton */}
      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
        {/* Top Loader Banner */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-sky-200/80 bg-white/90 py-6 shadow-xs">
          <IceLoader size="md" label="Cargando HieloMania..." />
        </div>

        {/* KPI Cards Skeleton */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
            >
              <div className="skeleton-ice h-3 w-20 rounded" />
              <div className="skeleton-ice h-7 w-28 rounded-lg" />
              <div className="skeleton-ice h-3 w-24 rounded" />
            </div>
          ))}
        </div>

        {/* Chart & List Skeleton */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-2">
            <div className="flex items-center justify-between">
              <div className="skeleton-ice h-4 w-36 rounded" />
              <div className="skeleton-ice h-4 w-20 rounded" />
            </div>
            <div className="flex h-40 items-end gap-3 pt-4">
              {[45, 70, 55, 90, 65, 80, 50].map((h, idx) => (
                <div
                  key={idx}
                  className="skeleton-ice flex-1 rounded-t-lg"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="skeleton-ice h-4 w-32 rounded" />
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center justify-between gap-2 py-1.5">
                <div className="space-y-1.5">
                  <div className="skeleton-ice h-3.5 w-28 rounded" />
                  <div className="skeleton-ice h-3 w-20 rounded" />
                </div>
                <div className="skeleton-ice h-4 w-16 rounded" />
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Mobile Bottom Nav Skeleton */}
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-slate-200 bg-white/95 py-2.5 backdrop-blur lg:hidden">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <div className="skeleton-ice h-5 w-5 rounded-md" />
            <div className="skeleton-ice h-2.5 w-10 rounded" />
          </div>
        ))}
      </nav>
    </div>
  );
}
