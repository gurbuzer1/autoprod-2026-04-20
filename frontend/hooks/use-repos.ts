'use client'

import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import type { Repo } from '@/types/api'

type ReposResponse = {
  repos: Repo[]
  total: number
  page: number
  per_page: number
  has_next: boolean
}

export function useRepos(page: number = 1) {
  const { data, isLoading, isFetching, error } = useQuery<ReposResponse>({
    queryKey: ['repos', page],
    queryFn: () => apiClient.get<ReposResponse>(`/repos?page=${page}&per_page=30`),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  })

  return {
    repos: data?.repos ?? [],
    total: data?.total ?? 0,
    hasNext: data?.has_next ?? false,
    currentPage: data?.page ?? page,
    isLoading,
    isFetching,
    error,
  }
}
