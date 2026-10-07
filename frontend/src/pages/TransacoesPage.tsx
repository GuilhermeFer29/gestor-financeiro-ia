import { TransacoesTable } from '@/components/transacoes/TransacoesTable'

export default function TransacoesPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Lançamentos</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Edite qualquer campo diretamente na tabela — as alterações são salvas automaticamente.
        </p>
      </div>
      <TransacoesTable />
    </div>
  )
}
