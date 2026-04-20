'use client'

import { useState, useMemo } from 'react'
import { Search, RefreshCw, Github } from 'lucide-react'
import { useRepos } from '@/hooks/use-repos'
import { RepoCard } from '@/components/repo-card'
import { cn } from '@/lib/utils'

export default function DashboardPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  const { repos, hasNext, isLoading, isFetching, error } = useRepos(page)

  const filteredRepos = useMemo(() => {
    if (!search.trim()) return repos
    const q = search.toLowerCase()
    return repos.filter(
      (r) =>
        r.full_name.toLowerCase().includes(q) ||
        (r.description?.toLowerCase().includes(q) ?? false) ||
        (r.language?.toLowerCase().includes(q) ?? false),
    )
  }, [repos, search])

  return (
    <div className="px-6 py-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[hsl(var(--foreground))]">
            Your Repositories
          </h1>
          <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
            Select a repo to start an audit. Results are ready in under 2 minutes.
          </p>
        </div>

        {isFetching && !isLoading && (
          <div className="flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))]">
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            Refreshing…
          </div>
        )}
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" />
        <input
          type="search"
          placeholder="Filter repositories by name, language, or description…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-surface-border bg-surface-card py-2.5 pl-10 pr-4 text-sm text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground))] focus:border-brand/50 focus:outline-none focus:ring-2 focus:ring-brand/30 transition-colors"
        />
      </div>

      {/* Error state */}
      {error && (
        <div className="mb-6 rounded-lg border border-risk-critical/30 bg-risk-critical/10 px-4 py-3 text-sm text-risk-critical">
          Failed to load repositories. Please try again.
        </div>
      )}

      {/* Loading skeleton */}
      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-xl border border-surface-border bg-surface-card opacity-50"
            />
          ))}
        </div>
      )}

      {/* Repos grid */}
      {!isLoading && filteredRepos.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRepos.map((repo) => (
            <RepoCard key={repo.id} repo={repo} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && filteredRepos.length === 0 && !error && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-surface-border bg-surface-card py-20 text-center">
          <Github className="mb-4 h-12 w-12 text-[hsl(var(--muted-foreground))]" />
          <h3 className="mb-2 text-lg font-semibold text-[hsl(var(--foreground))]">
            {search ? 'No repos match your search' : 'No repositories found'}
          </h3>
          <p className="max-w-xs text-sm text-[hsl(var(--muted-foreground))]">
            {search
              ? 'Try a different search term.'
              : 'Make sure your GitHub account has repositories and the OAuth scope includes repo access.'}
          </p>
        </div>
      )}

      {/* Pagination */}
      {!isLoading && (repos.length > 0 || page > 1) && (
        <div className="mt-8 flex items-center justify-between">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className={cn(
              'rounded-lg border border-surface-border px-4 py-2 text-sm font-medium transition-all duration-150',
              'focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-surface',
              page === 1
                ? 'cursor-not-allowed opacity-40 text-[hsl(var(--muted-foreground))]'
                : 'hover:border-brand/50 hover:bg-brand/10 hover:text-brand text-[hsl(var(--foreground))]',
            )}
          >
            Previous
          </button>

          <span className="text-sm text-[hsl(var(--muted-foreground))]">
            Page {page}
          </span>

          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={!hasNext}
            className={cn(
              'rounded-lg border border-surface-border px-4 py-2 text-sm font-medium transition-all duration-150',
              'focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-surface',
              !hasNext
                ? 'cursor-not-allowed opacity-40 text-[hsl(var(--muted-foreground))]'
                : 'hover:border-brand/50 hover:bg-brand/10 hover:text-brand text-[hsl(var(--foreground))]',
            )}
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}
