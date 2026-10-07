import { useCategorias } from '@/hooks/useCategorias'
import { useDashboardFiltersStore } from '@/stores/dashboardFiltersStore'
import { Select } from '@/components/ui/Select'
import { Input } from '@/components/ui/Input'
import { OPCOES_FORMA_PAGAMENTO, OPCOES_STATUS, OPCOES_TIPO } from '@/lib/constants'
import type { Periodo } from '@/types'
import { useState } from 'react'
import clsx from '@/lib/clsx'

const OPCOES_PERIODO: { value: Periodo; label: string }[] = [
  { value: 'mes_atual', label: 'Este mês' },
  { value: '7d', label: '7 dias' },
  { value: '30d', label: '30 dias' },
  { value: '90d', label: '90 dias' },
  { value: 'livre', label: 'Período livre' },
]

export function FiltrosGlobais() {
  const { filtros, setPeriodo, setFiltro, setPeriodoLivre, resetFiltros } = useDashboardFiltersStore()
  const { data: categorias } = useCategorias()
  const [inicioLivre, setInicioLivre] = useState(filtros.inicio ?? '')
  const [fimLivre, setFimLivre] = useState(filtros.fim ?? '')

  const temFiltroAtivo =
    !!filtros.tipo || !!filtros.categoria_id || !!filtros.status || !!filtros.fornecedor || !!filtros.forma_pagamento

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-4">
      {/* Seletor de período (pills) */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {OPCOES_PERIODO.map((opcao) => (
          <button
            key={opcao.value}
            onClick={() => setPeriodo(opcao.value)}
            className={clsx(
              'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
              filtros.periodo === opcao.value
                ? 'bg-emerald-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700',
            )}
          >
            {opcao.label}
          </button>
        ))}
      </div>

      {filtros.periodo === 'livre' && (
        <div className="mb-3 flex flex-wrap items-end gap-2">
          <div>
            <label className="mb-1 block text-xs text-gray-500 dark:text-gray-400">De</label>
            <Input type="date" value={inicioLivre} onChange={(e) => setInicioLivre(e.target.value)} className="w-40" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-500 dark:text-gray-400">Até</label>
            <Input type="date" value={fimLivre} onChange={(e) => setFimLivre(e.target.value)} className="w-40" />
          </div>
          <button
            onClick={() => inicioLivre && fimLivre && setPeriodoLivre(inicioLivre, fimLivre)}
            disabled={!inicioLivre || !fimLivre}
            className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            Aplicar
          </button>
        </div>
      )}

      {/* Filtros adicionais */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <Select value={filtros.tipo} onChange={(e) => setFiltro('tipo', e.target.value as typeof filtros.tipo)}>
          <option value="">Tipo: todos</option>
          {OPCOES_TIPO.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </Select>

        <Select value={filtros.categoria_id} onChange={(e) => setFiltro('categoria_id', e.target.value)}>
          <option value="">Categoria: todas</option>
          {categorias?.map((c) => (
            <option key={c.id} value={c.id}>{c.icone} {c.nome}</option>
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
          className="col-span-2 lg:col-span-1"
        />

        {temFiltroAtivo && (
          <button
            onClick={resetFiltros}
            className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Limpar filtros
          </button>
        )}
      </div>
    </div>
  )
}
