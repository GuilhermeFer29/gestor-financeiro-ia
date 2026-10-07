import clsx from '@/lib/clsx'

export function SortableHeader({
  label,
  campo,
  ordenarPor,
  ordem,
  onSort,
  className,
}: {
  label: string
  campo: string
  ordenarPor?: string
  ordem?: 'asc' | 'desc'
  onSort: (campo: string) => void
  className?: string
}) {
  const ativo = ordenarPor === campo
  return (
    <th className={clsx('px-3 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-400', className)}>
      <button onClick={() => onSort(campo)} className="inline-flex items-center gap-1 hover:text-gray-800 dark:hover:text-gray-200">
        {label}
        <span className={clsx('text-[10px]', !ativo && 'opacity-30')}>{ativo && ordem === 'desc' ? '▼' : '▲'}</span>
      </button>
    </th>
  )
}
