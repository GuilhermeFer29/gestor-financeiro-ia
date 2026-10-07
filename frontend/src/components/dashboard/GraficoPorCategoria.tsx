import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { usePorCategoria } from '@/hooks/useDashboard'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { LoadingBlock } from '@/components/ui/Spinner'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { useChartColors, CHART_HEIGHT } from './chartTheme'
import { formatCurrency } from '@/lib/format'
import { PALETA_CORES_FALLBACK } from '@/lib/constants'
import type { DashboardFiltros } from '@/types'

export function GraficoPorCategoria({ filtros }: { filtros: DashboardFiltros }) {
  const { data, isLoading, isError, refetch } = usePorCategoria(filtros)
  const cores = useChartColors()

  const total = data?.reduce((s, d) => s + d.total, 0) ?? 0

  return (
    <Card>
      <CardHeader title="Despesas por categoria" subtitle="Distribuição no período" />
      <CardBody>
        {isLoading && <LoadingBlock />}
        {isError && <ErrorState onRetry={() => refetch()} />}
        {!isLoading && !isError && (!data || data.length === 0) && <EmptyState title="Sem despesas no período selecionado" />}
        {!isLoading && !isError && data && data.length > 0 && (
          <div className="relative">
            <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
              <PieChart>
                <Pie data={data} dataKey="total" nameKey="categoria_nome" innerRadius="55%" outerRadius="85%" paddingAngle={2}>
                  {data.map((entry, idx) => (
                    <Cell key={entry.categoria_nome} fill={entry.cor || PALETA_CORES_FALLBACK[idx % PALETA_CORES_FALLBACK.length]} stroke="none" />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, _name, props) => [formatCurrency(value), props.payload.categoria_nome]}
                  contentStyle={{ background: cores.tooltipBg, border: `1px solid ${cores.tooltipBorder}`, borderRadius: 8, color: cores.tooltipText }}
                />
                <Legend verticalAlign="bottom" height={56} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 text-center">
              <p className="text-[11px] text-gray-500 dark:text-gray-400">Total</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{formatCurrency(total)}</p>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  )
}
