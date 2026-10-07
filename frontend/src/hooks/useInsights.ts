import { useQuery } from '@tanstack/react-query'
import { listInsights } from '@/api/insights'

export function useInsights() {
  return useQuery({
    queryKey: ['insights'],
    queryFn: listInsights,
    staleTime: 60_000,
  })
}
