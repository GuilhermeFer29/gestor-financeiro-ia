import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useThemeStore } from '@/stores/themeStore'
import { useAuthStore } from '@/stores/authStore'
import { RequireAuth } from '@/routes/RequireAuth'
import { AppLayout } from '@/components/layout/AppLayout'
import { DemoBanner } from '@/components/layout/DemoBanner'
import { USE_MOCKS } from '@/api/env'
import { ToastHost } from '@/components/ui/Toast'
import LoginPage from '@/pages/LoginPage'
import DashboardPage from '@/pages/DashboardPage'
import TransacoesPage from '@/pages/TransacoesPage'
import AjustesPage from '@/pages/AjustesPage'
import { CategoriasTab } from '@/components/ajustes/CategoriasTab'
import { RegrasTab } from '@/components/ajustes/RegrasTab'
import { RecorrentesTab } from '@/components/ajustes/RecorrentesTab'
import { ConfiguracoesTab } from '@/components/ajustes/ConfiguracoesTab'

export default function App() {
  const tema = useThemeStore((s) => s.tema)
  const usuario = useAuthStore((s) => s.usuario)

  useEffect(() => {
    const root = document.documentElement
    if (tema === 'dark') root.classList.add('dark')
    else root.classList.remove('dark')
  }, [tema])

  return (
    <BrowserRouter>
      {USE_MOCKS && <DemoBanner />}
      <ToastHost />
      <Routes>
        {/* Rota publica */}
        <Route path="/login" element={usuario ? <Navigate to="/dashboard" replace /> : <LoginPage />} />

        {/* Rotas protegidas */}
        <Route
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/transacoes" element={<TransacoesPage />} />

          <Route path="/ajustes" element={<AjustesPage />}>
            <Route index element={<Navigate to="categorias" replace />} />
            <Route path="categorias" element={<CategoriasTab />} />
            <Route path="regras" element={<RegrasTab />} />
            <Route path="recorrentes" element={<RecorrentesTab />} />
            <Route path="configuracoes" element={<ConfiguracoesTab />} />
          </Route>
        </Route>

        {/* Redirect raiz: autenticado -> dashboard, anonimo -> login */}
        <Route path="/" element={<Navigate to={usuario ? '/dashboard' : '/login'} replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
