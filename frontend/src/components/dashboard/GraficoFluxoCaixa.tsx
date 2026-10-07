import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useFluxoCaixa } from '@/hooks/useDashboard'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { LoadingBlock } from '@/components/ui/Spinner'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { useChartColors, CHART_HEIGHT } from './chartTheme'
import { formatCurrency, formatCurrencyShort, formatDate } from '@/lib/format'
import type { DashboardFiltros } from '@/types'

export function GraficoFluxoCaixa({ filtros }: { filtros: DashboardFiltros }) {
  const { data, isLoading, isError, refetch } = useFluxoCaixa(filtros)
  const cores = useChartColors()

  // Recharts nao tem "duas series com split visual" nativo para uma unica
  // linha continua; entao separamos em duas chaves (realizado/projetado) com
  // um ponto de transicao duplicado para a linha nao ter um buraco visual.
  const dadosComSplit = (() => {
    if (!data || data.length === 0) return []
    const primeiroProjetadoIdx = data.findIndex((p) => p.projetado)
    return data.map((ponto, idx) => ({
      ...ponto,
      realizado: ponto.projetado ? null : ponto.acumulado,
      projecao: ponto.projetado || idx === primeiroProjetadoIdx - 1 ? ponto.acumulado : null,
    }))
  })()

  return (
    <Card>
      <CardHeader title="Fluxo de caixa acumulado" subtitle="Realizado + projeção de 30 dias (tracejado)" />
      <CardBody>
        {isLoading && <LoadingBlock />}
        {isError && <ErrorState onRetry={() => refetch()} />}
        {!isLoading && !isError && dadosComSplit.length === 0 && <EmptyState title="Sem dados no período selecionado" />}
        {!isLoading && !isError && dadosComSplit.length > 0 && (
          <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
            <LineChart data={dadosComSplit} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={cores.grid} vertical={false} />
              <XAxis dataKey="data" tickFormatter={(v) => formatDate(v)} tick={{ fill: cores.axis, fontSize: 11 }} axisLine={{ stroke: cores.grid }} tickLine={false} minTickGap={24} />
              <YAxis tickFormatter={(v) => formatCurrencyShort(v)} tick={{ fill: cores.axis, fontSize: 12 }} axisLine={false} tickLine={false} width={64} />
              <Tooltip
                labelFormatter={(v) => formatDate(v as string)}
                formatter={(value: number, name: string) => [formatCurrency(value), name === 'realizado' ? 'Realizado' : 'Projetado']}
                contentStyle={{ background: cores.tooltipBg, border: `1px solid ${cores.tooltipBorder}`, borderRadius: 8, color: cores.tooltipText }}
              />
              <Legend
                wrapperStyle={{ fontSize: 12 }}
                formatter={(value) => (value === 'realizado' ? 'Realizado' : 'Projetado (30d)')}
              />
              <Line type="monotone" dataKey="realizado" name="realizado" stroke="#0ea5e9" strokeWidth={2.5} dot={false} connectNulls={false} />
              <Line type="monotone" dataKey="projecao" name="projecao" stroke="#0ea5e9" strokeWidth={2} strokeDasharray="6 5" dot={false} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardBody>
    </Card>
  )
}
