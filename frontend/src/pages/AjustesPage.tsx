import { NavLink, Outlet } from 'react-router-dom'
import clsx from '@/lib/clsx'

const TABS = [
  { to: '/ajustes/categorias', label: 'Categorias', icon: '🏷️' },
  { to: '/ajustes/regras', label: 'Regras de classificação', icon: '🤖' },
  { to: '/ajustes/recorrentes', label: 'Recorrentes', icon: '🔁' },
  { to: '/ajustes/configuracoes', label: 'Configurações gerais', icon: '⚙️' },
]

export default function AjustesPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Ajustes</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Gerencie categorias, regras de classificação, lançamentos recorrentes e configurações gerais.
        </p>
      </div>

      <div className="scrollbar-thin overflow-x-auto border-b border-gray-200 dark:border-gray-800">
        <nav className="flex min-w-max gap-1">
          {TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'border-emerald-600 text-emerald-700 dark:border-emerald-400 dark:text-emerald-300'
                    : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:border-gray-700 dark:hover:text-gray-200',
                )
              }
            >
              <span>{tab.icon}</span>
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <Outlet />
    </div>
  )
}
