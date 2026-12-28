import type { ReactNode } from 'react'
import { useDashboardResumo } from '@/hooks/useDashboard'
import type { DashboardFiltros } from '@/types'
import { formatCurrency } from '@/lib/format'
import clsx from '@/lib/clsx'

interface CardDef {
  label: string
  valor: (r: ReturnType<typeof useDashboardResumo>['data']) => string
  icon: string
  tone?: 'default' | 'success' | 'danger' | 'warning'
  extra?: (r: ReturnType<typeof useDashboardResumo>['data']) => ReactNode
}

const TONE_CLASSES: Record<NonNullable<CardDef['tone']>, string> = {
  default: 'text-gray-900 dark:text-gray-100',
  success: 'text-emerald-600 dark:text-emerald-400',
  danger: 'text-red-600 dark:text-red-400',
  warning: 'text-amber-600 dark:text-amber-400',
}

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <div className="mb-3 h-3 w-20 rounded bg-gray-200 dark:bg-gray-800" />
      <div className="h-6 w-28 rounded bg-gray-200 dark:bg-gray-800" />
    </div>
  )
}

export function ResumoCards({ filtros }: { filtros: DashboardFiltros }) {
  const { data, isLoading, isError } = useDashboardResumo(filtros)

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-7">
        {Array.from({ length: 7 }).map((_, i) => <SkeletonCard key={i} />)}
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
        Não foi possível carregar o resumo financeiro.
      </div>
    )
  }

  const cards: { label: string; valor: string; tone: CardDef['tone']; icon: string; extra?: ReactNode }[] = [
    { label: 'Saldo atual', valor: formatCurrency(data.saldo_atual), tone: 'default', icon: '💰' },
    { label: 'Entradas', valor: formatCurrency(data.entradas), tone: 'success', icon: '↗️' },
    { label: 'Saídas', valor: formatCurrency(data.saidas), tone: 'danger', icon: '↘️' },
    {
      label: 'Resultado do período',
      valor: formatCurrency(data.resultado_periodo),
      tone: data.resultado_periodo >= 0 ? 'success' : 'danger',
      icon: data.resultado_periodo >= 0 ? '📈' : '📉',
    },
    { label: 'A pagar em 7 dias', valor: formatCurrency(data.a_pagar_7d), tone: 'warning', icon: '⏳' },
    { label: 'A receber', valor: formatCurrency(data.a_receber), tone: 'default', icon: '📥' },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-7">
      {cards.map((card) => (
        <div key={card.label} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
            <span>{card.icon}</span>
            <span className="truncate">{card.label}</span>
          </div>
          <p className={clsx('whitespace-nowrap text-lg font-semibold tabular-nums', TONE_CLASSES[card.tone ?? 'default'])}>{card.valor}</p>
        </div>
      ))}

      {/* Card de alerta "em atraso" com destaque visual proprio (vermelho/amber forte) */}
      <div
        className={clsx(
          'rounded-xl border p-4 shadow-sm',
          data.atrasado_qtd > 0
            ? 'border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-950/40'
            : 'border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900',
        )}
      >
        <div
          className={clsx(
            'mb-1 flex items-center gap-1.5 text-xs font-medium',
            data.atrasado_qtd > 0 ? 'text-red-700 dark:text-red-300' : 'text-gray-500 dark:text-gray-400',
          )}
        >
          <span>{data.atrasado_qtd > 0 ? '🚨' : '✅'}</span>
          <span className="truncate">Em atraso</span>
        </div>
        <p className={clsx('whitespace-nowrap text-lg font-semibold tabular-nums', data.atrasado_qtd > 0 ? 'text-red-700 dark:text-red-300' : 'text-gray-900 dark:text-gray-100')}>
          {formatCurrency(data.atrasado_valor)}
        </p>
        {data.atrasado_qtd > 0 && (
          <span className="mt-1 inline-block rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white">
            {data.atrasado_qtd} {data.atrasado_qtd === 1 ? 'lançamento' : 'lançamentos'}
          </span>
        )}
      </div>
    </div>
  )
}
