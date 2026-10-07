import { useMutation, useQueryClient } from '@tanstack/react-query'
import { login as loginRequest, refresh as refreshRequest } from '@/api/auth'
import { useAuthStore } from '@/stores/authStore'

export function useLogin() {
  const setTokens = useAuthStore((s) => s.setTokens)
  const setUsuario = useAuthStore((s) => s.setUsuario)
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ email, senha }: { email: string; senha: string }) => loginRequest(email, senha),
    onSuccess: (data, variables) => {
      setTokens({ accessToken: data.access_token, refreshToken: data.refresh_token })
      setUsuario({ email: variables.email })
      queryClient.clear()
    },
  })
}

export function useLogout() {
  const logout = useAuthStore((s) => s.logout)
  const queryClient = useQueryClient()
  return () => {
    logout()
    queryClient.clear()
  }
}

/** Exportado para o interceptor de 401 do client.ts reusar a mesma chamada,
 * caso seja necessario disparar manualmente em algum fluxo de UI. */
export { refreshRequest }
