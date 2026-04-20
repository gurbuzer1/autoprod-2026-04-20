'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, AlertCircle } from 'lucide-react'
import { AuthGuard } from '@/components/auth-guard'
import { NavSidebar } from '@/components/nav-sidebar'
import { ResultsTabs } from '@/components/results-tabs'
import { useAuditStatus } from '@/hooks/use-audit-status'
import { useAuditResults } from '@/hooks/use-audit-results'

interface ResultsPageProps {
  params: { auditId: string }
}

function ResultsContent({ auditId }: { auditId: string }) {
  const router = useRouter()
  const { data: statusData, isLoading: statusLoading } = useAuditStatus(auditId)
  const { data: results, isLoading: resultsLoading } = useAuditResults(
    auditId,
    statusData?.status,
  )

  // Redirect to progress if not yet complete
  useEffect(() => {
    if (!statusLoading && statusData) {
      if (statusData.status === 'failed' || statusData.status === 'cancelled') {
        router.replace(`/audit/${auditId}/progress`)
      } else if (
        statusData.status !== 'complete'
      ) {
        router.replace(`/audit/${auditId}/progress`)
      }
    }
  }, [statusData, statusLoading, auditId, router])

  if (statusLoading || resultsLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-brand" />
          <p className="text-sm text-[hsl(var(--muted-foreground))]">
            Loading results…
          </p>
        </div>
      </div>
    )
  }

  if (!results) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <AlertCircle className="h-12 w-12 text-[hsl(var(--muted-foreground))]" />
        <p className="text-[hsl(var(--muted-foreground))]">Results not available yet.</p>
      </div>
    )
  }

  return (
    <div className="px-6 py-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <p className="text-sm text-[hsl(var(--muted-foreground))] mb-1">
          Audit results for
        </p>
        <h1 className="text-2xl font-bold text-[hsl(var(--foreground))]">
          {results.repo_full_name}
        </h1>
      </div>

      <ResultsTabs results={results} />
    </div>
  )
}

export default function AuditResultsPage({ params }: ResultsPageProps) {
  return (
    <AuthGuard>
      <div className="flex min-h-screen bg-surface">
        <NavSidebar />
        <main className="flex-1 md:ml-60 min-w-0">
          <ResultsContent auditId={params.auditId} />
        </main>
      </div>
    </AuthGuard>
  )
}
