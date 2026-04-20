'use client'

import { AuthGuard } from '@/components/auth-guard'
import { NavSidebar } from '@/components/nav-sidebar'
import { AuditProgress } from '@/components/audit-progress'

interface ProgressPageProps {
  params: { auditId: string }
}

export default function AuditProgressPage({ params }: ProgressPageProps) {
  return (
    <AuthGuard>
      <div className="flex min-h-screen bg-surface">
        <NavSidebar />
        <main className="flex-1 md:ml-60 flex items-center justify-center px-6 py-8">
          <div className="w-full max-w-lg">
            <AuditProgress auditId={params.auditId} />
          </div>
        </main>
      </div>
    </AuthGuard>
  )
}
