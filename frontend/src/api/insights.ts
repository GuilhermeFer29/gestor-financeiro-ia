import { apiFetch } from './client'
import { USE_MOCKS } from './env'
import * as mock from './mocks/mockBackend'
import type { Insight } from '@/types'

/** Mais recente primeiro -- conforme contrato. */
export function listInsights(): Promise<Insight[]> {
  if (USE_MOCKS) return mock.listInsightsMock()
  return apiFetch<Insight[]>('/api/insights')
}
