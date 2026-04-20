'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { History, ExternalLink, ShieldCheck } from 'lucide-react'
import { AuthGuard } from '@/components/auth-guard'
import { NavSidebar } from '@/components/nav-sidebar'
import { apiClient } from '@/lib/api-client'
import type { AuditSummary, AuditStatus } from '@/types/api'
import { cn } from '@/lib/utils'

function statusBadge(status: AuditStatus) {
  const map: Record<AuditStatus, { label: string; className: string }> = {
    pending: {
      label: 'Pending',
      className: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
    },
    ingesting: {
      label: 'Ingesting',
      className: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    },
    scanning: {
      label: 'Scanning',
      className: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    },
    analyzing: {
      label: 'Analyzing',
      className: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    },
    complete: {
      label: 'Complete',
      className: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    },
    failed: {
      label: 'Failed',
      className: 'bg-red-500/15 text-red-400 border-red-500/30',
    },
    cancelled: {
      label: 'Cancelled',
      className: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
    },
  }
  const config = map[status] ?? map.pending
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        config.className,
      )}
    >
      {config.label}
    </span>
  )
}

function scoreColor(score: number) {
  if (score >= 80) return 'text-emerald-400'
  if (score >= 60) return 'text-yellow-400'
  if (score >= 40) return 'text-orange-400'
  return 'text-red-400'
}

function HistoryContent() {
  const [audits, setAudits] = useState<AuditSummary[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    apiClient
      .get<AuditSummary[]>('/audits')
      .then(setAudits)
      .catch((e) => setError(e?.detail ?? 'Failed to load history'))
      .finally(() => setIsLoading(false))
  }, [])

  return (
    <div className="px-6 py-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[hsl(var(--foreground))]">
          Audit History
        </h1>
        <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
          All past audits across your repositories.
        </p>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-6 rounded-lg border border-risk-critical/30 bg-risk-critical/10 px-4 py-3 text-sm text-risk-critical">
          {error}
        </div>
      )}

      {/* Skeleton */}
      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-xl border border-surface-border bg-surface-card opacity-50"
            />
          ))}
        </div>
      )}

      {/* Table */}
      {!isLoading && audits.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-surface-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-border bg-surface-card">
                <th className="px-5 py-3.5 text-left font-medium text-[hsl(var(--muted-foreground))]">
                  Repository
                </th>
                <th className="px-5 py-3.5 text-left font-medium text-[hsl(var(--muted-foreground))]">
                  Date
                </th>
                <th className="px-5 py-3.5 text-left font-medium text-[hsl(var(--muted-foreground))]">
                  Status
                </th>
                <th className="px-5 py-3.5 text-left font-medium text-[hsl(var(--muted-foreground))]">
                  Security Score
                </th>
                <th className="px-5 py-3.5 text-right font-medium text-[hsl(var(--muted-foreground))]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {audits.map((audit) => (
                <tr
                  key={audit.audit_id}
                  className="bg-surface transition-colors hover:bg-surface-card/50"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-brand" />
                      <span className="font-medium text-[hsl(var(--foreground))]">
                        {audit.repo_full_name}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-[hsl(var(--muted-foreground))]">
                    {formatDistanceToNow(new Date(audit.created_at), {
                      addSuffix: true,
                    })}
                  </td>
                  <td className="px-5 py-4">{statusBadge(audit.status)}</td>
                  <td className="px-5 py-4">
                    {audit.security_score !== null ? (
                      <span
                        className={cn(
                          'font-semibold tabular-nums',
                          scoreColor(audit.security_score),
                        )}
                      >
                        {audit.security_score}/100
                      </span>
                    ) : (
                      <span className="text-[hsl(var(--muted-foreground))]">—</span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-right">
                    {audit.status === 'complete' ? (
                      <Link
                        href={`/audit/${audit.audit_id}/results`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand/15 px-3 py-1.5 text-xs font-medium text-brand transition-colors hover:bg-brand/25 focus:outline-none focus:ring-2 focus:ring-brand"
                      >
                        View Results
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    ) : audit.status !== 'failed' && audit.status !== 'cancelled' ? (
                      <Link
                        href={`/audit/${audit.audit_id}/progress`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border px-3 py-1.5 text-xs font-medium text-[hsl(var(--muted-foreground))] transition-colors hover:border-brand/40 hover:text-brand focus:outline-none focus:ring-2 focus:ring-brand"
                      >
                        View Progress
                      </Link>
                    ) : (
                      <span className="text-xs text-[hsl(var(--muted-foreground))]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Empty state */}
      {!isLoading && audits.length === 0 && !error && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-surface-border bg-surface-card py-20 text-center">
          <History className="mb-4 h-12 w-12 text-[hsl(var(--muted-foreground))]" />
          <h3 className="mb-2 text-lg font-semibold text-[hsl(var(--foreground))]">
            No audits yet
          </h3>
          <p className="mb-6 max-w-xs text-sm text-[hsl(var(--muted-foreground))]">
            Head to your dashboard and kick off your first audit.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-brand-dark hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-surface"
          >
            Go to Dashboard
          </Link>
        </div>
      )}
    </div>
  )
}

export default function HistoryPage() {
  return (
    <AuthGuard>
      <div className="flex min-h-screen bg-surface">
        <NavSidebar />
        <main className="flex-1 md:ml-60 min-w-0">
          <HistoryContent />
        </main>
      </div>
    </AuthGuard>
  )
}
