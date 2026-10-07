import { useQuery } from '@tanstack/react-query'
import {
  getComparativoMesAnterior,
  getEntradasSaidas,
  getEvolucaoCategoria,
  getFluxoCaixa,
  getPorCategoria,
  getResumo,
  getTopFornecedores,
} from '@/api/dashboard'
import type { DashboardFiltros } from '@/types'

const BASE_KEY = 'dashboard'

export function useDashboardResumo(filtros: DashboardFiltros) {
  return useQuery({
    queryKey: [BASE_KEY, 'resumo', filtros],
    queryFn: () => getResumo(filtros),
  })
}

export function useEntradasSaidas(filtros: DashboardFiltros) {
  return useQuery({
    queryKey: [BASE_KEY, 'entradas-saidas', filtros],
    queryFn: () => getEntradasSaidas(filtros),
  })
}

export function useFluxoCaixa(filtros: DashboardFiltros) {
  return useQuery({
    queryKey: [BASE_KEY, 'fluxo-caixa', filtros],
    queryFn: () => getFluxoCaixa(filtros),
  })
}

export function usePorCategoria(filtros: DashboardFiltros) {
  return useQuery({
    queryKey: [BASE_KEY, 'por-categoria', filtros],
    queryFn: () => getPorCategoria(filtros),
  })
}

export function useEvolucaoCategoria(filtros: DashboardFiltros) {
  return useQuery({
    queryKey: [BASE_KEY, 'evolucao-categoria', filtros],
    queryFn: () => getEvolucaoCategoria(filtros),
  })
}

export function useTopFornecedores(filtros: DashboardFiltros) {
  return useQuery({
    queryKey: [BASE_KEY, 'top-fornecedores', filtros],
    queryFn: () => getTopFornecedores(filtros),
  })
}

export function useComparativoMesAnterior(filtros: DashboardFiltros) {
  return useQuery({
    queryKey: [BASE_KEY, 'comparativo-mes-anterior', filtros],
    queryFn: () => getComparativoMesAnterior(filtros),
  })
}
