interface LoadingSkeletonProps {
  className?: string;
  variant?: "text" | "card" | "circle";
}

export function LoadingSkeleton({
  className = "",
  variant = "text",
}: LoadingSkeletonProps) {
  const baseClass = "animate-pulse bg-white/10 rounded-xl";

  const variantClass = {
    text: "h-4 w-full",
    card: "h-32 w-full",
    circle: "h-12 w-12 rounded-full",
  }[variant];

  return <div className={`${baseClass} ${variantClass} ${className}`} />;
}

export function BookingCardSkeleton() {
  return (
    <div className="glass rounded-xl2 p-6 space-y-3">
      <LoadingSkeleton className="h-6 w-3/4" />
      <LoadingSkeleton className="h-4 w-1/2" />
      <LoadingSkeleton className="h-4 w-full" />
      <div className="flex gap-2 pt-2">
        <LoadingSkeleton className="h-8 w-20" />
        <LoadingSkeleton className="h-8 w-20" />
      </div>
    </div>
  );
}

export function CalendarSkeleton() {
  return (
    <div className="glass rounded-xl2 p-6">
      <div className="mb-4">
        <LoadingSkeleton className="h-8 w-48 mx-auto" />
      </div>
      <div className="grid grid-cols-7 gap-2">
        {Array.from({ length: 42 }).map((_, i) => (
          <LoadingSkeleton key={i} className="h-12" />
        ))}
      </div>
    </div>
  );
}
