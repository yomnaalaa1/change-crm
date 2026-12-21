import { Skeleton } from '@/components/ui/skeleton';

export default function PackagesLoading() {
  return (
    <div role="status" aria-label="Loading packages" className="space-y-4">
      <Skeleton className="h-5 w-16" />
      <Skeleton className="h-8 w-56" />
      <div className="rounded-card border border-line bg-surface p-3.5 shadow-card lg:p-[18px]">
        <div className="space-y-4">
          <Skeleton className="h-5 w-48" />
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="col-span-2 h-20 sm:col-span-1" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-11 w-20" />
            <Skeleton className="h-11 w-28" />
            <Skeleton className="h-11 w-24" />
          </div>
        </div>
      </div>
      {[0, 1].map((section) => (
        <div key={section} className="space-y-2.5">
          <Skeleton className="h-5 w-32" />
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            {[0, 1, 2].map((card) => (
              <Skeleton key={card} className="h-36" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
