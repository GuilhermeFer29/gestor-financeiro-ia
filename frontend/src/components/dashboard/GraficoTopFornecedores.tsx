import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useTopFornecedores } from '@/hooks/useDashboard'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { LoadingBlock } from '@/components/ui/Spinner'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { useChartColors } from './chartTheme'
import { formatCurrency, formatCurrencyShort } from '@/lib/format'
import { PALETA_CORES_FALLBACK } from '@/lib/constants'
import type { DashboardFiltros } from '@/types'

export function GraficoTopFornecedores({ filtros }: { filtros: DashboardFiltros }) {
  const { data, isLoading, isError, refetch } = useTopFornecedores(filtros)
  const cores = useChartColors()

  const altura = Math.max(240, (data?.length ?? 0) * 40 + 20)

  return (
    <Card>
      <CardHeader title="Top fornecedores" subtitle="Maiores gastos por fornecedor no período" />
      <CardBody>
        {isLoading && <LoadingBlock />}
        {isError && <ErrorState onRetry={() => refetch()} />}
        {!isLoading && !isError && (!data || data.length === 0) && <EmptyState title="Sem dados no período selecionado" />}
        {!isLoading && !isError && data && data.length > 0 && (
          <ResponsiveContainer width="100%" height={altura}>
            <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={cores.grid} horizontal={false} />
              <XAxis type="number" tickFormatter={(v) => formatCurrencyShort(v)} tick={{ fill: cores.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="fornecedor" width={140} tick={{ fill: cores.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(value: number) => formatCurrency(value)}
                contentStyle={{ background: cores.tooltipBg, border: `1px solid ${cores.tooltipBorder}`, borderRadius: 8, color: cores.tooltipText }}
              />
              <Bar dataKey="total" name="Total" radius={[0, 4, 4, 0]}>
                {data.map((entry, idx) => (
                  <Cell key={entry.fornecedor} fill={PALETA_CORES_FALLBACK[idx % PALETA_CORES_FALLBACK.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardBody>
    </Card>
  )
}
