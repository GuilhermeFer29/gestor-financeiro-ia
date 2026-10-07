import { create } from 'zustand'
import type { TransacaoFiltros } from '@/types'

const FILTROS_PADRAO: TransacaoFiltros = {
  tipo: '',
  categoria_id: '',
  status: '',
  fornecedor: '',
  forma_pagamento: '',
  inicio: '',
  fim: '',
  busca: '',
  page: 1,
  page_size: 10,
  ordenar_por: undefined,
  ordem: undefined,
}

interface TransacoesFiltersState {
  filtros: TransacaoFiltros
  setFiltro: <K extends keyof TransacaoFiltros>(chave: K, valor: TransacaoFiltros[K]) => void
  setPage: (page: number) => void
  setPageSize: (pageSize: number) => void
  setOrdenacao: (campo: keyof import('@/types').Transacao) => void
  resetFiltros: () => void
}

/** Estado de UI local (Zustand) para a pagina de Lancamentos: filtros,
 * paginacao, busca e ordenacao da tabela. Mudar qualquer filtro ou campo de
 * busca/ordenacao reseta a pagina para 1. */
export const useTransacoesFiltersStore = create<TransacoesFiltersState>((set) => ({
  filtros: FILTROS_PADRAO,
  setFiltro: (chave, valor) => set((state) => ({ filtros: { ...state.filtros, [chave]: valor, page: 1 } })),
  setPage: (page) => set((state) => ({ filtros: { ...state.filtros, page } })),
  setPageSize: (pageSize) => set((state) => ({ filtros: { ...state.filtros, page_size: pageSize, page: 1 } })),
  setOrdenacao: (campo) =>
    set((state) => {
      const mesmaColuna = state.filtros.ordenar_por === campo
      const novaOrdem = mesmaColuna && state.filtros.ordem === 'asc' ? 'desc' : 'asc'
      return { filtros: { ...state.filtros, ordenar_por: campo, ordem: novaOrdem } }
    }),
  resetFiltros: () => set({ filtros: FILTROS_PADRAO }),
}))
