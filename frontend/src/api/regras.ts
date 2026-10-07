import { apiFetch } from './client'
import { USE_MOCKS } from './env'
import * as mock from './mocks/mockBackend'
import type { Regra } from '@/types'

/** Somente leitura: regras sao geradas automaticamente pelo agente. */
export function listRegras(): Promise<Regra[]> {
  if (USE_MOCKS) return mock.listRegrasMock()
  return apiFetch<Regra[]>('/api/regras')
}
