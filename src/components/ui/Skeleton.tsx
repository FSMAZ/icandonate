export function Skeleton({
  className = "",
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={`skeleton ${className}`}
      style={style}
      aria-hidden
    />
  );
}

export function SkeletonText({
  lines = 3,
  className = "",
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <div className={`space-y-2 ${className}`} aria-hidden>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className="h-3 rounded-md"
          style={{ width: `${92 - i * 12}%` }}
        />
      ))}
    </div>
  );
}

export function CampaignCardSkeleton() {
  return (
    <div
      className="rounded-2xl border border-border/80 bg-surface p-4"
      aria-busy="true"
      aria-label="Loading campaign"
    >
      <Skeleton className="h-3 w-24 rounded-md" />
      <Skeleton className="mt-3 h-5 w-3/4 rounded-md" />
      <SkeletonText lines={2} className="mt-3" />
      <Skeleton className="mt-4 h-2 w-full rounded-full" />
      <Skeleton className="mt-3 h-9 w-28 rounded-xl" />
    </div>
  );
}

export function CampaignListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      className="grid gap-3 md:grid-cols-2"
      role="status"
      aria-live="polite"
      aria-label="Loading campaigns"
    >
      {Array.from({ length: count }).map((_, i) => (
        <CampaignCardSkeleton key={i} />
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}
