export function PageSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:p-5"
          >
            <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
            <div className="mt-3 h-8 w-32 animate-pulse rounded bg-slate-200" />
            <div className="mt-2 h-3 w-40 animate-pulse rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
        <div className="mb-4 h-4 w-48 animate-pulse rounded bg-slate-200" />
        <div className="h-72 animate-pulse rounded-lg bg-slate-100 md:h-80" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:p-5"
          >
            <div className="mb-4 h-4 w-32 animate-pulse rounded bg-slate-200" />
            <div className="h-64 animate-pulse rounded-lg bg-slate-100 md:h-72" />
          </div>
        ))}
      </div>
    </div>
  );
}
