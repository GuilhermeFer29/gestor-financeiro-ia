import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteTransacao, exportTransacoesCsv, listTransacoes, updateTransacao } from '@/api/transacoes'
import type { Transacao, TransacaoFiltros } from '@/types'

export const transacoesKeys = {
  all: ['transacoes'] as const,
  list: (filtros: TransacaoFiltros) => [...transacoesKeys.all, 'list', filtros] as const,
}

export function useTransacoes(filtros: TransacaoFiltros) {
  return useQuery({
    queryKey: transacoesKeys.list(filtros),
    queryFn: () => listTransacoes(filtros),
    placeholderData: keepPreviousData,
  })
}

export function useUpdateTransacao() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, patch }: { id: Transacao['id']; patch: Partial<Transacao> }) => updateTransacao(id, patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transacoesKeys.all })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useDeleteTransacao() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: Transacao['id']) => deleteTransacao(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transacoesKeys.all })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useExportTransacoesCsv() {
  return useMutation({
    mutationFn: (filtros: TransacaoFiltros) => exportTransacoesCsv(filtros),
  })
}
