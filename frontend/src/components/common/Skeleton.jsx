export function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-xl bg-[#181818] p-3.5">
      <div className="mb-3.5 aspect-square w-full rounded-lg bg-[#242424]" />
      <div className="h-4 w-3/4 rounded bg-[#242424]" />
      <div className="mt-2 h-3 w-1/2 rounded bg-[#242424]" />
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="flex animate-pulse items-center gap-3 rounded-lg px-3 py-2">
      <div className="h-10 w-10 shrink-0 rounded bg-[#242424]" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 w-1/3 rounded bg-[#242424]" />
        <div className="h-3 w-1/4 rounded bg-[#242424]" />
      </div>
      <div className="h-3 w-10 rounded bg-[#242424]" />
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div className="space-y-8">
      <div className="h-10 w-56 animate-pulse rounded-lg bg-[#242424]" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-lg bg-[#181818]" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  );
}
