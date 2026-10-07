const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return currencyFormatter.format(value)
}

/** Versao compacta para eixos de grafico, ex: "R$ 1,2mil", "R$ 3,4mi". */
export function formatCurrencyShort(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  const sinal = value < 0 ? '-' : ''
  const abs = Math.abs(value)
  if (abs >= 1_000_000) return `${sinal}R$ ${(abs / 1_000_000).toFixed(1).replace('.', ',')}mi`
  if (abs >= 1_000) return `${sinal}R$ ${(abs / 1_000).toFixed(1).replace('.', ',')}mil`
  return `${sinal}R$ ${abs.toFixed(0)}`
}

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value)
  if (Number.isNaN(date.getTime())) return '—'
  return dateFormatter.format(date)
}

const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return dateTimeFormatter.format(date)
}

/** Normaliza qualquer string de data (ISO completo ou yyyy-mm-dd) para o
 * formato esperado por <input type="date"> (yyyy-mm-dd). */
export function formatDateInput(value: string | null | undefined): string {
  if (!value) return ''
  return value.slice(0, 10)
}
