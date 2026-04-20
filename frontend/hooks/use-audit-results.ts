'use client'

import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import type { AuditResults, AuditStatus } from '@/types/api'

export function useAuditResults(auditId: string, auditStatus?: AuditStatus) {
  return useQuery<AuditResults>({
    queryKey: ['audit-results', auditId],
    queryFn: () => apiClient.get<AuditResults>(`/audits/${auditId}/results`),
    enabled: auditStatus === 'complete',
    staleTime: Infinity,
  })
}
