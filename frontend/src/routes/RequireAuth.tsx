import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'

/**
 * Protege rotas que exigem sessao ativa. `usuario` e persistido em
 * localStorage junto do refreshToken (ver authStore), entao sobrevive a um
 * F5 mesmo com o access_token (em memoria) zerado -- o client HTTP vai
 * renovar o access_token via /auth/refresh na primeira chamada autenticada.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const usuario = useAuthStore((s) => s.usuario)
  const refreshToken = useAuthStore((s) => s.refreshToken)
  const location = useLocation()

  if (!usuario && !refreshToken) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <>{children}</>
}
