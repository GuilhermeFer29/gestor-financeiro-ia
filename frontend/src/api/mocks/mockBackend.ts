import type {
  Categoria,
  ComparativoMetrica,
  Configuracoes,
  DashboardFiltros,
  DashboardResumo,
  EntradasSaidasPonto,
  EvolucaoCategoriaPonto,
  FluxoCaixaPonto,
  Insight,
  LoginResponse,
  PaginatedResponse,
  PorCategoriaFatia,
  RefreshResponse,
  Recorrente,
  Regra,
  Transacao,
  TransacaoFiltros,
} from '@/types'
import {
  CATEGORIAS,
  CONFIGURACOES_SEED,
  INSIGHTS_SEED,
  RECORRENTES_SEED,
  REGRAS_SEED,
  TRANSACOES_SEED,
} from './fixtures'

// ============================================================================
// "Backend" mock em memoria. Simula latencia de rede e replica o
// comportamento do contrato real (filtros, paginacao, PATCH parcial, 401 em
// credenciais invalidas) para que o app funcione de ponta a ponta sem o
// FastAPI real rodando. Usado SOMENTE quando VITE_USE_MOCKS=true (dev).
// ============================================================================

const LATENCIA_MS = 280

function delay<T>(valor: T, ms = LATENCIA_MS): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(valor), ms))
}

function clone<T>(valor: T): T {
  return JSON.parse(JSON.stringify(valor)) as T
}

// Estado mutavel em memoria (reiniciado a cada reload da pagina).
let transacoesDb: Transacao[] = clone(TRANSACOES_SEED)
let categoriasDb: Categoria[] = clone(CATEGORIAS)
let recorrentesDb: Recorrente[] = clone(RECORRENTES_SEED)
let configuracoesDb: Configuracoes = clone(CONFIGURACOES_SEED)
let proximoIdCategoria = categoriasDb.length + 1
let proximoIdRecorrente = recorrentesDb.length + 1

// ----------------------------------------------------------------------------
// Auth
// ----------------------------------------------------------------------------
const CREDENCIAIS_DEMO = { email: 'demo@empresa.com', senha: 'demo123' }

export async function loginMock(email: string, senha: string): Promise<LoginResponse> {
  await delay(null, 450)
  if (email.trim().toLowerCase() !== CREDENCIAIS_DEMO.email || senha !== CREDENCIAIS_DEMO.senha) {
    const err = new Error('E-mail ou senha invalidos') as Error & { status: number }
    err.status = 401
    throw err
  }
  return {
    access_token: `mock-access-${Date.now()}`,
    refresh_token: `mock-refresh-${Date.now()}`,
  }
}

export async function refreshMock(_refreshToken: string): Promise<RefreshResponse> {
  await delay(null, 200)
  return { access_token: `mock-access-${Date.now()}` }
}

// ----------------------------------------------------------------------------
// Helpers de filtro compartilhados entre transacoes e graficos do dashboard
// ----------------------------------------------------------------------------
function dentroDoPeriodo(dataISO: string, inicio?: string, fim?: string): boolean {
  if (inicio && dataISO < inicio) return false
  if (fim && dataISO > fim) return false
  return true
}

function resolverIntervaloPeriodo(filtros: Pick<DashboardFiltros, 'periodo' | 'inicio' | 'fim'>): { inicio: string; fim: string } {
  const hoje = new Date()
  const fimPadrao = hoje.toISOString().slice(0, 10)
  const diasPorPeriodo: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90 }

  if (filtros.periodo === 'livre' && filtros.inicio && filtros.fim) {
    return { inicio: filtros.inicio, fim: filtros.fim }
  }
  if (filtros.periodo === 'mes_atual') {
    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1)
    return { inicio: inicioMes.toISOString().slice(0, 10), fim: fimPadrao }
  }
  const dias = diasPorPeriodo[filtros.periodo] ?? 30
  const inicioDate = new Date(hoje)
  inicioDate.setDate(inicioDate.getDate() - dias)
  return { inicio: inicioDate.toISOString().slice(0, 10), fim: fimPadrao }
}

