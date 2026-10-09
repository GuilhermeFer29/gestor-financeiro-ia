// ============================================================================
// Tipos de dominio -- espelham EXATAMENTE o contrato de API fornecido.
// Onde o contrato nao detalhou o formato de resposta (alguns graficos do
// dashboard), assumimos um formato razoavel para Recharts e documentamos
// isso explicitamente no comentario do tipo correspondente.
// ============================================================================

// ===== Autenticacao =====
export interface LoginRequest {
  email: string
  senha: string
}

export interface LoginResponse {
  access_token: string
  refresh_token: string
}

export interface RefreshResponse {
  access_token: string
}

export interface UsuarioAutenticado {
  email: string
}

// ===== Enums / unions do dominio =====
export type TipoTransacao = 'entrada' | 'saida'
export type StatusTransacao = 'pago' | 'pendente' | 'atrasado'
export type TipoInsight = 'alerta' | 'positivo' | 'sugestao'
export type Periodo = 'mes_atual' | '7d' | '30d' | '90d' | 'livre'

// ===== Categorias =====
export interface Categoria {
  id: number | string
  nome: string
  cor: string
  icone: string
}

// ===== Transacoes =====
export interface Transacao {
  id: number | string
  descricao: string
  tipo: TipoTransacao
  valor: number
  categoria_id: Categoria['id'] | null
  /**
   * Campos de conveniencia que a listagem pode incluir via join no backend.
   * Nao fazem parte obrigatoria do contrato -- tratamos como opcionais e
   * fazemos fallback para lookup local por categoria_id quando ausentes.
   */
  categoria_nome?: string | null
  categoria_cor?: string | null
  fornecedor: string
  forma_pagamento: string
  status: StatusTransacao
  /** ISO 8601 (yyyy-mm-dd) */
  data_competencia: string
  data_pagamento?: string | null
  /**
   * ATENCAO: a chave e 'vencimento', igual ao backend (TransactionRead).
   * Ja foi 'data_vencimento' aqui e a coluna Vencimento do dashboard ficava
   * toda como '--' mesmo com lancamentos tendo vencimento no banco.
   */
  vencimento?: string | null
  anexo_url?: string | null
  observacao?: string | null
  criado_em?: string
  atualizado_em?: string
}

export interface TransacaoFiltros {
  tipo?: TipoTransacao | ''
  categoria_id?: string | number | ''
  status?: StatusTransacao | ''
  fornecedor?: string
  forma_pagamento?: string
  inicio?: string
  fim?: string
  page?: number
  page_size?: number
  /**
   * Busca livre + ordenacao: NAO fazem parte do contrato documentado para
   * GET /api/transacoes (que lista apenas tipo, categoria_id, status,
   * fornecedor, forma_pagamento, inicio, fim, page, page_size). Para nao
   * divergir do contrato contra o backend real, esses dois campos sao
   * aplicados apenas client-side (ver src/components/transacoes/TransacoesTable.tsx)
   * e NUNCA enviados na querystring real (ver src/api/transacoes.ts). No
   * backend mock (dev), sao aplicados sobre o dataset completo para dar uma
   * experiencia de desenvolvimento mais realista.
   */
  busca?: string
  ordenar_por?: keyof Transacao
  ordem?: 'asc' | 'desc'
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}

// ===== Regras de classificacao (somente leitura) =====
export interface Regra {
  id: number | string
  fornecedor: string
  categoria_id: Categoria['id']
  vezes_confirmado: number
}

// ===== Recorrentes =====
export interface Recorrente {
  id: number | string
  descricao: string
  valor: number
  tipo: TipoTransacao
  categoria_id: Categoria['id'] | null
  dia_do_mes: number
  ativo: boolean
}

// ===== Configuracoes =====
// Espelha ConfiguracoesResponse (backend/app/schemas/setting.py) EXATAMENTE:
// `whatsapp_numeros_autorizados` e `horario_alertas` sao os campos tipados
// conhecidos; `extra` agrega qualquer outra chave que a tabela settings
// tenha e que o backend nao modela explicitamente ainda.
export interface Configuracoes {
  whatsapp_numeros_autorizados: string[]
  horario_alertas: string
  extra: Record<string, unknown>
}

// ===== Insights =====
export interface Insight {
  id: number | string
  titulo: string
  corpo: string
  tipo: TipoInsight
  acao_sugerida?: string | null
  destaque: boolean
  criado_em: string
}

// ===== Dashboard: resumo =====
export interface DashboardResumo {
  saldo_atual: number
  entradas: number
  saidas: number
  resultado_periodo: number
  a_pagar_7d: number
  atrasado_valor: number
  atrasado_qtd: number
  a_receber: number
}

// ===== Dashboard: filtros globais (cards + graficos) =====
export interface DashboardFiltros {
  periodo: Periodo
  inicio?: string
  fim?: string
  tipo?: TipoTransacao | ''
  categoria_id?: string | number | ''
  status?: StatusTransacao | ''
  fornecedor?: string
  forma_pagamento?: string
}

// ===== Dashboard: graficos =====
// VERIFICADO contra o backend real (backend/app/routers/dashboard.py) e travado
// por testes de contrato em backend/tests/test_dashboard_endpoints.py.
//
// Estes tipos NAO sao suposicao: 5 dos 7 endpoints ja divergiram do que o
// frontend assumia e quebraram o dashboard em producao (o pior:
// "TypeError: t.findIndex is not a function", quando fluxo-caixa devolvia um
// objeto e o Recharts esperava lista). O typecheck nao protege aqui -- apiFetch
// faz cast sem validar o shape em runtime.
//
// Ao mudar qualquer tipo abaixo, mude o teste de contrato correspondente no
// backend na MESMA alteracao, nunca so aqui.

export interface EntradasSaidasPonto {
  periodo: string
  entradas: number
  saidas: number
}

export interface FluxoCaixaPonto {
  data: string
  acumulado: number
  projetado: boolean
}

export interface PorCategoriaFatia {
  categoria_nome: string
  total: number
  cor: string
}

/** Uma linha por periodo, com uma chave dinamica por nome de categoria -> total. */
export interface EvolucaoCategoriaPonto {
  periodo: string
  [categoriaNome: string]: number | string
}

export interface TopFornecedorItem {
  fornecedor: string
  total: number
}

export interface ComparativoMetrica {
  metrica: string
  mes_atual: number
  mes_anterior: number
}
