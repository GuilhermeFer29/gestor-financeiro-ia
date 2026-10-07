import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createCategoria, deleteCategoria, listCategorias, updateCategoria } from '@/api/categorias'
import type { Categoria } from '@/types'

export const categoriasKeys = {
  all: ['categorias'] as const,
}

export function useCategorias() {
  return useQuery({
    queryKey: categoriasKeys.all,
    queryFn: listCategorias,
    staleTime: 5 * 60_000,
  })
}

export function useCreateCategoria() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: Omit<Categoria, 'id'>) => createCategoria(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoriasKeys.all }),
  })
}

export function useUpdateCategoria() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, patch }: { id: Categoria['id']; patch: Partial<Categoria> }) => updateCategoria(id, patch),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoriasKeys.all }),
  })
}

export function useDeleteCategoria() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: Categoria['id']) => deleteCategoria(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoriasKeys.all }),
  })
}
