import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useComparativoMesAnterior } from '@/hooks/useDashboard'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { LoadingBlock } from '@/components/ui/Spinner'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { useChartColors, CHART_HEIGHT } from './chartTheme'
import { formatCurrency, formatCurrencyShort } from '@/lib/format'
import type { DashboardFiltros } from '@/types'

export function GraficoComparativoMes({ filtros }: { filtros: DashboardFiltros }) {
  const { data, isLoading, isError, refetch } = useComparativoMesAnterior(filtros)
  const cores = useChartColors()

  return (
    <Card>
      <CardHeader title="Comparativo com mês anterior" subtitle="Entradas, saídas e resultado" />
      <CardBody>
        {isLoading && <LoadingBlock />}
        {isError && <ErrorState onRetry={() => refetch()} />}
        {!isLoading && !isError && (!data || data.length === 0) && <EmptyState title="Sem dados para comparar" />}
        {!isLoading && !isError && data && data.length > 0 && (
          <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
            <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={cores.grid} vertical={false} />
              <XAxis dataKey="metrica" tick={{ fill: cores.axis, fontSize: 12 }} axisLine={{ stroke: cores.grid }} tickLine={false} />
              <YAxis tickFormatter={(v) => formatCurrencyShort(v)} tick={{ fill: cores.axis, fontSize: 12 }} axisLine={false} tickLine={false} width={64} />
              <Tooltip
                formatter={(value: number) => formatCurrency(value)}
                contentStyle={{ background: cores.tooltipBg, border: `1px solid ${cores.tooltipBorder}`, borderRadius: 8, color: cores.tooltipText }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="mes_anterior" name="Mês anterior" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="mes_atual" name="Mês atual" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardBody>
    </Card>
  )
}
