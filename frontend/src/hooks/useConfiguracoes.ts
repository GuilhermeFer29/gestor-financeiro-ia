import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getConfiguracoes, updateConfiguracoes } from '@/api/configuracoes'
import type { Configuracoes } from '@/types'

export const configuracoesKeys = {
  all: ['configuracoes'] as const,
}

export function useConfiguracoes() {
  return useQuery({
    queryKey: configuracoesKeys.all,
    queryFn: getConfiguracoes,
  })
}

export function useUpdateConfiguracoes() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (patch: Partial<Configuracoes>) => updateConfiguracoes(patch),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: configuracoesKeys.all }),
  })
}
