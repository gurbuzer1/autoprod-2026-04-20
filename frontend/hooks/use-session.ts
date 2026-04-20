'use client'

import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import type { User } from '@/types/api'

export const SESSION_QUERY_KEY = ['session'] as const

export function useSession() {
  const { data: user, isLoading } = useQuery<User | null>({
    queryKey: SESSION_QUERY_KEY,
    queryFn: async () => {
      try {
        return await apiClient.get<User>('/auth/me')
      } catch {
        return null
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: false,
  })

  return {
    user: user ?? null,
    isLoading,
    isAuthenticated: !!user,
  }
}
