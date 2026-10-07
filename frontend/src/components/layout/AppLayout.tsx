import { NavLink, Outlet } from 'react-router-dom'
import { useState } from 'react'
import clsx from '@/lib/clsx'
import { useAuthStore } from '@/stores/authStore'
import { useThemeStore } from '@/stores/themeStore'
import { useLogout } from '@/hooks/useAuth'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: '📊', end: true },
  { to: '/transacoes', label: 'Lançamentos', icon: '🧾', end: false },
  { to: '/ajustes', label: 'Ajustes', icon: '⚙️', end: false },
]

export function AppLayout() {
  const usuario = useAuthStore((s) => s.usuario)
  const tema = useThemeStore((s) => s.tema)
  const toggleTema = useThemeStore((s) => s.toggleTema)
  const logout = useLogout()
  const [sidebarAberta, setSidebarAberta] = useState(false)

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Topbar mobile */}
      <header className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900 lg:hidden">
        <button
          onClick={() => setSidebarAberta(true)}
          className="rounded-md p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
          aria-label="Abrir menu"
        >
          ☰
        </button>
        <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">Gestor Financeiro IA</span>
        <button
          onClick={toggleTema}
          className="rounded-md p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
          aria-label="Alternar tema"
        >
          {tema === 'dark' ? '☀️' : '🌙'}
        </button>
      </header>

      <div className="flex">
        {/* Overlay mobile */}
        {sidebarAberta && (
          <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setSidebarAberta(false)} />
        )}

        {/* Sidebar */}
        <aside
          className={clsx(
            'fixed inset-y-0 left-0 z-40 w-64 transform border-r border-gray-200 bg-white transition-transform dark:border-gray-800 dark:bg-gray-900 lg:static lg:z-auto lg:translate-x-0',
            sidebarAberta ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <div className="flex h-full flex-col">
            <div className="hidden items-center gap-2 border-b border-gray-100 px-5 py-4 dark:border-gray-800 lg:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">💼</div>
              <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">Gestor Financeiro IA</span>
            </div>

            <nav className="flex-1 space-y-1 px-3 py-4">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarAberta(false)}
                  className={({ isActive }) =>
                    clsx(
                      'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                        : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800',
                    )
                  }
                >
                  <span className="text-base">{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="border-t border-gray-100 p-3 dark:border-gray-800">
              <div className="mb-2 hidden items-center justify-between px-2 lg:flex">
                <span className="text-xs text-gray-500 dark:text-gray-400">Tema</span>
                <button
                  onClick={toggleTema}
                  className="rounded-md p-1.5 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                  aria-label="Alternar tema"
                >
                  {tema === 'dark' ? '☀️ Claro' : '🌙 Escuro'}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg px-2 py-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-gray-700 dark:text-gray-300">{usuario?.email}</p>
                </div>
                <button
                  onClick={logout}
                  className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  Sair
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Conteudo */}
        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
