export default function RootLoading() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="animate-pulse space-y-8 py-2"
    >
      {/* Breadcrumb bar skeleton */}
      <div className="flex items-center justify-between gap-4">
        <div className="h-11 w-40 rounded-xl bg-slate-200/80" />
        <div className="hidden h-5 w-48 rounded-lg bg-slate-200/70 sm:block" />
      </div>

      {/* Hero / header skeleton */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8">
        <div className="h-6 w-44 rounded-full bg-teal-100/80" />
        <div className="mt-4 h-9 w-3/4 max-w-xl rounded-xl bg-slate-200/90" />
        <div className="mt-3 h-4 w-full max-w-2xl rounded-lg bg-slate-200/70" />
        <div className="mt-2 h-4 w-2/3 max-w-lg rounded-lg bg-slate-200/60" />
        <div className="mt-6 flex flex-wrap gap-3">
          <div className="h-12 w-44 rounded-xl bg-slate-200/90" />
          <div className="h-12 w-40 rounded-xl bg-slate-200/70" />
        </div>
      </div>

      {/* Content cards grid skeleton */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((idx) => (
          <div
            key={idx}
            className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="h-6 w-24 rounded-full bg-slate-200/80" />
                <div className="h-6 w-28 rounded-full bg-emerald-100/80" />
              </div>
              <div className="h-6 w-4/5 rounded-lg bg-slate-200/90" />
              <div className="h-4 w-3/5 rounded-lg bg-slate-200/70" />
              <div className="h-12 w-full rounded-xl bg-slate-100" />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
              <div className="h-11 rounded-xl bg-teal-100/80" />
              <div className="h-11 rounded-xl bg-slate-200/80" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
