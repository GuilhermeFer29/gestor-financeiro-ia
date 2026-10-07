import { apiFetch } from './client'
import { USE_MOCKS } from './env'
import * as mock from './mocks/mockBackend'
import type { Recorrente } from '@/types'

export function listRecorrentes(): Promise<Recorrente[]> {
  if (USE_MOCKS) return mock.listRecorrentesMock()
  return apiFetch<Recorrente[]>('/api/recorrentes')
}

export function createRecorrente(payload: Omit<Recorrente, 'id'>): Promise<Recorrente> {
  if (USE_MOCKS) return mock.createRecorrenteMock(payload)
  return apiFetch<Recorrente>('/api/recorrentes', { method: 'POST', body: JSON.stringify(payload) })
}

export function updateRecorrente(id: Recorrente['id'], patch: Partial<Recorrente>): Promise<Recorrente> {
  if (USE_MOCKS) return mock.updateRecorrenteMock(id, patch)
  return apiFetch<Recorrente>(`/api/recorrentes/${id}`, { method: 'PATCH', body: JSON.stringify(patch) })
}

export function deleteRecorrente(id: Recorrente['id']): Promise<void> {
  if (USE_MOCKS) return mock.deleteRecorrenteMock(id)
  return apiFetch<void>(`/api/recorrentes/${id}`, { method: 'DELETE' })
}
