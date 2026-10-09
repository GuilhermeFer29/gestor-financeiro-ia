import { useState } from 'react'
import { useCategorias } from '@/hooks/useCategorias'
import { useDeleteTransacao, useExportTransacoesCsv, useTransacoes, useUpdateTransacao } from '@/hooks/useTransacoes'
import { useTransacoesFiltersStore } from '@/stores/transacoesFiltersStore'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { LoadingBlock } from '@/components/ui/Spinner'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { StatusBadge, TipoBadge } from '@/components/ui/Badge'
import { pushToast } from '@/components/ui/Toast'
import { SortableHeader } from './SortableHeader'
import { Pagination } from './Pagination'
import { AnexoButton } from './AnexoButton'
import { EditableDateCell, EditableNumberCell, EditableSelectCell, EditableTextCell } from './EditableCells'
import { OPCOES_FORMA_PAGAMENTO, OPCOES_STATUS, OPCOES_TIPO, LABEL_STATUS, EXPLICACAO_STATUS } from '@/lib/constants'
import { formatDate } from '@/lib/format'
import type { StatusTransacao, Transacao } from '@/types'

export function TransacoesTable() {
  const { filtros, setFiltro, setPage, setOrdenacao } = useTransacoesFiltersStore()
  const { data, isLoading, isError, isFetching, refetch } = useTransacoes(filtros)
  const { data: categorias } = useCategorias()
  const updateMutation = useUpdateTransacao()
  const deleteMutation = useDeleteTransacao()
  const exportMutation = useExportTransacoesCsv()
  const [idSalvando, setIdSalvando] = useState<string | number | null>(null)
  const [idParaExcluir, setIdParaExcluir] = useState<Transacao | null>(null)
  const [buscaLocal, setBuscaLocal] = useState('')

  function salvarCampo(transacao: Transacao, patch: Partial<Transacao>) {
    setIdSalvando(transacao.id)
    updateMutation.mutate(
      { id: transacao.id, patch },
      {
        onSuccess: () => pushToast('Lançamento atualizado', 'success'),
        onError: () => pushToast('Erro ao salvar alteração', 'error'),
        onSettled: () => setIdSalvando(null),
      },
    )
  }

  /**
   * Traduz a escolha de status em DATAS -- o backend nunca aceita 'status' no
   * payload (ele e sempre derivado de data_pagamento/vencimento). Mandar
   * {status: 'pago'} fazia o Pydantic descartar o campo em silencio: a API
   * respondia 200 com o status antigo e a UI dizia "atualizado" sem atualizar.
   *
   *   pago     -> data_pagamento = hoje
   *   pendente -> data_pagamento = null
   *   atrasado -> data_pagamento = null (o vencimento no passado faz o resto)
   *
   * O toast reporta o status REAL devolvido pela API, nao o escolhido, para que
   * uma divergencia volte a ser visivel em vez de silenciosa.
   */
  function salvarStatus(transacao: Transacao, novoStatus: StatusTransacao) {
    const hojeISO = new Date().toLocaleDateString('en-CA') // yyyy-mm-dd no fuso local
    const patch: Partial<Transacao> =
      novoStatus === 'pago' ? { data_pagamento: hojeISO } : { data_pagamento: null }

    setIdSalvando(transacao.id)
    updateMutation.mutate(
      { id: transacao.id, patch },
      {
        onSuccess: (atualizada) => {
          if (atualizada.status === novoStatus) {
            pushToast(
              novoStatus === 'pago'
                ? `Marcado como pago em ${formatDate(hojeISO)}`
                : `Marcado como ${LABEL_STATUS[novoStatus]}`,
              'success',
            )
          } else {
            // Acontece de verdade: pedir 'pendente' num lancamento vencido
            // resulta em 'atrasado'. Avisar em vez de fingir que deu certo.
            pushToast(
              `Ficou "${LABEL_STATUS[atualizada.status]}": ${EXPLICACAO_STATUS[atualizada.status]}`,
              'info',
            )
          }
        },
        onError: () => pushToast('Erro ao alterar status', 'error'),
        onSettled: () => setIdSalvando(null),
      },
    )
  }

  function confirmarExclusao() {
    if (!idParaExcluir) return
    deleteMutation.mutate(idParaExcluir.id, {
      onSuccess: () => {
        pushToast('Lançamento excluído', 'success')
        setIdParaExcluir(null)
      },
      onError: () => pushToast('Erro ao excluir lançamento', 'error'),
    })
  }

  async function handleExport() {
    try {
      await exportMutation.mutateAsync(filtros)
      pushToast('Exportação iniciada', 'success')
    } catch {
      pushToast('Erro ao exportar CSV', 'error')
    }
  }

  const categoriaOpcoes = (categorias ?? []).map((c) => ({ value: String(c.id), label: `${c.icone} ${c.nome}` }))

  return (
    <Card>
      {/* Barra de ferramentas: busca + filtros + export */}
      <div className="flex flex-col gap-3 border-b border-gray-100 p-4 dark:border-gray-800 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Lançamentos</h2>
          <Button variant="secondary" size="sm" onClick={handleExport} loading={exportMutation.isPending}>
            ⬇️ Exportar CSV
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <Input
            placeholder="Buscar..."
            value={buscaLocal}
            onChange={(e) => setBuscaLocal(e.target.value)}
            onBlur={() => setFiltro('busca', buscaLocal)}
            onKeyDown={(e) => e.key === 'Enter' && setFiltro('busca', buscaLocal)}
            className="col-span-2 lg:col-span-1"
          />
          <Select value={filtros.tipo} onChange={(e) => setFiltro('tipo', e.target.value as typeof filtros.tipo)}>
            <option value="">Tipo: todos</option>
            {OPCOES_TIPO.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </Select>
          <Select value={filtros.categoria_id} onChange={(e) => setFiltro('categoria_id', e.target.value)}>
            <option value="">Categoria: todas</option>
            {categoriaOpcoes.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </Select>
          <Select value={filtros.status} onChange={(e) => setFiltro('status', e.target.value as typeof filtros.status)}>
            <option value="">Status: todos</option>
            {OPCOES_STATUS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </Select>
          <Select value={filtros.forma_pagamento} onChange={(e) => setFiltro('forma_pagamento', e.target.value)}>
            <option value="">Forma pgto: todas</option>
            {OPCOES_FORMA_PAGAMENTO.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </Select>
          <Input
            placeholder="Fornecedor..."
            value={filtros.fornecedor}
            onChange={(e) => setFiltro('fornecedor', e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Input type="date" value={filtros.inicio} onChange={(e) => setFiltro('inicio', e.target.value)} className="w-auto" />
          <span className="self-center text-xs text-gray-400">até</span>
          <Input type="date" value={filtros.fim} onChange={(e) => setFiltro('fim', e.target.value)} className="w-auto" />
        </div>
      </div>

      {isLoading && <LoadingBlock label="Carregando lançamentos..." />}
      {isError && <ErrorState onRetry={() => refetch()} message="Não foi possível carregar os lançamentos." />}
      {!isLoading && !isError && data && data.items.length === 0 && (
        <EmptyState title="Nenhum lançamento encontrado" description="Tente ajustar os filtros ou o período de busca." icon="🧾" />
      )}

      {!isLoading && !isError && data && data.items.length > 0 && (
        <>
          <div className="scrollbar-thin overflow-x-auto">
            <table className="w-full min-w-[1100px] border-collapse text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/50">
                <tr>
                  <SortableHeader label="Descrição" campo="descricao" ordenarPor={filtros.ordenar_por} ordem={filtros.ordem} onSort={(c) => setOrdenacao(c as keyof Transacao)} />
                  <SortableHeader label="Tipo" campo="tipo" ordenarPor={filtros.ordenar_por} ordem={filtros.ordem} onSort={(c) => setOrdenacao(c as keyof Transacao)} />
                  <SortableHeader label="Valor" campo="valor" ordenarPor={filtros.ordenar_por} ordem={filtros.ordem} onSort={(c) => setOrdenacao(c as keyof Transacao)} className="text-right" />
                  <SortableHeader label="Categoria" campo="categoria_id" ordenarPor={filtros.ordenar_por} ordem={filtros.ordem} onSort={(c) => setOrdenacao(c as keyof Transacao)} />
                  <SortableHeader label="Fornecedor" campo="fornecedor" ordenarPor={filtros.ordenar_por} ordem={filtros.ordem} onSort={(c) => setOrdenacao(c as keyof Transacao)} />
                  <SortableHeader label="Forma pgto" campo="forma_pagamento" ordenarPor={filtros.ordenar_por} ordem={filtros.ordem} onSort={(c) => setOrdenacao(c as keyof Transacao)} />
                  <SortableHeader label="Status" campo="status" ordenarPor={filtros.ordenar_por} ordem={filtros.ordem} onSort={(c) => setOrdenacao(c as keyof Transacao)} />
                  <SortableHeader label="Competência" campo="data_competencia" ordenarPor={filtros.ordenar_por} ordem={filtros.ordem} onSort={(c) => setOrdenacao(c as keyof Transacao)} />
                  <SortableHeader label="Vencimento" campo="vencimento" ordenarPor={filtros.ordenar_por} ordem={filtros.ordem} onSort={(c) => setOrdenacao(c as keyof Transacao)} />
                  <SortableHeader label="Pagamento" campo="data_pagamento" ordenarPor={filtros.ordenar_por} ordem={filtros.ordem} onSort={(c) => setOrdenacao(c as keyof Transacao)} />
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">Anexo</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-gray-500 dark:text-gray-400">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {data.items.map((t) => (
                  <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30">
                    <td className="max-w-[220px] px-1 py-1">
                      <EditableTextCell value={t.descricao} saving={idSalvando === t.id} onSave={(v) => salvarCampo(t, { descricao: v })} />
                    </td>
                    <td className="px-1 py-1">
                      <EditableSelectCell
                        value={t.tipo}
                        options={OPCOES_TIPO}
                        saving={idSalvando === t.id}
                        onSave={(v) => salvarCampo(t, { tipo: v })}
                        renderValue={(v) => <TipoBadge tipo={v} />}
                      />
                    </td>
                    <td className="px-1 py-1">
                      <EditableNumberCell value={t.valor} saving={idSalvando === t.id} onSave={(v) => salvarCampo(t, { valor: v })} />
                    </td>
                    <td className="px-1 py-1">
                      <EditableSelectCell
                        value={String(t.categoria_id ?? '')}
                        options={categoriaOpcoes}
                        saving={idSalvando === t.id}
                        onSave={(v) => salvarCampo(t, { categoria_id: v })}
                      />
                    </td>
                    <td className="max-w-[180px] px-1 py-1">
                      <EditableTextCell value={t.fornecedor} saving={idSalvando === t.id} onSave={(v) => salvarCampo(t, { fornecedor: v })} />
                    </td>
                    <td className="px-1 py-1">
                      <EditableSelectCell
                        value={t.forma_pagamento}
                        options={OPCOES_FORMA_PAGAMENTO}
                        saving={idSalvando === t.id}
                        onSave={(v) => salvarCampo(t, { forma_pagamento: v })}
                      />
                    </td>
                    <td className="px-1 py-1">
                      <EditableSelectCell
                        value={t.status}
                        options={OPCOES_STATUS}
                        saving={idSalvando === t.id}
                        onSave={(v) => salvarStatus(t, v)}
                        renderValue={(v) => <StatusBadge status={v} />}
                      />
                    </td>
                    <td className="px-1 py-1">
                      <EditableDateCell value={t.data_competencia} saving={idSalvando === t.id} onSave={(v) => salvarCampo(t, { data_competencia: v })} />
                    </td>
                    <td className="px-1 py-1">
                      <EditableDateCell value={t.vencimento} saving={idSalvando === t.id} onSave={(v) => salvarCampo(t, { vencimento: v })} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-gray-500 dark:text-gray-400">{formatDate(t.data_pagamento)}</td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <AnexoButton url={t.anexo_url} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right">
                      <button
                        onClick={() => setIdParaExcluir(t)}
                        className="rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        Excluir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {isFetching && <div className="px-4 py-1.5 text-center text-[11px] text-gray-400">Atualizando...</div>}

          <Pagination
            page={data.page}
            pageSize={data.page_size}
            total={data.total}
            onPageChange={setPage}
          />
        </>
      )}

      <ConfirmDialog
        open={!!idParaExcluir}
        title="Excluir lançamento?"
        description={
          idParaExcluir && (
            <>
              Tem certeza que deseja excluir <strong>"{idParaExcluir.descricao}"</strong>? Essa ação não pode ser desfeita.
            </>
          )
        }
        confirmLabel="Excluir"
        loading={deleteMutation.isPending}
        onConfirm={confirmarExclusao}
        onCancel={() => setIdParaExcluir(null)}
      />
    </Card>
  )
}
