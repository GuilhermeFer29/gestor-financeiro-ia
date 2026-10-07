import { useRegras } from '@/hooks/useRegras'
import { useCategorias } from '@/hooks/useCategorias'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { LoadingBlock } from '@/components/ui/Spinner'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import type { Categoria } from '@/types'

/** Aba somente leitura: regras de classificacao fornecedor -> categoria
 * aprendidas automaticamente pelo agente a partir de confirmacoes passadas.
 * Nao ha criar/editar/excluir aqui -- o contrato do backend so expoe GET. */
export function RegrasTab() {
  const { data: regras, isLoading, isError, refetch } = useRegras()
  const { data: categorias } = useCategorias()

  function categoriaDe(id: Categoria['id']): Categoria | undefined {
    return categorias?.find((c) => String(c.id) === String(id))
  }

  return (
    <Card>
      <CardHeader
        title="Regras de classificação"
        subtitle="Aprendidas automaticamente pelo agente a partir dos lançamentos confirmados — somente leitura"
      />
      <CardBody>
        {isLoading && <LoadingBlock label="Carregando regras..." />}
        {isError && <ErrorState onRetry={() => refetch()} message="Não foi possível carregar as regras." />}
        {!isLoading && !isError && (regras?.length ?? 0) === 0 && (
          <EmptyState
            title="Nenhuma regra aprendida ainda"
            description="À medida que você confirma a categoria de um fornecedor, o agente passa a sugerir automaticamente."
            icon="🤖"
          />
        )}
        {!isLoading && !isError && (regras?.length ?? 0) > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/50">
                <tr>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">
                    Fornecedor
                  </th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">
                    Categoria aprendida
                  </th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-gray-500 dark:text-gray-400">
                    Confirmações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {regras!.map((regra) => {
                  const categoria = categoriaDe(regra.categoria_id)
                  return (
                    <tr key={regra.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30">
                      <td className="px-3 py-2.5 font-medium text-gray-900 dark:text-gray-100">{regra.fornecedor}</td>
                      <td className="px-3 py-2.5">
                        {categoria ? (
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
                            style={{ backgroundColor: `${categoria.cor}22`, color: categoria.cor }}
                          >
                            <span>{categoria.icone}</span>
                            {categoria.nome}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">Categoria removida</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-gray-600 dark:text-gray-400">
                        {regra.vezes_confirmado}×
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardBody>
    </Card>
  )
}
