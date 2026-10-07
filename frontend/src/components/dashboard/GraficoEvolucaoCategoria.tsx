import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useEvolucaoCategoria } from '@/hooks/useDashboard'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { LoadingBlock } from '@/components/ui/Spinner'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { useChartColors, CHART_HEIGHT } from './chartTheme'
import { formatCurrency, formatCurrencyShort } from '@/lib/format'
import { PALETA_CORES_FALLBACK } from '@/lib/constants'
import type { DashboardFiltros } from '@/types'

export function GraficoEvolucaoCategoria({ filtros }: { filtros: DashboardFiltros }) {
  const { data, isLoading, isError, refetch } = useEvolucaoCategoria(filtros)
  const cores = useChartColors()

  const categorias = useMemo(() => {
    if (!data) return []
    const nomes = new Set<string>()
    data.forEach((linha) => Object.keys(linha).forEach((k) => k !== 'periodo' && nomes.add(k)))
    return Array.from(nomes)
  }, [data])

  return (
    <Card>
      <CardHeader title="Evolução por categoria" subtitle="Saídas empilhadas por período" />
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
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {categorias.map((nome, idx) => (
                <Bar key={nome} dataKey={nome} name={nome} stackId="categorias" fill={PALETA_CORES_FALLBACK[idx % PALETA_CORES_FALLBACK.length]} radius={idx === categorias.length - 1 ? [4, 4, 0, 0] : undefined} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardBody>
    </Card>
  )
}
