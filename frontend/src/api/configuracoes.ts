import { apiFetch } from './client'
import { USE_MOCKS } from './env'
import * as mock from './mocks/mockBackend'
import type { Configuracoes } from '@/types'

export function getConfiguracoes(): Promise<Configuracoes> {
  if (USE_MOCKS) return mock.getConfiguracoesMock()
  return apiFetch<Configuracoes>('/api/configuracoes')
}

export function updateConfiguracoes(patch: Partial<Configuracoes>): Promise<Configuracoes> {
  if (USE_MOCKS) return mock.updateConfiguracoesMock(patch)
  return apiFetch<Configuracoes>('/api/configuracoes', { method: 'PATCH', body: JSON.stringify(patch) })
}
