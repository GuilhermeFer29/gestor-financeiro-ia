import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useEntradasSaidas } from '@/hooks/useDashboard'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { LoadingBlock } from '@/components/ui/Spinner'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { useChartColors, CHART_HEIGHT } from './chartTheme'
import { formatCurrency, formatCurrencyShort } from '@/lib/format'
import type { DashboardFiltros } from '@/types'

export function GraficoEntradasSaidas({ filtros }: { filtros: DashboardFiltros }) {
  const { data, isLoading, isError, refetch } = useEntradasSaidas(filtros)
  const cores = useChartColors()

  return (
    <Card>
      <CardHeader title="Entradas vs Saídas" subtitle="Comparativo por período" />
      <CardBody>
        {isLoading && <LoadingBlock />}
        {isError && <ErrorState onRetry={() => refetch()} />}
        {!isLoading && !isError && (!data || data.length === 0) && <EmptyState title="Sem dados no período selecionado" />}
        {!isLoading && !isError && data && data.length > 0 && (
          <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
            <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={cores.grid} vertical={false} />
              <XAxis dataKey="periodo" tick={{ fill: cores.axis, fontSize: 12 }} axisLine={{ stroke: cores.grid }} tickLine={false} />
              <YAxis tickFormatter={(v) => formatCurrencyShort(v)} tick={{ fill: cores.axis, fontSize: 12 }} axisLine={false} tickLine={false} width={64} />
              <Tooltip
                formatter={(value: number) => formatCurrency(value)}
                contentStyle={{ background: cores.tooltipBg, border: `1px solid ${cores.tooltipBorder}`, borderRadius: 8, color: cores.tooltipText }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="entradas" name="Entradas" fill="#22c55e" radius={[4, 4, 0, 0]} />
              <Bar dataKey="saidas" name="Saídas" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardBody>
    </Card>
  )
}
