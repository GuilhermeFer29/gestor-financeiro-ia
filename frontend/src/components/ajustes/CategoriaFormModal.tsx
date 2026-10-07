import { useEffect, useState, type FormEvent } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import type { Categoria } from '@/types'

export interface CategoriaFormValues {
  nome: string
  cor: string
  icone: string
}

const VALORES_PADRAO: CategoriaFormValues = { nome: '', cor: '#6B7280', icone: '🔖' }

/** Modal de criacao/edicao de categoria. Quando `categoria` e informado, o
 * formulario abre preenchido (modo edicao); caso contrario, abre em branco
 * (modo criacao). */
export function CategoriaFormModal({
  open,
  categoria,
  onClose,
  onSubmit,
  loading,
}: {
  open: boolean
  categoria?: Categoria | null
  onClose: () => void
  onSubmit: (valores: CategoriaFormValues) => void
  loading?: boolean
}) {
  const [valores, setValores] = useState<CategoriaFormValues>(VALORES_PADRAO)

  useEffect(() => {
    if (!open) return
    setValores(
      categoria
        ? { nome: categoria.nome, cor: categoria.cor, icone: categoria.icone }
        : VALORES_PADRAO,
    )
  }, [open, categoria])

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!valores.nome.trim()) return
    onSubmit({ ...valores, nome: valores.nome.trim() })
  }

  return (
    <Modal open={open} onClose={onClose} title={categoria ? 'Editar categoria' : 'Nova categoria'} size="sm">
      <form id="categoria-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="cat-nome" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Nome
          </label>
          <Input
            id="cat-nome"
            required
            autoFocus
            value={valores.nome}
            onChange={(e) => setValores((v) => ({ ...v, nome: e.target.value }))}
            placeholder="Ex: Marketing"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="cat-icone" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Ícone (emoji)
            </label>
            <Input
              id="cat-icone"
              value={valores.icone}
              onChange={(e) => setValores((v) => ({ ...v, icone: e.target.value }))}
              placeholder="🏷️"
              maxLength={4}
            />
          </div>
          <div>
            <label htmlFor="cat-cor" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Cor
            </label>
            <div className="flex items-center gap-2">
              <input
                id="cat-cor"
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(valores.cor) ? valores.cor : '#6B7280'}
                onChange={(e) => setValores((v) => ({ ...v, cor: e.target.value }))}
                className="h-9 w-10 shrink-0 cursor-pointer rounded-md border border-gray-300 bg-white p-1 dark:border-gray-700 dark:bg-gray-900"
              />
              <Input
                value={valores.cor}
                onChange={(e) => setValores((v) => ({ ...v, cor: e.target.value }))}
                placeholder="#6B7280"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-800 dark:bg-gray-800/50">
          <span className="text-xs text-gray-500 dark:text-gray-400">Pré-visualização:</span>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
            style={{ backgroundColor: `${valores.cor}22`, color: valores.cor }}
          >
            <span>{valores.icone || '🔖'}</span>
            {valores.nome || 'Nome da categoria'}
          </span>
        </div>
      </form>

      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
          Cancelar
        </Button>
        <Button type="submit" form="categoria-form" size="sm" loading={loading}>
          {categoria ? 'Salvar alterações' : 'Criar categoria'}
        </Button>
      </div>
    </Modal>
  )
}
