import { useState } from 'react'
import { useInsights } from '@/hooks/useInsights'
import { LoadingBlock } from '@/components/ui/Spinner'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { INSIGHT_CLASSES, INSIGHT_LABEL } from '@/components/ui/Badge'
import { formatDateTime } from '@/lib/format'
import clsx from '@/lib/clsx'

/**
 * Acordeao RECOLHIDO por padrao (useState inicial = false) com badge de
 * contagem visivel mesmo fechado, conforme requisito de UX do dashboard.
 */
export function InsightsAccordion() {
  const [aberto, setAberto] = useState(false)
  const { data, isLoading, isError, refetch } = useInsights()

  const total = data?.length ?? 0
  const destaques = data?.filter((i) => i.destaque).length ?? 0

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <button
        onClick={() => setAberto((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left sm:px-5"
        aria-expanded={aberto}
      >
        <div className="flex items-center gap-2.5">
          <span className="text-lg">💡</span>
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Insights do agente</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">Análises automáticas geradas a partir dos seus lançamentos</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isLoading && total > 0 && (
            <span
              className={clsx(
                'inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-bold text-white',
                destaques > 0 ? 'bg-red-500' : 'bg-emerald-500',
              )}
            >
              {total}
            </span>
          )}
          <span className={clsx('text-gray-400 transition-transform', aberto && 'rotate-180')}>⌄</span>
        </div>
      </button>

      {aberto && (
        <div className="border-t border-gray-100 p-4 dark:border-gray-800 sm:p-5">
          {isLoading && <LoadingBlock label="Carregando insights..." />}
          {isError && <ErrorState onRetry={() => refetch()} message="Não foi possível carregar os insights." />}
          {!isLoading && !isError && total === 0 && <EmptyState title="Nenhum insight no momento" icon="💡" />}
          {!isLoading && !isError && total > 0 && (
            <div className="space-y-3">
              {data!.map((insight) => {
                const classes = INSIGHT_CLASSES[insight.tipo]
                return (
                  <div key={insight.id} className={clsx('rounded-lg border p-3.5', classes.bg, classes.border)}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={clsx('h-1.5 w-1.5 rounded-full', classes.dot)} />
                      <span className={clsx('text-xs font-semibold uppercase tracking-wide', classes.text)}>
                        {INSIGHT_LABEL[insight.tipo]}
                      </span>
                      {insight.destaque && (
                        <span className="rounded-full bg-gray-900/10 px-1.5 py-0.5 text-[10px] font-medium text-gray-600 dark:bg-white/10 dark:text-gray-300">
                          Destaque
                        </span>
                      )}
                      <span className="ml-auto text-[11px] text-gray-500 dark:text-gray-400">{formatDateTime(insight.criado_em)}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-gray-900 dark:text-gray-100">{insight.titulo}</p>
                    <p className="mt-0.5 text-sm text-gray-600 dark:text-gray-400">{insight.corpo}</p>
                    {insight.acao_sugerida && (
                      <p className={clsx('mt-2 text-xs font-medium', classes.text)}>→ {insight.acao_sugerida}</p>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
