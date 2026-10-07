import { create } from 'zustand'
import type { DashboardFiltros, Periodo } from '@/types'

const FILTROS_PADRAO: DashboardFiltros = {
  periodo: 'mes_atual',
  tipo: '',
  categoria_id: '',
  status: '',
  fornecedor: '',
  forma_pagamento: '',
}

interface DashboardFiltrosState {
  filtros: DashboardFiltros
  setFiltro: <K extends keyof DashboardFiltros>(chave: K, valor: DashboardFiltros[K]) => void
  setPeriodo: (periodo: Periodo) => void
  setPeriodoLivre: (inicio: string, fim: string) => void
  resetFiltros: () => void
}

/** Estado de UI local (Zustand, nao persistido): filtros globais do
 * dashboard que afetam simultaneamente os cards de resumo e todos os
 * graficos. Vive em um store para evitar prop-drilling entre os varios
 * componentes irmaos que dependem dele. */
export const useDashboardFiltersStore = create<DashboardFiltrosState>((set) => ({
  filtros: FILTROS_PADRAO,
  setFiltro: (chave, valor) => set((state) => ({ filtros: { ...state.filtros, [chave]: valor } })),
  setPeriodo: (periodo) => set((state) => ({ filtros: { ...state.filtros, periodo } })),
  setPeriodoLivre: (inicio, fim) => set((state) => ({ filtros: { ...state.filtros, periodo: 'livre', inicio, fim } })),
  resetFiltros: () => set({ filtros: FILTROS_PADRAO }),
}))
