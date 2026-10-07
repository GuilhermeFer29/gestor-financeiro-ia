import { apiFetch, buildQueryString } from './client'
import { USE_MOCKS } from './env'
import * as mock from './mocks/mockBackend'
import type {
  ComparativoMetrica,
  DashboardFiltros,
  DashboardResumo,
  EntradasSaidasPonto,
  EvolucaoCategoriaPonto,
  FluxoCaixaPonto,
  PorCategoriaFatia,
  TopFornecedorItem,
} from '@/types'

export function getResumo(filtros: DashboardFiltros): Promise<DashboardResumo> {
  if (USE_MOCKS) return mock.getResumoMock(filtros)
  return apiFetch<DashboardResumo>(`/api/dashboard/resumo${buildQueryString(filtros)}`)
}

export function getEntradasSaidas(filtros: DashboardFiltros): Promise<EntradasSaidasPonto[]> {
  if (USE_MOCKS) return mock.getEntradasSaidasMock(filtros)
  return apiFetch(`/api/dashboard/graficos/entradas-saidas${buildQueryString(filtros)}`)
}

export function getFluxoCaixa(filtros: DashboardFiltros): Promise<FluxoCaixaPonto[]> {
  if (USE_MOCKS) return mock.getFluxoCaixaMock(filtros)
  return apiFetch(`/api/dashboard/graficos/fluxo-caixa${buildQueryString(filtros)}`)
}

export function getPorCategoria(filtros: DashboardFiltros): Promise<PorCategoriaFatia[]> {
  if (USE_MOCKS) return mock.getPorCategoriaMock(filtros)
  return apiFetch(`/api/dashboard/graficos/por-categoria${buildQueryString(filtros)}`)
}

export function getEvolucaoCategoria(filtros: DashboardFiltros): Promise<EvolucaoCategoriaPonto[]> {
  if (USE_MOCKS) return mock.getEvolucaoCategoriaMock(filtros)
  return apiFetch(`/api/dashboard/graficos/evolucao-categoria${buildQueryString(filtros)}`)
}

export function getTopFornecedores(filtros: DashboardFiltros): Promise<TopFornecedorItem[]> {
  if (USE_MOCKS) return mock.getTopFornecedoresMock(filtros)
  return apiFetch(`/api/dashboard/graficos/top-fornecedores${buildQueryString(filtros)}`)
}

export function getComparativoMesAnterior(filtros: DashboardFiltros): Promise<ComparativoMetrica[]> {
  if (USE_MOCKS) return mock.getComparativoMesMock(filtros)
  return apiFetch(`/api/dashboard/graficos/comparativo-mes-anterior${buildQueryString(filtros)}`)
}
