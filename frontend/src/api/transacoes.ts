import { apiFetch, apiFetchBlob, buildQueryString, downloadBlob } from './client'
import { USE_MOCKS } from './env'
import * as mock from './mocks/mockBackend'
import type { PaginatedResponse, Transacao, TransacaoFiltros } from '@/types'

/** Campos EXATOS aceitos pelo contrato de GET /api/transacoes. `busca`,
 * `ordenar_por` e `ordem` ficam de fora de proposito -- ver comentario em
 * src/types/index.ts (TransacaoFiltros). */
const CAMPOS_CONTRATO = ['tipo', 'categoria_id', 'status', 'fornecedor', 'forma_pagamento', 'inicio', 'fim', 'page', 'page_size'] as const

function paraQueryDoContrato(filtros: TransacaoFiltros): Record<string, unknown> {
  const saida: Record<string, unknown> = {}
  CAMPOS_CONTRATO.forEach((campo) => {
    const valor = filtros[campo]
    if (valor !== undefined && valor !== null && valor !== '') saida[campo] = valor
  })
  return saida
}

export function listTransacoes(filtros: TransacaoFiltros): Promise<PaginatedResponse<Transacao>> {
  if (USE_MOCKS) return mock.listTransacoesMock(filtros)
  return apiFetch<PaginatedResponse<Transacao>>(`/api/transacoes${buildQueryString(paraQueryDoContrato(filtros))}`)
}

export function updateTransacao(id: Transacao['id'], patch: Partial<Transacao>): Promise<Transacao> {
  if (USE_MOCKS) return mock.updateTransacaoMock(id, patch)
  return apiFetch<Transacao>(`/api/transacoes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

export function deleteTransacao(id: Transacao['id']): Promise<void> {
  if (USE_MOCKS) return mock.deleteTransacaoMock(id)
  return apiFetch<void>(`/api/transacoes/${id}`, { method: 'DELETE' })
}

export async function exportTransacoesCsv(filtros: TransacaoFiltros): Promise<void> {
  const nomeArquivo = `transacoes_${new Date().toISOString().slice(0, 10)}.csv`
  const blob = USE_MOCKS
    ? await mock.exportTransacoesCsvMock(filtros)
    : await apiFetchBlob(`/api/transacoes/export.csv${buildQueryString(paraQueryDoContrato(filtros))}`)
  downloadBlob(blob, nomeArquivo)
}
