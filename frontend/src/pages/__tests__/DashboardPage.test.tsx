import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import DashboardPage from '@/pages/DashboardPage'
import type { DashboardResumo } from '@/types'

// `vi.mock` e hoisted para o topo do arquivo, entao qualquer valor que a
// factory feche precisa vir de `vi.hoisted` (senao da erro de "accessed
// before initialization" nas consts normais declaradas abaixo).
const { CATEGORIAS_MOCK, INSIGHTS_MOCK, RESUMO_MOCK } = vi.hoisted(() => ({
  CATEGORIAS_MOCK: [{ id: 1, nome: 'Vendas', cor: '#22c55e', icone: '💰' }],
  INSIGHTS_MOCK: [] as unknown[],
  RESUMO_MOCK: {
    saldo_atual: 12345.67,
    entradas: 5000,
    saidas: 3000,
    resultado_periodo: 2000,
    a_pagar_7d: 450,
    atrasado_valor: 0,
    atrasado_qtd: 0,
    a_receber: 800,
  } satisfies DashboardResumo,
}))

// Mocka a camada de API (nao os hooks) para manter os hooks reais do
// TanStack Query em ação, mas sem bater na rede de verdade durante o teste.
vi.mock('@/api/categorias', () => ({
  listCategorias: vi.fn().mockResolvedValue(CATEGORIAS_MOCK),
}))

vi.mock('@/api/insights', () => ({
  listInsights: vi.fn().mockResolvedValue(INSIGHTS_MOCK),
}))

vi.mock('@/api/dashboard', () => ({
  getResumo: vi.fn().mockResolvedValue(RESUMO_MOCK),
  getEntradasSaidas: vi.fn().mockResolvedValue([]),
  getFluxoCaixa: vi.fn().mockResolvedValue([]),
  getPorCategoria: vi.fn().mockResolvedValue([]),
  getEvolucaoCategoria: vi.fn().mockResolvedValue([]),
  getTopFornecedores: vi.fn().mockResolvedValue([]),
  getComparativoMesAnterior: vi.fn().mockResolvedValue([]),
}))

function renderDashboardPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <DashboardPage />
    </QueryClientProvider>,
  )
}

describe('DashboardPage', () => {
  it('renderiza com dados mockados sem quebrar e mostra o resumo carregado', async () => {
    renderDashboardPage()

    expect(screen.getByRole('heading', { name: /dashboard/i })).toBeInTheDocument()

    // Aguarda o resumo (useDashboardResumo) resolver e exibir o saldo mockado.
    expect(await screen.findByText(/R\$\s*12\.345,67/)).toBeInTheDocument()
  })
})
