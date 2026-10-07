import { useState } from 'react'
import { useCategorias, useCreateCategoria, useDeleteCategoria, useUpdateCategoria } from '@/hooks/useCategorias'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { LoadingBlock } from '@/components/ui/Spinner'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { pushToast } from '@/components/ui/Toast'
import { CategoriaFormModal, type CategoriaFormValues } from './CategoriaFormModal'
import type { Categoria } from '@/types'

export function CategoriasTab() {
  const { data: categorias, isLoading, isError, refetch } = useCategorias()
  const createMutation = useCreateCategoria()
  const updateMutation = useUpdateCategoria()
  const deleteMutation = useDeleteCategoria()

  const [modalAberto, setModalAberto] = useState(false)
  const [categoriaEditando, setCategoriaEditando] = useState<Categoria | null>(null)
  const [categoriaExcluindo, setCategoriaExcluindo] = useState<Categoria | null>(null)

  function abrirCriacao() {
    setCategoriaEditando(null)
    setModalAberto(true)
  }

  function abrirEdicao(categoria: Categoria) {
    setCategoriaEditando(categoria)
    setModalAberto(true)
  }

  function handleSubmit(valores: CategoriaFormValues) {
    if (categoriaEditando) {
      updateMutation.mutate(
        { id: categoriaEditando.id, patch: valores },
        {
          onSuccess: () => {
            pushToast('Categoria atualizada', 'success')
            setModalAberto(false)
          },
          onError: () => pushToast('Erro ao atualizar categoria', 'error'),
        },
      )
    } else {
      createMutation.mutate(valores, {
        onSuccess: () => {
          pushToast('Categoria criada', 'success')
          setModalAberto(false)
        },
        onError: () => pushToast('Erro ao criar categoria', 'error'),
      })
    }
  }

  function confirmarExclusao() {
    if (!categoriaExcluindo) return
    deleteMutation.mutate(categoriaExcluindo.id, {
      onSuccess: () => {
        pushToast('Categoria excluída', 'success')
        setCategoriaExcluindo(null)
      },
      onError: () => pushToast('Erro ao excluir categoria. Verifique se ela não está em uso.', 'error'),
    })
  }

  return (
    <Card>
      <CardHeader
        title="Categorias"
        subtitle="Organize seus lançamentos em categorias personalizadas"
        action={
          <Button size="sm" onClick={abrirCriacao}>
            + Nova categoria
          </Button>
        }
      />
      <CardBody>
        {isLoading && <LoadingBlock label="Carregando categorias..." />}
        {isError && <ErrorState onRetry={() => refetch()} message="Não foi possível carregar as categorias." />}
        {!isLoading && !isError && (categorias?.length ?? 0) === 0 && (
          <EmptyState
            title="Nenhuma categoria cadastrada"
            description="Crie categorias para organizar entradas e saídas."
            icon="🏷️"
            action={
              <Button size="sm" onClick={abrirCriacao}>
                + Nova categoria
              </Button>
            }
          />
        )}
        {!isLoading && !isError && (categorias?.length ?? 0) > 0 && (
          <ul className="divide-y divide-gray-100 dark:divide-gray-800">
            {categorias!.map((categoria) => (
              <li key={categoria.id} className="flex items-center justify-between gap-3 py-2.5">
                <span
                  className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium"
                  style={{ backgroundColor: `${categoria.cor}22`, color: categoria.cor }}
                >
                  <span>{categoria.icone}</span>
                  {categoria.nome}
                </span>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    onClick={() => abrirEdicao(categoria)}
                    className="rounded-md px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => setCategoriaExcluindo(categoria)}
                    className="rounded-md px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    Excluir
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardBody>

      <CategoriaFormModal
        open={modalAberto}
        categoria={categoriaEditando}
        onClose={() => setModalAberto(false)}
        onSubmit={handleSubmit}
        loading={createMutation.isPending || updateMutation.isPending}
      />

      <ConfirmDialog
        open={!!categoriaExcluindo}
        title="Excluir categoria?"
        description={
          categoriaExcluindo && (
            <>
              Tem certeza que deseja excluir <strong>"{categoriaExcluindo.nome}"</strong>? Lançamentos que usam essa
              categoria podem ficar sem categoria associada.
            </>
          )
        }
        confirmLabel="Excluir"
        loading={deleteMutation.isPending}
        onConfirm={confirmarExclusao}
        onCancel={() => setCategoriaExcluindo(null)}
      />
    </Card>
  )
}
