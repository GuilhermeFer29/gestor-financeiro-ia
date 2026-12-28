import type { Categoria, Configuracoes, Insight, Recorrente, Regra, Transacao, TipoTransacao } from '@/types'

// ============================================================================
// Dataset mock determinístico (PRNG com seed fixa) usado em modo de
// desenvolvimento (VITE_USE_MOCKS=true). Simula ~5 meses de lançamentos de
// um pequeno negócio PJ, consistente com o contrato de API do backend real.
// ============================================================================

function mulberry32(seed: number) {
  let s = seed
  return function () {
    s |= 0
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(42)
function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(rand() * arr.length)]
}
function randInt(min: number, max: number): number {
  return Math.floor(rand() * (max - min + 1)) + min
}
function randFloat(min: number, max: number): number {
  return Number((rand() * (max - min) + min).toFixed(2))
}
function addDays(base: Date, dias: number): Date {
  const d = new Date(base)
  d.setDate(d.getDate() + dias)
  return d
}
function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

const HOJE = new Date()

export const CATEGORIAS: Categoria[] = [
  { id: 1, nome: 'Vendas', cor: '#22c55e', icone: '💰' },
  { id: 2, nome: 'Serviços prestados', cor: '#0ea5e9', icone: '🧾' },
  { id: 3, nome: 'Folha de pagamento', cor: '#ef4444', icone: '👥' },
  { id: 4, nome: 'Fornecedores', cor: '#f97316', icone: '📦' },
  { id: 5, nome: 'Impostos', cor: '#a855f7', icone: '🏛️' },
  { id: 6, nome: 'Marketing', cor: '#ec4899', icone: '📣' },
  { id: 7, nome: 'Infraestrutura/Software', cor: '#6366f1', icone: '💻' },
  { id: 8, nome: 'Aluguel', cor: '#eab308', icone: '🏢' },
  { id: 9, nome: 'Alimentação', cor: '#14b8a6', icone: '🍔' },
  { id: 10, nome: 'Outros', cor: '#64748b', icone: '🔖' },
]

interface PerfilCategoria {
  categoriaId: number
  tipo: TipoTransacao
  fornecedores: string[]
  formasPagamento: string[]
  valorMin: number
  valorMax: number
}

const PERFIS: PerfilCategoria[] = [
  { categoriaId: 1, tipo: 'entrada', fornecedores: ['Cliente Alpha Comércio', 'Cliente Beta Serviços', 'Loja Varejo Sul', 'Distribuidora Nordeste', 'Cliente Ômega Ltda'], formasPagamento: ['Pix', 'Boleto', 'Transferencia'], valorMin: 400, valorMax: 18000 },
  { categoriaId: 2, tipo: 'entrada', fornecedores: ['Consultoria XYZ', 'Cliente Delta Tech', 'Agência Parceira', 'Projeto Freelance'], formasPagamento: ['Pix', 'Transferencia', 'Boleto'], valorMin: 800, valorMax: 12000 },
  { categoriaId: 3, tipo: 'saida', fornecedores: ['Folha - Equipe Operacional', 'Folha - Equipe Comercial', 'Pró-labore Sócios'], formasPagamento: ['Transferencia'], valorMin: 1800, valorMax: 9500 },
  { categoriaId: 4, tipo: 'saida', fornecedores: ['Distribuidora ABC Ltda', 'Fornecedor Embalagens SA', 'Gráfica Rápida', 'Atacado Center'], formasPagamento: ['Boleto', 'Pix', 'Transferencia'], valorMin: 350, valorMax: 7200 },
  { categoriaId: 5, tipo: 'saida', fornecedores: ['Receita Federal (DAS)', 'Prefeitura Municipal (ISS)', 'INSS'], formasPagamento: ['Boleto'], valorMin: 200, valorMax: 4200 },
  { categoriaId: 6, tipo: 'saida', fornecedores: ['Agência Pixel', 'Meta Ads', 'Google Ads'], formasPagamento: ['Cartao de credito', 'Pix'], valorMin: 250, valorMax: 3200 },
  { categoriaId: 7, tipo: 'saida', fornecedores: ['AWS', 'Google Workspace', 'Notion', 'Claro Empresas'], formasPagamento: ['Cartao de credito'], valorMin: 45, valorMax: 950 },
  { categoriaId: 8, tipo: 'saida', fornecedores: ['Imobiliária Central'], formasPagamento: ['Boleto', 'Transferencia'], valorMin: 2900, valorMax: 3600 },
  { categoriaId: 9, tipo: 'saida', fornecedores: ['iFood', 'Restaurante Sabor Caseiro', 'Padaria Pão Quente'], formasPagamento: ['Pix', 'Cartao de debito'], valorMin: 18, valorMax: 320 },
  { categoriaId: 10, tipo: 'saida', fornecedores: ['Correios', 'Cartório 2º Ofício', 'Banco Itaú - Tarifas', 'Uber'], formasPagamento: ['Pix', 'Cartao de debito', 'Dinheiro'], valorMin: 25, valorMax: 650 },
]

