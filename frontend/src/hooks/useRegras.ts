import { useQuery } from '@tanstack/react-query'
import { listRegras } from '@/api/regras'

export function useRegras() {
  return useQuery({
    queryKey: ['regras'],
    queryFn: listRegras,
  })
}
