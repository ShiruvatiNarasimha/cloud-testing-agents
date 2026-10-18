/* Loading states for /app. ContentSkeleton fills the main column during
   navigation (via app/app/loading.tsx) so the sidebar and header stay mounted.
   ShellSkeleton is only for the very first paint, before the workspace has
   been read from storage. */

export function ContentSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <div className="h-7 w-56 animate-pulse rounded-md bg-paper-3/50" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded-md bg-paper-3/35" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[92px] animate-pulse rounded-xl bg-paper-3/40" />
        ))}
      </div>
      <div className="h-[320px] animate-pulse rounded-xl bg-paper-3/30" />
    </div>
  );
}

export function ShellSkeleton() {
  return (
    <div className="flex min-h-dvh bg-paper">
      <aside className="hidden w-[248px] shrink-0 border-r border-line bg-paper-2/40 lg:block">
        <div className="space-y-3 p-4">
          <div className="h-9 animate-pulse rounded-lg bg-paper-3/60" />
          <div className="mt-6 space-y-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-7 animate-pulse rounded-md bg-paper-3/40" />
            ))}
          </div>
        </div>
      </aside>
      <div className="flex-1">
        <div className="h-14 border-b border-line" />
        <div className="mx-auto max-w-[1240px] px-4 pt-6 md:px-8 md:pt-8">
          <ContentSkeleton />
        </div>
      </div>
    </div>
  );
}
