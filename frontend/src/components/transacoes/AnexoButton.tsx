export function AnexoButton({ url }: { url: string | null | undefined }) {
  if (!url) {
    return <span className="text-xs text-gray-400">Sem anexo</span>
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
    >
      📎 Ver anexo
    </a>
  )
}
