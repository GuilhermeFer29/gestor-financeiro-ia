import clsx from '@/lib/clsx'
import type { StatusTransacao, TipoInsight, TipoTransacao } from '@/types'

export function Badge({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium', className)}>
      {children}
    </span>
  )
}

const STATUS_CLASSES: Record<StatusTransacao, string> = {
  pago: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  pendente: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  atrasado: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
}

const STATUS_LABEL: Record<StatusTransacao, string> = {
  pago: 'Pago',
  pendente: 'Pendente',
  atrasado: 'Atrasado',
}

export function StatusBadge({ status }: { status: StatusTransacao }) {
  return <Badge className={STATUS_CLASSES[status]}>{STATUS_LABEL[status]}</Badge>
}

const TIPO_CLASSES: Record<TipoTransacao, string> = {
  entrada: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
  saida: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
}

const TIPO_LABEL: Record<TipoTransacao, string> = {
  entrada: 'Entrada',
  saida: 'Saída',
}

export function TipoBadge({ tipo }: { tipo: TipoTransacao }) {
  return <Badge className={TIPO_CLASSES[tipo]}>{TIPO_LABEL[tipo]}</Badge>
}

export const INSIGHT_CLASSES: Record<TipoInsight, { bg: string; text: string; border: string; dot: string }> = {
  alerta: {
    bg: 'bg-red-50 dark:bg-red-950/30',
    text: 'text-red-700 dark:text-red-300',
    border: 'border-red-200 dark:border-red-900',
    dot: 'bg-red-500',
  },
  positivo: {
    bg: 'bg-emerald-50 dark:bg-emerald-950/30',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-200 dark:border-emerald-900',
    dot: 'bg-emerald-500',
  },
  sugestao: {
    bg: 'bg-sky-50 dark:bg-sky-950/30',
    text: 'text-sky-700 dark:text-sky-300',
    border: 'border-sky-200 dark:border-sky-900',
    dot: 'bg-sky-500',
  },
}

export const INSIGHT_LABEL: Record<TipoInsight, string> = {
  alerta: 'Alerta',
  positivo: 'Positivo',
  sugestao: 'Sugestão',
}
