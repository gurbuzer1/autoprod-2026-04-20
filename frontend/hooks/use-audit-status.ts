'use client'

import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import type { AuditStatus, AuditStatusResponse } from '@/types/api'

const TERMINAL_STATUSES: AuditStatus[] = ['complete', 'failed', 'cancelled']

export function useAuditStatus(auditId: string) {
  return useQuery<AuditStatusResponse>({
    queryKey: ['audit-status', auditId],
    queryFn: () => apiClient.get<AuditStatusResponse>(`/audits/${auditId}`),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      if (!status) return 3000
      return TERMINAL_STATUSES.includes(status) ? false : 3000
    },
    staleTime: 0,
  })
}
