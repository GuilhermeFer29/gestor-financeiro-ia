import { useState } from 'react'
import {
  useCreateRecorrente,
  useDeleteRecorrente,
  useRecorrentes,
  useUpdateRecorrente,
} from '@/hooks/useRecorrentes'
import { useCategorias } from '@/hooks/useCategorias'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { LoadingBlock } from '@/components/ui/Spinner'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { TipoBadge } from '@/components/ui/Badge'
import { pushToast } from '@/components/ui/Toast'
import { RecorrenteFormModal, type RecorrenteFormValues } from './RecorrenteFormModal'
import { formatCurrency } from '@/lib/format'
import clsx from '@/lib/clsx'
import type { Categoria, Recorrente } from '@/types'

export function RecorrentesTab() {
  const { data: recorrentes, isLoading, isError, refetch } = useRecorrentes()
  const { data: categorias } = useCategorias()
  const createMutation = useCreateRecorrente()
  const updateMutation = useUpdateRecorrente()
  const deleteMutation = useDeleteRecorrente()

  const [modalAberto, setModalAberto] = useState(false)
  const [recorrenteEditando, setRecorrenteEditando] = useState<Recorrente | null>(null)
  const [recorrenteExcluindo, setRecorrenteExcluindo] = useState<Recorrente | null>(null)
  const [idAlternando, setIdAlternando] = useState<Recorrente['id'] | null>(null)

  function categoriaDe(id: Recorrente['categoria_id']): Categoria | undefined {
    if (id === null) return undefined
    return categorias?.find((c) => String(c.id) === String(id))
  }

  function abrirCriacao() {
    setRecorrenteEditando(null)
    setModalAberto(true)
  }

  function abrirEdicao(recorrente: Recorrente) {
    setRecorrenteEditando(recorrente)
    setModalAberto(true)
  }

  function handleSubmit(valores: RecorrenteFormValues) {
    if (recorrenteEditando) {
      updateMutation.mutate(
        { id: recorrenteEditando.id, patch: valores },
        {
          onSuccess: () => {
            pushToast('Recorrente atualizado', 'success')
            setModalAberto(false)
          },
          onError: () => pushToast('Erro ao atualizar recorrente', 'error'),
        },
      )
    } else {
      createMutation.mutate(valores, {
        onSuccess: () => {
          pushToast('Recorrente criado', 'success')
          setModalAberto(false)
        },
        onError: () => pushToast('Erro ao criar recorrente', 'error'),
      })
    }
  }

  function alternarAtivo(recorrente: Recorrente) {
    setIdAlternando(recorrente.id)
    updateMutation.mutate(
      { id: recorrente.id, patch: { ativo: !recorrente.ativo } },
      {
        onSuccess: () => pushToast(recorrente.ativo ? 'Recorrente pausado' : 'Recorrente reativado', 'success'),
        onError: () => pushToast('Erro ao atualizar recorrente', 'error'),
        onSettled: () => setIdAlternando(null),
      },
    )
  }

  function confirmarExclusao() {
    if (!recorrenteExcluindo) return
    deleteMutation.mutate(recorrenteExcluindo.id, {
      onSuccess: () => {
        pushToast('Recorrente excluído', 'success')
        setRecorrenteExcluindo(null)
      },
      onError: () => pushToast('Erro ao excluir recorrente', 'error'),
    })
  }

  return (
    <Card>
      <CardHeader
        title="Lançamentos recorrentes"
        subtitle="Contas e receitas que se repetem mensalmente em um dia fixo"
        action={
          <Button size="sm" onClick={abrirCriacao}>
            + Novo recorrente
          </Button>
        }
      />
      <CardBody>
        {isLoading && <LoadingBlock label="Carregando recorrentes..." />}
        {isError && <ErrorState onRetry={() => refetch()} message="Não foi possível carregar os recorrentes." />}
        {!isLoading && !isError && (recorrentes?.length ?? 0) === 0 && (
          <EmptyState
            title="Nenhum lançamento recorrente"
            description="Cadastre contas fixas como aluguel, assinaturas ou pró-labore."
            icon="🔁"
            action={
              <Button size="sm" onClick={abrirCriacao}>
                + Novo recorrente
              </Button>
            }
          />
        )}
        {!isLoading && !isError && (recorrentes?.length ?? 0) > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/50">
                <tr>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">Descrição</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">Tipo</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-gray-500 dark:text-gray-400">Valor</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">Categoria</th>
                  <th className="px-3 py-2.5 text-center text-xs font-semibold text-gray-500 dark:text-gray-400">Dia</th>
                  <th className="px-3 py-2.5 text-center text-xs font-semibold text-gray-500 dark:text-gray-400">Status</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-gray-500 dark:text-gray-400">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {recorrentes!.map((recorrente) => {
                  const categoria = categoriaDe(recorrente.categoria_id)
                  return (
                    <tr key={recorrente.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30">
                      <td className="px-3 py-2.5 font-medium text-gray-900 dark:text-gray-100">{recorrente.descricao}</td>
                      <td className="px-3 py-2.5">
                        <TipoBadge tipo={recorrente.tipo} />
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{formatCurrency(recorrente.valor)}</td>
                      <td className="px-3 py-2.5">
                        {categoria ? (
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium"
                            style={{ backgroundColor: `${categoria.cor}22`, color: categoria.cor }}
                          >
                            <span>{categoria.icone}</span>
                            {categoria.nome}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">Sem categoria</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-center tabular-nums text-gray-600 dark:text-gray-400">
                        Dia {recorrente.dia_do_mes}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <button
                          onClick={() => alternarAtivo(recorrente)}
                          disabled={idAlternando === recorrente.id}
                          className={clsx(
                            'rounded-full px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50',
                            recorrente.ativo
                              ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300'
                              : 'bg-gray-100 text-gray-500 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400',
                          )}
                          title={recorrente.ativo ? 'Clique para pausar' : 'Clique para reativar'}
                        >
                          {recorrente.ativo ? '● Ativo' : '⏸ Pausado'}
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right">
                        <button
                          onClick={() => abrirEdicao(recorrente)}
                          className="rounded-md px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => setRecorrenteExcluindo(recorrente)}
                          className="rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          Excluir
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardBody>

      <RecorrenteFormModal
        open={modalAberto}
        recorrente={recorrenteEditando}
        onClose={() => setModalAberto(false)}
        onSubmit={handleSubmit}
        loading={createMutation.isPending || updateMutation.isPending}
      />

      <ConfirmDialog
        open={!!recorrenteExcluindo}
        title="Excluir lançamento recorrente?"
        description={
          recorrenteExcluindo && (
            <>
              Tem certeza que deseja excluir <strong>"{recorrenteExcluindo.descricao}"</strong>? Essa ação não pode
              ser desfeita.
            </>
          )
        }
        confirmLabel="Excluir"
        loading={deleteMutation.isPending}
        onConfirm={confirmarExclusao}
        onCancel={() => setRecorrenteExcluindo(null)}
      />
    </Card>
  )
}