function categoriaDe(id: number): Categoria {
  return CATEGORIAS.find((c) => c.id === id) ?? CATEGORIAS[CATEGORIAS.length - 1]
}

/** Gera um "anexo" offline e autocontido (data URI) para simular o botao
 * "ver anexo" sem depender de um servidor de arquivos real. */
function buildReceiptUrl(t: { descricao: string; valor: number; fornecedor: string; data: string }): string {
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Comprovante</title>
<style>body{font-family:ui-sans-serif,system-ui,sans-serif;background:#f8fafc;padding:32px;color:#0f172a}
.card{max-width:420px;margin:0 auto;background:#fff;border-radius:12px;padding:24px;box-shadow:0 1px 3px rgba(0,0,0,.1)}
h1{font-size:16px;color:#64748b;margin:0 0 16px}
.valor{font-size:28px;font-weight:700;margin:8px 0 20px}
.linha{display:flex;justify-content:space-between;padding:8px 0;border-top:1px solid #e2e8f0;font-size:14px}
</style></head><body><div class="card"><h1>Comprovante fictício da demonstração</h1>
<div class="valor">${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(t.valor)}</div>
<div class="linha"><span>Descrição</span><strong>${t.descricao}</strong></div>
<div class="linha"><span>Contraparte</span><strong>${t.fornecedor}</strong></div>
<div class="linha"><span>Data</span><strong>${t.data}</strong></div>
</div></body></html>`
  // Navegadores bloqueiam abrir 'data:' em outra aba; 'blob:' funciona. O jsdom dos testes nao tem blob.
  if (typeof URL.createObjectURL !== 'function') return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`
  return URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
}

function gerarTransacoes(qtd: number): Transacao[] {
  const lista: Transacao[] = []
  for (let i = 0; i < qtd; i += 1) {
    const perfil = pick(PERFIS)
    const categoria = categoriaDe(perfil.categoriaId)
    const fornecedor = pick(perfil.fornecedores)
    const formaPagamento = pick(perfil.formasPagamento)
    const dataCompetencia = addDays(HOJE, -randInt(0, 150))
    const prazoVencimento = perfil.tipo === 'entrada' ? randInt(-5, 45) : randInt(-10, 30)
    const dataVencimento = addDays(dataCompetencia, prazoVencimento)
    const venceuNoPassado = dataVencimento.getTime() < HOJE.getTime()

    let status: Transacao['status']
    const roll = rand()
    if (venceuNoPassado) {
      status = roll < 0.75 ? 'pago' : 'atrasado'
    } else {
      status = roll < 0.5 ? 'pago' : 'pendente'
    }

    let dataPagamento: string | null = null
    if (status === 'pago') {
      const limitePagamento = dataVencimento.getTime() < HOJE.getTime() ? dataVencimento : HOJE
      const inicioJanela = dataCompetencia.getTime()
      const fimJanela = Math.max(inicioJanela, limitePagamento.getTime())
      const dataPagamentoDate = new Date(inicioJanela + rand() * Math.max(fimJanela - inicioJanela, 1))
      dataPagamento = toISODate(dataPagamentoDate)
    }

    const valor = randFloat(perfil.valorMin, perfil.valorMax)
    const descricao = `${perfil.tipo === 'entrada' ? 'Recebimento' : 'Pagamento'} · ${fornecedor}`
    const temAnexo = rand() < 0.45
    const temObservacao = rand() < 0.3

    lista.push({
      id: 1000 + i,
      descricao,
      tipo: perfil.tipo,
      valor,
      categoria_id: categoria.id,
      categoria_nome: categoria.nome,
      categoria_cor: categoria.cor,
      fornecedor,
      forma_pagamento: formaPagamento,
      status,
      data_competencia: toISODate(dataCompetencia),
      data_pagamento: dataPagamento,
      vencimento: toISODate(dataVencimento),
      anexo_url: temAnexo
        ? buildReceiptUrl({ descricao, valor, fornecedor, data: toISODate(dataVencimento) })
        : null,
      observacao: temObservacao ? 'Classificado automaticamente pelo agente via WhatsApp.' : null,
      criado_em: new Date(dataCompetencia.getTime() + 1000 * 60 * randInt(1, 500)).toISOString(),
      atualizado_em: new Date(dataCompetencia.getTime() + 1000 * 60 * randInt(500, 1000)).toISOString(),
    })
  }
  return lista.sort((a, b) => b.data_competencia.localeCompare(a.data_competencia))
}

export const TRANSACOES_SEED: Transacao[] = gerarTransacoes(180)

function construirRegras(): Regra[] {
  const porFornecedor = new Map<string, { categoriaId: number; count: number }>()
  TRANSACOES_SEED.forEach((t) => {
    if (!t.categoria_id) return
    const atual = porFornecedor.get(t.fornecedor)
    if (atual) {
      atual.count += 1
    } else {
      porFornecedor.set(t.fornecedor, { categoriaId: Number(t.categoria_id), count: 1 })
    }
  })
  let id = 1
  return Array.from(porFornecedor.entries()).map(([fornecedor, { categoriaId, count }]) => ({
    id: id++,
    fornecedor,
    categoria_id: categoriaId,
    vezes_confirmado: count,
  }))
}

export const REGRAS_SEED: Regra[] = construirRegras()

export const RECORRENTES_SEED: Recorrente[] = [
  { id: 1, descricao: 'Aluguel do escritório', valor: 3200, tipo: 'saida', categoria_id: 8, dia_do_mes: 5, ativo: true },
  { id: 2, descricao: 'AWS (infraestrutura)', valor: 450, tipo: 'saida', categoria_id: 7, dia_do_mes: 10, ativo: true },
  { id: 3, descricao: 'Google Workspace', valor: 180, tipo: 'saida', categoria_id: 7, dia_do_mes: 10, ativo: true },
  { id: 4, descricao: 'Pró-labore Sócio 1', valor: 6000, tipo: 'saida', categoria_id: 3, dia_do_mes: 5, ativo: true },
  { id: 5, descricao: 'Pró-labore Sócio 2', valor: 6000, tipo: 'saida', categoria_id: 3, dia_do_mes: 5, ativo: false },
  { id: 6, descricao: 'Mensalidade contabilidade', valor: 650, tipo: 'saida', categoria_id: 10, dia_do_mes: 15, ativo: true },
  { id: 7, descricao: 'Assinatura Notion', valor: 120, tipo: 'saida', categoria_id: 7, dia_do_mes: 20, ativo: true },
]

export const CONFIGURACOES_SEED: Configuracoes = {
  whatsapp_numeros_autorizados: ['+55 11 98888-7777', '+55 11 97777-6666'],
  horario_alertas: '08:00',
  extra: { fuso_horario: 'America/Sao_Paulo' },
}

const INSIGHTS_BASE: Insight[] = [
  {
    id: 1,
    titulo: 'Gasto com Folha de pagamento ultrapassou o orçamento mensal',
    corpo: 'As despesas com folha de pagamento este mês somam 12% a mais que a média dos últimos 3 meses.',
    tipo: 'alerta',
    acao_sugerida: 'Revisar os lançamentos de Folha de pagamento do mês',
    destaque: true,
    criado_em: new Date(addDays(HOJE, 0).setHours(8, 15)).toISOString(),
  },
  {
    id: 2,
    titulo: '3 contas vencem nos próximos 3 dias',
    corpo: 'Há pagamentos previstos para os próximos 3 dias, incluindo fornecedores de Infraestrutura e Impostos.',
    tipo: 'alerta',
    acao_sugerida: 'Revisar contas a pagar',
    destaque: true,
    criado_em: new Date(addDays(HOJE, -1).setHours(8, 0)).toISOString(),
  },
  {
    id: 3,
    titulo: 'Saldo em caixa no maior nível dos últimos 3 meses',
    corpo: 'O saldo atual está 18% acima da média dos últimos 90 dias, impulsionado por recebimentos de Vendas.',
    tipo: 'positivo',
    acao_sugerida: null,
    destaque: true,
    criado_em: new Date(addDays(HOJE, -2).setHours(9, 30)).toISOString(),
  },
  {
    id: 4,
    titulo: 'Entradas 18% acima do mês anterior',
    corpo: 'As entradas do período atual superam o mês anterior, puxadas por novos contratos de Serviços prestados.',
    tipo: 'positivo',
    acao_sugerida: null,
    destaque: false,
    criado_em: new Date(addDays(HOJE, -3).setHours(7, 45)).toISOString(),
  },
  {
    id: 5,
    titulo: 'Gasto com Marketing pode ser otimizado',
    corpo: 'O investimento em anúncios cresceu sem aumento proporcional em Vendas no mesmo período.',
    tipo: 'sugestao',
    acao_sugerida: 'Revisar performance das campanhas ativas',
    destaque: false,
    criado_em: new Date(addDays(HOJE, -4).setHours(10, 0)).toISOString(),
  },
  {
    id: 6,
    titulo: 'Cliente com pagamento em atraso',
    corpo: 'Identificamos um recebimento em atraso há mais de 10 dias. Considere entrar em contato com o cliente.',
    tipo: 'alerta',
    acao_sugerida: 'Entrar em contato com o cliente',
    destaque: false,
    criado_em: new Date(addDays(HOJE, -5).setHours(8, 20)).toISOString(),
  },
  {
    id: 7,
    titulo: 'Novo fornecedor recorrente detectado',
    corpo: 'O fornecedor "Gráfica Rápida" apareceu em 4 lançamentos recentes. Considere criar uma regra de classificação.',
    tipo: 'sugestao',
    acao_sugerida: 'Revisar regras de classificação em Ajustes',
    destaque: false,
    criado_em: new Date(addDays(HOJE, -6).setHours(11, 10)).toISOString(),
  },
  {
    id: 8,
    titulo: '5 transações classificadas automaticamente esta semana',
    corpo: 'O agente classificou 5 novos lançamentos do WhatsApp sem necessidade de revisão manual.',
    tipo: 'sugestao',
    acao_sugerida: null,
    destaque: false,
    criado_em: new Date(addDays(HOJE, -7).setHours(8, 0)).toISOString(),
  },
]

export const INSIGHTS_SEED: Insight[] = [...INSIGHTS_BASE].sort((a, b) => b.criado_em.localeCompare(a.criado_em))
