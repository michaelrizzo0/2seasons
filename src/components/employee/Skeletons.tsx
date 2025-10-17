export function CalendarSkeleton() {
  return (
    <div className="glass rounded-xl2 p-6 animate-pulse">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="h-8 bg-white/10 rounded w-32"></div>
        <div className="flex gap-2">
          <div className="h-10 bg-white/10 rounded w-20"></div>
          <div className="h-10 bg-white/10 rounded w-20"></div>
          <div className="h-10 bg-white/10 rounded w-20"></div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="space-y-2">
        {/* Day Headers */}
        <div className="grid grid-cols-7 gap-2 mb-4">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="h-8 bg-white/5 rounded"></div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7 gap-2">
          {[...Array(35)].map((_, i) => (
            <div key={i} className="h-24 bg-white/5 rounded"></div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="glass rounded-xl2 overflow-hidden">
      {/* Table Header */}
      <div className="bg-white/5 border-b border-white/10 p-6">
        <div className="grid grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-6 bg-white/10 rounded"></div>
          ))}
        </div>
      </div>

      {/* Table Rows */}
      <div className="divide-y divide-white/5">
        {[...Array(rows)].map((_, i) => (
          <div key={i} className="p-6 animate-pulse">
            <div className="grid grid-cols-6 gap-4 items-center">
              {/* Avatar + Name */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white/10"></div>
                <div className="h-5 bg-white/10 rounded w-24"></div>
              </div>
              {/* Other columns */}
              {[...Array(5)].map((_, j) => (
                <div key={j} className="h-5 bg-white/10 rounded"></div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      <div className="px-6 py-4 border-t border-white/10 flex items-center justify-between animate-pulse">
        <div className="flex items-center gap-4">
          <div className="h-8 bg-white/10 rounded w-24"></div>
          <div className="h-5 bg-white/10 rounded w-32"></div>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-10 bg-white/10 rounded w-16"></div>
          <div className="h-10 bg-white/10 rounded w-16"></div>
          <div className="h-10 bg-white/10 rounded w-24"></div>
          <div className="h-10 bg-white/10 rounded w-16"></div>
          <div className="h-10 bg-white/10 rounded w-16"></div>
        </div>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="animate-pulse">
        <div className="h-8 bg-white/10 rounded w-48 mb-2"></div>
        <div className="h-5 bg-white/10 rounded w-64"></div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="glass rounded-xl2 p-6 animate-pulse">
            <div className="flex items-center justify-between mb-4">
              <div className="h-5 bg-white/10 rounded w-24"></div>
              <div className="w-10 h-10 bg-white/10 rounded-lg"></div>
            </div>
            <div className="h-8 bg-white/10 rounded w-20"></div>
          </div>
        ))}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Calendar Skeleton */}
        <CalendarSkeleton />

        {/* Side Panel */}
        <div className="space-y-6">
          <div className="glass rounded-xl2 p-6 animate-pulse">
            <div className="h-6 bg-white/10 rounded w-32 mb-4"></div>
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-white/5 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function FormSkeleton() {
  return (
    <div className="glass rounded-xl2 p-6 space-y-6 animate-pulse">
      {/* Header */}
      <div className="h-7 bg-white/10 rounded w-48"></div>

      {/* Form Fields */}
      {[...Array(5)].map((_, i) => (
        <div key={i} className="space-y-2">
          <div className="h-5 bg-white/10 rounded w-32"></div>
          <div className="h-12 bg-white/5 rounded"></div>
        </div>
      ))}

      {/* Buttons */}
      <div className="flex gap-3 pt-4">
        <div className="h-11 bg-white/10 rounded w-24"></div>
        <div className="h-11 bg-white/10 rounded w-24"></div>
      </div>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="glass rounded-xl2 p-6 animate-pulse">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-lg bg-white/10"></div>
        <div className="flex-1 space-y-3">
          <div className="h-6 bg-white/10 rounded w-3/4"></div>
          <div className="h-4 bg-white/10 rounded w-full"></div>
          <div className="h-4 bg-white/10 rounded w-5/6"></div>
        </div>
      </div>
    </div>
  );
}