function aplicarFiltrosComuns<T extends { tipo?: string; categoria_id?: unknown; status?: string; fornecedor?: string; forma_pagamento?: string }>(
  lista: T[],
  filtros: { tipo?: string; categoria_id?: unknown; status?: string; fornecedor?: string; forma_pagamento?: string },
): T[] {
  return lista.filter((item) => {
    if (filtros.tipo && item.tipo !== filtros.tipo) return false
    if (filtros.categoria_id !== undefined && filtros.categoria_id !== '' && String(item.categoria_id) !== String(filtros.categoria_id)) return false
    if (filtros.status && item.status !== filtros.status) return false
    if (filtros.fornecedor && !String((item as unknown as Transacao).fornecedor ?? '').toLowerCase().includes(filtros.fornecedor.toLowerCase())) return false
    if (filtros.forma_pagamento && (item as unknown as Transacao).forma_pagamento !== filtros.forma_pagamento) return false
    return true
  })
}

function categoriaNome(id: Categoria['id'] | null | undefined): string {
  if (id === null || id === undefined) return 'Sem categoria'
  return categoriasDb.find((c) => String(c.id) === String(id))?.nome ?? 'Sem categoria'
}

function categoriaCor(id: Categoria['id'] | null | undefined): string {
  if (id === null || id === undefined) return '#94a3b8'
  return categoriasDb.find((c) => String(c.id) === String(id))?.cor ?? '#94a3b8'
}

// ----------------------------------------------------------------------------
// Transacoes
// ----------------------------------------------------------------------------
export async function listTransacoesMock(filtros: TransacaoFiltros): Promise<PaginatedResponse<Transacao>> {
  let resultado = aplicarFiltrosComuns(transacoesDb, filtros)

  if (filtros.inicio || filtros.fim) {
    resultado = resultado.filter((t) => dentroDoPeriodo(t.data_competencia, filtros.inicio, filtros.fim))
  }

  if (filtros.busca) {
    const termo = filtros.busca.toLowerCase()
    resultado = resultado.filter(
      (t) =>
        t.descricao.toLowerCase().includes(termo) ||
        t.fornecedor.toLowerCase().includes(termo) ||
        categoriaNome(t.categoria_id).toLowerCase().includes(termo),
    )
  }

  if (filtros.ordenar_por) {
    const campo = filtros.ordenar_por
    const ordem = filtros.ordem === 'desc' ? -1 : 1
    resultado = [...resultado].sort((a, b) => {
      const va = a[campo]
      const vb = b[campo]
      if (va === undefined || va === null) return 1
      if (vb === undefined || vb === null) return -1
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * ordem
      return String(va).localeCompare(String(vb)) * ordem
    })
  }

  const page = filtros.page && filtros.page > 0 ? filtros.page : 1
  const pageSize = filtros.page_size && filtros.page_size > 0 ? filtros.page_size : 10
  const total = resultado.length
  const inicioSlice = (page - 1) * pageSize
  const items = resultado.slice(inicioSlice, inicioSlice + pageSize).map((t) => ({
    ...t,
    categoria_nome: categoriaNome(t.categoria_id),
    categoria_cor: categoriaCor(t.categoria_id),
  }))

  return delay({ items: clone(items), total, page, page_size: pageSize })
}

export async function updateTransacaoMock(id: Transacao['id'], patch: Partial<Transacao>): Promise<Transacao> {
  const idx = transacoesDb.findIndex((t) => String(t.id) === String(id))
  if (idx === -1) {
    const err = new Error('Transacao nao encontrada') as Error & { status: number }
    err.status = 404
    throw err
  }
  transacoesDb[idx] = { ...transacoesDb[idx], ...patch, atualizado_em: new Date().toISOString() }
  return delay(clone(transacoesDb[idx]), 200)
}

export async function deleteTransacaoMock(id: Transacao['id']): Promise<void> {
  transacoesDb = transacoesDb.filter((t) => String(t.id) !== String(id))
  return delay(undefined, 200)
}

