import { useEffect, useState, type FormEvent } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { useCategorias } from '@/hooks/useCategorias'
import { OPCOES_TIPO } from '@/lib/constants'
import type { Recorrente, TipoTransacao } from '@/types'

export interface RecorrenteFormValues {
  descricao: string
  valor: number
  tipo: TipoTransacao
  categoria_id: Recorrente['categoria_id']
  dia_do_mes: number
  ativo: boolean
}

const VALORES_PADRAO: RecorrenteFormValues = {
  descricao: '',
  valor: 0,
  tipo: 'saida',
  categoria_id: null,
  dia_do_mes: 1,
  ativo: true,
}

/** Modal de criacao/edicao de lancamento recorrente. */
export function RecorrenteFormModal({
  open,
  recorrente,
  onClose,
  onSubmit,
  loading,
}: {
  open: boolean
  recorrente?: Recorrente | null
  onClose: () => void
  onSubmit: (valores: RecorrenteFormValues) => void
  loading?: boolean
}) {
  const { data: categorias } = useCategorias()
  const [valores, setValores] = useState<RecorrenteFormValues>(VALORES_PADRAO)

  useEffect(() => {
    if (!open) return
    setValores(
      recorrente
        ? {
            descricao: recorrente.descricao,
            valor: recorrente.valor,
            tipo: recorrente.tipo,
            categoria_id: recorrente.categoria_id,
            dia_do_mes: recorrente.dia_do_mes,
            ativo: recorrente.ativo,
          }
        : VALORES_PADRAO,
    )
  }, [open, recorrente])

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!valores.descricao.trim() || valores.valor <= 0) return
    onSubmit({ ...valores, descricao: valores.descricao.trim() })
  }

  return (
    <Modal open={open} onClose={onClose} title={recorrente ? 'Editar lançamento recorrente' : 'Novo lançamento recorrente'} size="sm">
      <form id="recorrente-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="rec-descricao" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Descrição
          </label>
          <Input
            id="rec-descricao"
            required
            autoFocus
            value={valores.descricao}
            onChange={(e) => setValores((v) => ({ ...v, descricao: e.target.value }))}
            placeholder="Ex: Aluguel do escritório"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="rec-valor" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Valor
            </label>
            <Input
              id="rec-valor"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={valores.valor === 0 ? '' : valores.valor}
              onChange={(e) => setValores((v) => ({ ...v, valor: Number(e.target.value) }))}
              placeholder="0,00"
            />
          </div>
          <div>
            <label htmlFor="rec-tipo" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Tipo
            </label>
            <Select
              id="rec-tipo"
              value={valores.tipo}
              onChange={(e) => setValores((v) => ({ ...v, tipo: e.target.value as TipoTransacao }))}
            >
              {OPCOES_TIPO.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="rec-categoria" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Categoria
            </label>
            <Select
              id="rec-categoria"
              value={valores.categoria_id === null ? '' : String(valores.categoria_id)}
              onChange={(e) => setValores((v) => ({ ...v, categoria_id: e.target.value === '' ? null : e.target.value }))}
            >
              <option value="">Sem categoria</option>
              {categorias?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icone} {c.nome}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="rec-dia" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Dia do mês
            </label>
            <Input
              id="rec-dia"
              type="number"
              min="1"
              max="31"
              required
              value={valores.dia_do_mes}
              onChange={(e) => setValores((v) => ({ ...v, dia_do_mes: Number(e.target.value) }))}
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
          <input
            type="checkbox"
            checked={valores.ativo}
            onChange={(e) => setValores((v) => ({ ...v, ativo: e.target.checked }))}
            className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 dark:border-gray-700"
          />
          Ativo (gera lançamentos automaticamente)
        </label>
      </form>

      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
          Cancelar
        </Button>
        <Button type="submit" form="recorrente-form" size="sm" loading={loading}>
          {recorrente ? 'Salvar alterações' : 'Criar recorrente'}
        </Button>
      </div>
    </Modal>
  )
}
