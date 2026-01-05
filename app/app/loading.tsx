export default function DashboardLoading() {
  return (
    <div className="max-w-6xl">
      <div className="animate-pulse space-y-6">
        {/* Header skeleton */}
        <div>
          <div className="h-8 w-48 bg-[var(--bg-tertiary)] rounded mb-2" />
          <div className="h-4 w-72 bg-[var(--bg-tertiary)] rounded" />
        </div>

        {/* Stats skeleton */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-[var(--bg-tertiary)]" />
                <div>
                  <div className="h-6 w-12 bg-[var(--bg-tertiary)] rounded mb-2" />
                  <div className="h-4 w-20 bg-[var(--bg-tertiary)] rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Content skeleton */}
        <div className="card">
          <div className="h-6 w-48 bg-[var(--bg-tertiary)] rounded mb-6" />
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4 p-4 rounded-lg bg-[var(--bg-tertiary)]">
                <div className="w-10 h-10 rounded-full bg-[var(--bg-secondary)]" />
                <div className="flex-1">
                  <div className="h-4 w-32 bg-[var(--bg-secondary)] rounded mb-2" />
                  <div className="h-3 w-24 bg-[var(--bg-secondary)] rounded" />
                </div>
                <div>
                  <div className="h-4 w-20 bg-[var(--bg-secondary)] rounded mb-2" />
                  <div className="h-3 w-16 bg-[var(--bg-secondary)] rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

