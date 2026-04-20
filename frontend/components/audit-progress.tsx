'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  Loader2,
  CheckCircle2,
  XCircle,
  RefreshCw,
  FileSearch,
  Database,
  Brain,
  Download,
} from 'lucide-react'
import { useAuditStatus } from '@/hooks/use-audit-status'
import { useStartAudit } from '@/hooks/use-start-audit'
import type { AuditStatus } from '@/types/api'
import { cn } from '@/lib/utils'

interface StepConfig {
  label: string
  description: string
  icon: React.ElementType
  order: number
}

const STEP_MAP: Record<AuditStatus, StepConfig> = {
  pending: {
    label: 'Queued',
    description: 'Your audit is queued and will begin shortly.',
    icon: Loader2,
    order: 0,
  },
  ingesting: {
    label: 'Cloning repository',
    description: 'Fetching your source code from GitHub.',
    icon: Download,
    order: 1,
  },
  scanning: {
    label: 'Scanning files',
    description: 'Analyzing file structure, routes, and dependencies.',
    icon: FileSearch,
    order: 2,
  },
  analyzing: {
    label: 'AI analysis',
    description: 'Generating owner\'s manual, security scorecard, and pitch summary.',
    icon: Brain,
    order: 3,
  },
  complete: {
    label: 'Complete',
    description: 'Your audit is ready to view.',
    icon: CheckCircle2,
    order: 4,
  },
  failed: {
    label: 'Failed',
    description: 'Something went wrong during the audit.',
    icon: XCircle,
    order: -1,
  },
  cancelled: {
    label: 'Cancelled',
    description: 'This audit was cancelled.',
    icon: XCircle,
    order: -1,
  },
}

const ORDERED_STEPS: AuditStatus[] = [
  'pending',
  'ingesting',
  'scanning',
  'analyzing',
  'complete',
]

interface AuditProgressProps {
  auditId: string
}

export function AuditProgress({ auditId }: AuditProgressProps) {
  const router = useRouter()
  const { data, isLoading, error } = useAuditStatus(auditId)
  const retryMutation = useStartAudit()

  // Auto-redirect when complete
  useEffect(() => {
    if (data?.status === 'complete') {
      const timer = setTimeout(() => {
        router.push(`/audit/${auditId}/results`)
      }, 1200)
      return () => clearTimeout(timer)
    }
  }, [data?.status, auditId, router])

  if (isLoading) {
    return (
      <div className="flex flex-col items-center gap-4 py-16">
        <Loader2 className="h-8 w-8 animate-spin text-brand" />
        <p className="text-sm text-[hsl(var(--muted-foreground))]">Loading audit status…</p>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-risk-critical/30 bg-risk-critical/10 p-6 text-center">
        <XCircle className="mx-auto mb-3 h-10 w-10 text-risk-critical" />
        <p className="font-semibold text-[hsl(var(--foreground))]">Failed to load audit</p>
        <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
          {error instanceof Error ? error.message : 'Unknown error'}
        </p>
      </div>
    )
  }

  const currentConfig = STEP_MAP[data.status]
  const currentOrder = currentConfig.order
  const isFailed = data.status === 'failed' || data.status === 'cancelled'
  const isComplete = data.status === 'complete'

  // Calculate progress percentage
  const progressPct = isComplete
    ? 100
    : isFailed
      ? 0
      : Math.round((currentOrder / 4) * 100)

  return (
    <div className="rounded-2xl border border-surface-border bg-surface-card p-8">
      {/* Header */}
      <div className="mb-6 text-center">
        <p className="mb-1 text-xs font-medium uppercase tracking-widest text-[hsl(var(--muted-foreground))]">
          Auditing
        </p>
        <h2 className="text-xl font-bold text-[hsl(var(--foreground))]">
          {data.repo_full_name}
        </h2>
        {data.file_count && (
          <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
            <Database className="mr-1 inline h-3.5 w-3.5" />
            {data.file_count.toLocaleString()} files
          </p>
        )}
      </div>

      {/* Progress bar */}
      <div className="mb-8">
        <div className="mb-2 flex justify-between text-xs text-[hsl(var(--muted-foreground))]">
          <span>Progress</span>
          <span>{progressPct}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-border">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-700 ease-out',
              isFailed ? 'bg-risk-critical' : 'bg-brand',
              !isComplete && !isFailed && 'animate-pulse',
            )}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Steps */}
      <div className="mb-8 space-y-3">
        {ORDERED_STEPS.map((stepStatus) => {
          const config = STEP_MAP[stepStatus]
          const stepOrder = config.order
          const isDone = !isFailed && stepOrder < currentOrder
          const isCurrentStep = data.status === stepStatus
          const isPending = stepOrder > currentOrder && !isFailed
          const Icon = config.icon

          return (
            <div
              key={stepStatus}
              className={cn(
                'flex items-center gap-3 rounded-lg px-4 py-3 transition-all duration-300',
                isCurrentStep && !isComplete && 'bg-brand/10 border border-brand/20',
                isDone && 'opacity-60',
                isPending && 'opacity-30',
                isComplete && stepStatus === 'complete' && 'bg-emerald-500/10 border border-emerald-500/20',
              )}
            >
              {/* Icon */}
              <div
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                  isDone || (isComplete && stepStatus === 'complete')
                    ? 'bg-emerald-500/20'
                    : isCurrentStep
                      ? 'bg-brand/20'
                      : 'bg-surface-border',
                )}
              >
                {isDone || (isComplete && stepStatus === 'complete') ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : isCurrentStep && !isComplete ? (
                  <Icon className="h-4 w-4 animate-spin text-brand" />
                ) : (
                  <Icon className="h-4 w-4 text-[hsl(var(--muted-foreground))]" />
                )}
              </div>

              {/* Label */}
              <div className="flex-1 min-w-0">
                <p
                  className={cn(
                    'text-sm font-medium',
                    isCurrentStep && !isDone ? 'text-[hsl(var(--foreground))]' : 'text-[hsl(var(--muted-foreground))]',
                    isComplete && stepStatus === 'complete' && 'text-emerald-400',
                  )}
                >
                  {config.label}
                </p>
                {isCurrentStep && (
                  <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">
                    {data.current_step || config.description}
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Status messages */}
      {isComplete && (
        <div className="flex items-center justify-center gap-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-4 py-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
          <p className="text-sm font-medium text-emerald-400">
            Audit complete — redirecting to results…
          </p>
        </div>
      )}

      {isFailed && (
        <div className="space-y-3">
          <div className="flex items-start gap-3 rounded-lg bg-risk-critical/10 border border-risk-critical/30 px-4 py-3">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-risk-critical" />
            <div>
              <p className="text-sm font-medium text-risk-critical">
                {data.status === 'cancelled' ? 'Audit cancelled' : 'Audit failed'}
              </p>
              <p className="mt-0.5 text-xs text-[hsl(var(--muted-foreground))]">
                {data.current_step || 'An unexpected error occurred.'}
              </p>
            </div>
          </div>
          {data.status === 'failed' && (
            <button
              onClick={() =>
                retryMutation.mutate({ repo_full_name: data.repo_full_name })
              }
              disabled={retryMutation.isPending}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-brand-dark hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-surface-card disabled:cursor-not-allowed disabled:opacity-50"
            >
              {retryMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Retry audit
            </button>
          )}
        </div>
      )}

      {!isComplete && !isFailed && (
        <p className="text-center text-xs text-[hsl(var(--muted-foreground))]">
          This page auto-refreshes. Results are typically ready in 1–2 minutes.
        </p>
      )}
    </div>
  )
}
