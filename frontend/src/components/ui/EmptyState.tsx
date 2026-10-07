import type { ReactNode } from 'react'

export function EmptyState({
  title = 'Nada por aqui ainda',
  description,
  icon,
  action,
}: {
  title?: string
  description?: string
  icon?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
      <div className="text-3xl opacity-60">{icon ?? '📭'}</div>
      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{title}</p>
      {description && <p className="max-w-sm text-xs text-gray-500 dark:text-gray-400">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function ErrorState({ message = 'Nao foi possivel carregar os dados.', onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
      <div className="text-3xl">⚠️</div>
      <p className="text-sm font-medium text-red-600 dark:text-red-400">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-1 text-xs font-medium text-emerald-600 underline hover:text-emerald-700 dark:text-emerald-400">
          Tentar novamente
        </button>
      )}
    </div>
  )
}
