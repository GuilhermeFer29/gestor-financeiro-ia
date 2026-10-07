import type { ReactNode } from 'react'
import clsx from '@/lib/clsx'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={clsx('rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900', className)}>
      {children}
    </div>
  )
}

export function CardHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-gray-800 sm:px-5">
      <div>
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function CardBody({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={clsx('p-4 sm:p-5', className)}>{children}</div>
}
