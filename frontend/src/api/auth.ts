import { ApiError, apiFetch } from './client'
import { USE_MOCKS } from './env'
import { loginMock, refreshMock } from './mocks/mockBackend'
import type { LoginResponse, RefreshResponse } from '@/types'

export function login(email: string, senha: string): Promise<LoginResponse> {
  if (USE_MOCKS) return loginMock(email, senha)
  return apiFetch<LoginResponse>('/auth/login', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({ email, senha }),
  })
}

export function refresh(refreshToken: string): Promise<RefreshResponse> {
  if (USE_MOCKS) return refreshMock(refreshToken)
  return apiFetch<RefreshResponse>('/auth/refresh', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({ refresh_token: refreshToken }),
  })
}

export { ApiError }
