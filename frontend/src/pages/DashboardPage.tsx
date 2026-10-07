import { useDashboardFiltersStore } from '@/stores/dashboardFiltersStore'
import { FiltrosGlobais } from '@/components/dashboard/FiltrosGlobais'
import { ResumoCards } from '@/components/dashboard/ResumoCards'
import { InsightsAccordion } from '@/components/dashboard/InsightsAccordion'
import { GraficoEntradasSaidas } from '@/components/dashboard/GraficoEntradasSaidas'
import { GraficoFluxoCaixa } from '@/components/dashboard/GraficoFluxoCaixa'
import { GraficoPorCategoria } from '@/components/dashboard/GraficoPorCategoria'
import { GraficoEvolucaoCategoria } from '@/components/dashboard/GraficoEvolucaoCategoria'
import { GraficoTopFornecedores } from '@/components/dashboard/GraficoTopFornecedores'
import { GraficoComparativoMes } from '@/components/dashboard/GraficoComparativoMes'

export default function DashboardPage() {
  const filtros = useDashboardFiltersStore((s) => s.filtros)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Dashboard</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Visão geral das suas finanças</p>
      </div>

      <FiltrosGlobais />
      <ResumoCards filtros={filtros} />
      <InsightsAccordion />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <GraficoEntradasSaidas filtros={filtros} />
        <GraficoFluxoCaixa filtros={filtros} />
        <GraficoPorCategoria filtros={filtros} />
        <GraficoEvolucaoCategoria filtros={filtros} />
        <GraficoTopFornecedores filtros={filtros} />
        <GraficoComparativoMes filtros={filtros} />
      </div>
    </div>
  )
}
