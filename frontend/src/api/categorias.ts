import { apiFetch } from './client'
import { USE_MOCKS } from './env'
import * as mock from './mocks/mockBackend'
import type { Categoria } from '@/types'

export function listCategorias(): Promise<Categoria[]> {
  if (USE_MOCKS) return mock.listCategoriasMock()
  return apiFetch<Categoria[]>('/api/categorias')
}

export function createCategoria(payload: Omit<Categoria, 'id'>): Promise<Categoria> {
  if (USE_MOCKS) return mock.createCategoriaMock(payload)
  return apiFetch<Categoria>('/api/categorias', { method: 'POST', body: JSON.stringify(payload) })
}

export function updateCategoria(id: Categoria['id'], patch: Partial<Categoria>): Promise<Categoria> {
  if (USE_MOCKS) return mock.updateCategoriaMock(id, patch)
  return apiFetch<Categoria>(`/api/categorias/${id}`, { method: 'PATCH', body: JSON.stringify(patch) })
}

export function deleteCategoria(id: Categoria['id']): Promise<void> {
  if (USE_MOCKS) return mock.deleteCategoriaMock(id)
  return apiFetch<void>(`/api/categorias/${id}`, { method: 'DELETE' })
}
