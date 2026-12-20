export default function ItemCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card">
      <div className="aspect-[4/3] animate-pulse bg-slate-200" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-3/4 animate-pulse rounded-lg bg-slate-200" />
        <div className="space-y-1.5">
          <div className="h-3.5 w-full animate-pulse rounded bg-slate-100" />
          <div className="h-3.5 w-5/6 animate-pulse rounded bg-slate-100" />
        </div>
        <div className="space-y-2 pt-2">
          <div className="h-3.5 w-1/2 animate-pulse rounded bg-slate-100" />
          <div className="h-3.5 w-2/5 animate-pulse rounded bg-slate-100" />
        </div>
        <div className="border-t border-slate-100 pt-3">
          <div className="h-3.5 w-1/3 animate-pulse rounded bg-slate-100" />
          <div className="mt-2 h-3.5 w-2/3 animate-pulse rounded bg-brand-100/70" />
        </div>
      </div>
    </div>
  );
}