export async function exportTransacoesCsvMock(filtros: TransacaoFiltros): Promise<Blob> {
  let resultado = aplicarFiltrosComuns(transacoesDb, filtros)
  if (filtros.inicio || filtros.fim) {
    resultado = resultado.filter((t) => dentroDoPeriodo(t.data_competencia, filtros.inicio, filtros.fim))
  }
  const cabecalho = ['id', 'descricao', 'tipo', 'valor', 'categoria', 'fornecedor', 'forma_pagamento', 'status', 'data_competencia', 'data_pagamento', 'vencimento']
  const linhas = resultado.map((t) =>
    [t.id, t.descricao, t.tipo, t.valor.toFixed(2), categoriaNome(t.categoria_id), t.fornecedor, t.forma_pagamento, t.status, t.data_competencia, t.data_pagamento ?? '', t.vencimento ?? '']
      .map((campo) => `"${String(campo).replace(/"/g, '""')}"`)
      .join(','),
  )
  const csv = [cabecalho.join(','), ...linhas].join('\n')
  return delay(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' }), 300)
}

// ----------------------------------------------------------------------------
// Categorias
// ----------------------------------------------------------------------------
export async function listCategoriasMock(): Promise<Categoria[]> {
  return delay(clone(categoriasDb), 150)
}

export async function createCategoriaMock(payload: Omit<Categoria, 'id'>): Promise<Categoria> {
  const nova: Categoria = { id: proximoIdCategoria++, ...payload }
  categoriasDb = [...categoriasDb, nova]
  return delay(clone(nova), 200)
}

export async function updateCategoriaMock(id: Categoria['id'], patch: Partial<Categoria>): Promise<Categoria> {
  const idx = categoriasDb.findIndex((c) => String(c.id) === String(id))
  if (idx === -1) {
    const err = new Error('Categoria nao encontrada') as Error & { status: number }
    err.status = 404
    throw err
  }
  categoriasDb[idx] = { ...categoriasDb[idx], ...patch }
  return delay(clone(categoriasDb[idx]), 200)
}

export async function deleteCategoriaMock(id: Categoria['id']): Promise<void> {
  categoriasDb = categoriasDb.filter((c) => String(c.id) !== String(id))
  return delay(undefined, 200)
}

// ----------------------------------------------------------------------------
// Regras (somente leitura)
// ----------------------------------------------------------------------------
export async function listRegrasMock(): Promise<Regra[]> {
  return delay(clone(REGRAS_SEED), 150)
}

// ----------------------------------------------------------------------------
// Recorrentes
// ----------------------------------------------------------------------------
export async function listRecorrentesMock(): Promise<Recorrente[]> {
  return delay(clone(recorrentesDb), 150)
}

export async function createRecorrenteMock(payload: Omit<Recorrente, 'id'>): Promise<Recorrente> {
  const novo: Recorrente = { id: proximoIdRecorrente++, ...payload }
  recorrentesDb = [...recorrentesDb, novo]
  return delay(clone(novo), 200)
}

export async function updateRecorrenteMock(id: Recorrente['id'], patch: Partial<Recorrente>): Promise<Recorrente> {
  const idx = recorrentesDb.findIndex((r) => String(r.id) === String(id))
  if (idx === -1) {
    const err = new Error('Recorrente nao encontrado') as Error & { status: number }
    err.status = 404
    throw err
  }
  recorrentesDb[idx] = { ...recorrentesDb[idx], ...patch }
  return delay(clone(recorrentesDb[idx]), 200)
}

export async function deleteRecorrenteMock(id: Recorrente['id']): Promise<void> {
  recorrentesDb = recorrentesDb.filter((r) => String(r.id) !== String(id))
  return delay(undefined, 200)
}

// ----------------------------------------------------------------------------
// Configuracoes
// ----------------------------------------------------------------------------
export async function getConfiguracoesMock(): Promise<Configuracoes> {
  return delay(clone(configuracoesDb), 150)
}

export async function updateConfiguracoesMock(patch: Partial<Configuracoes>): Promise<Configuracoes> {
  configuracoesDb = { ...configuracoesDb, ...patch }
  return delay(clone(configuracoesDb), 200)
}

// ----------------------------------------------------------------------------
// Insights
// ----------------------------------------------------------------------------
export async function listInsightsMock(): Promise<Insight[]> {
  return delay(clone(INSIGHTS_SEED), 200)
}

// ----------------------------------------------------------------------------
// Dashboard
// ----------------------------------------------------------------------------
function transacoesFiltradasParaDashboard(filtros: DashboardFiltros): Transacao[] {
  const { inicio, fim } = resolverIntervaloPeriodo(filtros)
  let resultado = aplicarFiltrosComuns(transacoesDb, filtros)
  resultado = resultado.filter((t) => dentroDoPeriodo(t.data_competencia, inicio, fim))
  return resultado
}

export async function getResumoMock(filtros: DashboardFiltros): Promise<DashboardResumo> {
  const periodo = transacoesFiltradasParaDashboard(filtros)
  // Mesmo criterio do backend (resumo_periodo) e do grafico: competencia no periodo, pago ou nao.
  const entradas = periodo.filter((t) => t.tipo === 'entrada').reduce((s, t) => s + t.valor, 0)
  const saidas = periodo.filter((t) => t.tipo === 'saida').reduce((s, t) => s + t.valor, 0)

  const todasPagas = transacoesDb.filter((t) => t.status === 'pago')
  const saldoAtual = todasPagas.reduce((s, t) => s + (t.tipo === 'entrada' ? t.valor : -t.valor), 0)

  const hoje = new Date().toISOString().slice(0, 10)
  const em7dias = new Date()
  em7dias.setDate(em7dias.getDate() + 7)
  const em7diasISO = em7dias.toISOString().slice(0, 10)

  const aPagar7d = transacoesDb
    .filter((t) => t.tipo === 'saida' && t.status !== 'pago' && t.vencimento && t.vencimento >= hoje && t.vencimento <= em7diasISO)
    .reduce((s, t) => s + t.valor, 0)

  const atrasados = transacoesDb.filter((t) => t.status === 'atrasado')
  const atrasadoValor = atrasados.reduce((s, t) => s + t.valor, 0)

  const aReceber = transacoesDb.filter((t) => t.tipo === 'entrada' && t.status !== 'pago').reduce((s, t) => s + t.valor, 0)

  return delay({
    saldo_atual: Number(saldoAtual.toFixed(2)),
    entradas: Number(entradas.toFixed(2)),
    saidas: Number(saidas.toFixed(2)),
    resultado_periodo: Number((entradas - saidas).toFixed(2)),
    a_pagar_7d: Number(aPagar7d.toFixed(2)),
    atrasado_valor: Number(atrasadoValor.toFixed(2)),
    atrasado_qtd: atrasados.length,
    a_receber: Number(aReceber.toFixed(2)),
  })
}

export async function getEntradasSaidasMock(filtros: DashboardFiltros): Promise<EntradasSaidasPonto[]> {
  const periodo = transacoesFiltradasParaDashboard(filtros)
  const porMes = new Map<string, { entradas: number; saidas: number }>()
  periodo.forEach((t) => {
    const chave = t.data_competencia.slice(0, 7) // yyyy-mm
    const atual = porMes.get(chave) ?? { entradas: 0, saidas: 0 }
    if (t.tipo === 'entrada') atual.entradas += t.valor
    else atual.saidas += t.valor
    porMes.set(chave, atual)
  })
  const chavesOrdenadas = Array.from(porMes.keys()).sort()
  const resultado = chavesOrdenadas.map((chave) => {
    const [ano, mes] = chave.split('-')
    const label = new Date(Number(ano), Number(mes) - 1, 1).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' })
    const valores = porMes.get(chave)!
    return { periodo: label, entradas: Number(valores.entradas.toFixed(2)), saidas: Number(valores.saidas.toFixed(2)) }
  })
  return delay(resultado)
}

export async function getFluxoCaixaMock(filtros: DashboardFiltros): Promise<FluxoCaixaPonto[]> {
  const { inicio, fim } = resolverIntervaloPeriodo(filtros)
  const periodo = aplicarFiltrosComuns(transacoesDb, filtros).filter((t) => t.status === 'pago' && dentroDoPeriodo(t.data_competencia, inicio, fim))

  const porDia = new Map<string, number>()
  periodo.forEach((t) => {
    const delta = t.tipo === 'entrada' ? t.valor : -t.valor
    porDia.set(t.data_competencia, (porDia.get(t.data_competencia) ?? 0) + delta)
  })

  const dias = Array.from(porDia.keys()).sort()
  let acumulado = 0
  const historico: FluxoCaixaPonto[] = dias.map((dia) => {
    acumulado += porDia.get(dia) ?? 0
    return { data: dia, acumulado: Number(acumulado.toFixed(2)), projetado: false }
  })

  // Projecao simples dos proximos 30 dias: media diaria do historico.
  const mediaDiaria = historico.length > 0 ? acumulado / Math.max(historico.length, 1) : 0
  const ultimoDia = historico.length > 0 ? new Date(`${dias[dias.length - 1]}T00:00:00`) : new Date()
  const projecao: FluxoCaixaPonto[] = []
  let acumuladoProjetado = acumulado
  for (let i = 1; i <= 30; i += 1) {
    const dia = new Date(ultimoDia)
    dia.setDate(dia.getDate() + i)
    acumuladoProjetado += mediaDiaria * 0.6
    projecao.push({ data: dia.toISOString().slice(0, 10), acumulado: Number(acumuladoProjetado.toFixed(2)), projetado: true })
  }

  return delay([...historico, ...projecao])
}

export async function getPorCategoriaMock(filtros: DashboardFiltros): Promise<PorCategoriaFatia[]> {
  const periodo = transacoesFiltradasParaDashboard(filtros).filter((t) => t.tipo === 'saida')
  const porCategoria = new Map<string, number>()
  periodo.forEach((t) => {
    const nome = categoriaNome(t.categoria_id)
    porCategoria.set(nome, (porCategoria.get(nome) ?? 0) + t.valor)
  })
  const resultado = Array.from(porCategoria.entries())
    .map(([categoria_nome, total]) => ({
      categoria_nome,
      total: Number(total.toFixed(2)),
      cor: categoriaCor(categoriasDb.find((c) => c.nome === categoria_nome)?.id),
    }))
    .sort((a, b) => b.total - a.total)
  return delay(resultado)
}

export async function getEvolucaoCategoriaMock(filtros: DashboardFiltros): Promise<EvolucaoCategoriaPonto[]> {
  const periodo = transacoesFiltradasParaDashboard(filtros).filter((t) => t.tipo === 'saida')
  const porMesCategoria = new Map<string, Map<string, number>>()
  periodo.forEach((t) => {
    const chaveMes = t.data_competencia.slice(0, 7)
    const nomeCategoria = categoriaNome(t.categoria_id)
    const mapaMes = porMesCategoria.get(chaveMes) ?? new Map<string, number>()
    mapaMes.set(nomeCategoria, (mapaMes.get(nomeCategoria) ?? 0) + t.valor)
    porMesCategoria.set(chaveMes, mapaMes)
  })
  const chavesOrdenadas = Array.from(porMesCategoria.keys()).sort()
  const resultado: EvolucaoCategoriaPonto[] = chavesOrdenadas.map((chave) => {
    const [ano, mes] = chave.split('-')
    const label = new Date(Number(ano), Number(mes) - 1, 1).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' })
    const linha: EvolucaoCategoriaPonto = { periodo: label }
    const mapaMes = porMesCategoria.get(chave)!
    mapaMes.forEach((total, nomeCategoria) => {
      linha[nomeCategoria] = Number(total.toFixed(2))
    })
    return linha
  })
  return delay(resultado)
}

export async function getTopFornecedoresMock(filtros: DashboardFiltros) {
  const periodo = transacoesFiltradasParaDashboard(filtros).filter((t) => t.tipo === 'saida')
  const porFornecedor = new Map<string, number>()
  periodo.forEach((t) => {
    porFornecedor.set(t.fornecedor, (porFornecedor.get(t.fornecedor) ?? 0) + t.valor)
  })
  const resultado = Array.from(porFornecedor.entries())
    .map(([fornecedor, total]) => ({ fornecedor, total: Number(total.toFixed(2)) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 8)
  return delay(resultado)
}

export async function getComparativoMesMock(filtros: DashboardFiltros): Promise<ComparativoMetrica[]> {
  const hoje = new Date()
  const inicioMesAtual = new Date(hoje.getFullYear(), hoje.getMonth(), 1).toISOString().slice(0, 10)
  const inicioMesAnterior = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1).toISOString().slice(0, 10)
  const fimMesAnterior = new Date(hoje.getFullYear(), hoje.getMonth(), 0).toISOString().slice(0, 10)

  const base = aplicarFiltrosComuns(transacoesDb, filtros).filter((t) => t.status === 'pago')
  const mesAtual = base.filter((t) => t.data_competencia >= inicioMesAtual)
  const mesAnterior = base.filter((t) => t.data_competencia >= inicioMesAnterior && t.data_competencia <= fimMesAnterior)

  const somaTipo = (lista: Transacao[], tipo: Transacao['tipo']) => lista.filter((t) => t.tipo === tipo).reduce((s, t) => s + t.valor, 0)

  const entradasAtual = somaTipo(mesAtual, 'entrada')
  const entradasAnterior = somaTipo(mesAnterior, 'entrada')
  const saidasAtual = somaTipo(mesAtual, 'saida')
  const saidasAnterior = somaTipo(mesAnterior, 'saida')

  const resultado: ComparativoMetrica[] = [
    { metrica: 'Entradas', mes_atual: Number(entradasAtual.toFixed(2)), mes_anterior: Number(entradasAnterior.toFixed(2)) },
    { metrica: 'Saídas', mes_atual: Number(saidasAtual.toFixed(2)), mes_anterior: Number(saidasAnterior.toFixed(2)) },
    { metrica: 'Resultado', mes_atual: Number((entradasAtual - saidasAtual).toFixed(2)), mes_anterior: Number((entradasAnterior - saidasAnterior).toFixed(2)) },
  ]
  return delay(resultado)
}
