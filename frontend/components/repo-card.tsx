'use client'

import { formatDistanceToNow } from 'date-fns'
import { Star, Lock, Globe, GitBranch, Loader2, Zap } from 'lucide-react'
import { useStartAudit } from '@/hooks/use-start-audit'
import type { Repo } from '@/types/api'
import { cn } from '@/lib/utils'

const languageColors: Record<string, string> = {
  TypeScript: '#3178C6',
  JavaScript: '#F7DF1E',
  Python: '#3776AB',
  Rust: '#DEA584',
  Go: '#00ADD8',
  Java: '#ED8B00',
  'C#': '#239120',
  'C++': '#F34B7D',
  Ruby: '#CC342D',
  PHP: '#777BB4',
  Swift: '#FA7343',
  Kotlin: '#A97BFF',
  Dart: '#0175C2',
  Elixir: '#4B275F',
  Haskell: '#5D4F85',
}

function LanguageDot({ language }: { language: string }) {
  const color = languageColors[language] ?? '#6B7280'
  return (
    <span className="flex items-center gap-1.5 text-xs text-[hsl(var(--muted-foreground))]">
      <span
        className="inline-block h-2.5 w-2.5 rounded-full flex-shrink-0"
        style={{ backgroundColor: color }}
      />
      {language}
    </span>
  )
}

interface RepoCardProps {
  repo: Repo
}

export function RepoCard({ repo }: RepoCardProps) {
  const mutation = useStartAudit()
  const isPending = mutation.isPending

  function handleAudit() {
    if (!isPending) {
      mutation.mutate({ repo_full_name: repo.full_name })
    }
  }

  return (
    <div
      className={cn(
        'group relative flex flex-col rounded-xl border border-surface-border bg-surface-card p-5 transition-all duration-200',
        'hover:border-brand/30 hover:shadow-lg hover:shadow-brand/5',
        isPending && 'opacity-70',
      )}
    >
      {/* Privacy badge */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs text-[hsl(var(--muted-foreground))]">
          {repo.private ? (
            <>
              <Lock className="h-3 w-3" />
              Private
            </>
          ) : (
            <>
              <Globe className="h-3 w-3" />
              Public
            </>
          )}
        </div>
        <div className="flex items-center gap-1 text-xs text-[hsl(var(--muted-foreground))]">
          <Star className="h-3 w-3 text-yellow-400" />
          {repo.stargazers_count.toLocaleString()}
        </div>
      </div>

      {/* Name */}
      <h3 className="mb-1.5 font-semibold text-[hsl(var(--foreground))] leading-snug line-clamp-1 group-hover:text-brand transition-colors">
        {repo.name}
      </h3>
      <p className="text-xs text-[hsl(var(--muted-foreground))] font-mono mb-3">
        {repo.full_name}
      </p>

      {/* Description */}
      <p className="mb-4 flex-1 text-sm leading-relaxed text-[hsl(var(--muted-foreground))] line-clamp-2">
        {repo.description ?? (
          <span className="italic opacity-60">No description provided.</span>
        )}
      </p>

      {/* Meta row */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {repo.language && <LanguageDot language={repo.language} />}
        <span className="flex items-center gap-1.5 text-xs text-[hsl(var(--muted-foreground))]">
          <GitBranch className="h-3 w-3" />
          {repo.default_branch}
        </span>
        <span className="text-xs text-[hsl(var(--muted-foreground))]">
          Updated{' '}
          {formatDistanceToNow(new Date(repo.pushed_at), { addSuffix: true })}
        </span>
      </div>

      {/* Audit button */}
      <button
        onClick={handleAudit}
        disabled={isPending}
        className={cn(
          'flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all duration-200',
          'focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-surface-card',
          isPending
            ? 'cursor-not-allowed bg-brand/40 text-white/70'
            : 'bg-brand text-white hover:bg-brand-dark hover:-translate-y-0.5 hover:shadow-md hover:shadow-brand/30 active:translate-y-0',
        )}
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Starting audit…
          </>
        ) : (
          <>
            <Zap className="h-4 w-4" />
            Audit this repo
          </>
        )}
      </button>
    </div>
  )
}
