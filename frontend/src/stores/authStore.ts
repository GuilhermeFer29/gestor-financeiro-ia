import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { UsuarioAutenticado } from '@/types'

interface AuthState {
  accessToken: string | null
  refreshToken: string | null
  usuario: UsuarioAutenticado | null
  setTokens: (tokens: { accessToken: string; refreshToken: string }) => void
  setAccessToken: (accessToken: string) => void
  setUsuario: (usuario: UsuarioAutenticado) => void
  logout: () => void
}

/**
 * Trade-off de seguranca (ver tambem README > Seguranca):
 * - `accessToken` fica SOMENTE em memoria (estado do Zustand). O middleware
 *   `persist` abaixo NUNCA grava esse campo em localStorage (veja
 *   `partialize`) -- ele desaparece ao fechar a aba/recarregar, reduzindo a
 *   janela de exposicao em caso de XSS.
 * - `refreshToken` precisa sobreviver a um F5 para a sessao nao cair a cada
 *   reload, e como esta e uma SPA pura (sem backend proprio de sessao para
 *   setar cookies httpOnly), a unica opcao viavel e localStorage. Isso o
 *   deixa acessivel a qualquer script que rode no mesmo origin (risco de
 *   XSS). Mitigacoes recomendadas no backend: refresh token de vida curta,
 *   rotacao a cada uso, e uma CSP estrita no frontend para reduzir a
 *   superficie de ataque de XSS.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      usuario: null,
      setTokens: ({ accessToken, refreshToken }) => set({ accessToken, refreshToken }),
      setAccessToken: (accessToken) => set({ accessToken }),
      setUsuario: (usuario) => set({ usuario }),
      logout: () => set({ accessToken: null, refreshToken: null, usuario: null }),
    }),
    {
      name: 'gfi-auth',
      partialize: (state) => ({ refreshToken: state.refreshToken, usuario: state.usuario }),
    },
  ),
)
