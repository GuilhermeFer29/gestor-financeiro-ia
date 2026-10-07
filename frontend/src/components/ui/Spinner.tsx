import clsx from '@/lib/clsx'

export function Spinner({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg className={clsx('animate-spin text-emerald-600', className)} viewBox="0 0 24 24" fill="none" role="status" aria-label="Carregando">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  )
}

export function LoadingBlock({ label = 'Carregando...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-sm text-gray-500 dark:text-gray-400">
      <Spinner />
      <span>{label}</span>
    </div>
  )
}
