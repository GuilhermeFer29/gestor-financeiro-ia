import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createRecorrente, deleteRecorrente, listRecorrentes, updateRecorrente } from '@/api/recorrentes'
import type { Recorrente } from '@/types'

export const recorrentesKeys = {
  all: ['recorrentes'] as const,
}

export function useRecorrentes() {
  return useQuery({
    queryKey: recorrentesKeys.all,
    queryFn: listRecorrentes,
  })
}

export function useCreateRecorrente() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: Omit<Recorrente, 'id'>) => createRecorrente(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recorrentesKeys.all }),
  })
}

export function useUpdateRecorrente() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, patch }: { id: Recorrente['id']; patch: Partial<Recorrente> }) => updateRecorrente(id, patch),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recorrentesKeys.all }),
  })
}

export function useDeleteRecorrente() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: Recorrente['id']) => deleteRecorrente(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recorrentesKeys.all }),
  })
}
