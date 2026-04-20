'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { apiClient, ApiError } from '@/lib/api-client'

type StartAuditPayload = {
  repo_full_name: string
}

type StartAuditResponse = {
  audit_id: string
  repo_full_name: string
  status: string
}

export function useStartAudit() {
  const queryClient = useQueryClient()
  const router = useRouter()

  return useMutation<StartAuditResponse, ApiError, StartAuditPayload>({
    mutationFn: (payload) =>
      apiClient.post<StartAuditResponse>('/audits', payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['audits'] })
      toast.success('Audit started!', {
        description: `Scanning ${data.repo_full_name}…`,
      })
      router.push(`/audit/${data.audit_id}/progress`)
    },
    onError: (error) => {
      toast.error('Failed to start audit', {
        description: error.detail ?? 'Please try again.',
      })
    },
  })
}
