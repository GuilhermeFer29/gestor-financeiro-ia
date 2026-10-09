import type { StatusTransacao, TipoTransacao } from '@/types'

export const OPCOES_TIPO: { value: TipoTransacao; label: string }[] = [
  { value: 'entrada', label: 'Entrada' },
  { value: 'saida', label: 'Saida' },
]

export const OPCOES_STATUS: { value: StatusTransacao; label: string }[] = [
  { value: 'pago', label: 'Pago' },
  { value: 'pendente', label: 'Pendente' },
  { value: 'atrasado', label: 'Atrasado' },
]

export const LABEL_STATUS: Record<StatusTransacao, string> = {
  pago: 'Pago',
  pendente: 'Pendente',
  atrasado: 'Atrasado',
}

/** Usado quando a API devolve um status diferente do escolhido -- explica por que. */
export const EXPLICACAO_STATUS: Record<StatusTransacao, string> = {
  pago: 'tem data de pagamento preenchida',
  pendente: 'sem pagamento e dentro do prazo',
  atrasado: 'sem pagamento e com vencimento no passado',
}

export const OPCOES_FORMA_PAGAMENTO: { value: string; label: string }[] = [
  { value: 'Pix', label: 'Pix' },
  { value: 'Boleto', label: 'Boleto' },
  { value: 'Cartao de credito', label: 'Cartao de credito' },
  { value: 'Cartao de debito', label: 'Cartao de debito' },
  { value: 'Transferencia', label: 'Transferencia' },
  { value: 'Dinheiro', label: 'Dinheiro' },
]

export const PALETA_CORES_FALLBACK = [
  '#22c55e', '#0ea5e9', '#f97316', '#a855f7', '#ef4444',
  '#ec4899', '#eab308', '#6366f1', '#14b8a6', '#64748b',
]

export const PAGE_SIZE_PADRAO = 10
