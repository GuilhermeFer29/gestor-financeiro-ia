import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { formatCurrency } from '@/lib/format'

/** Celula de texto com edicao inline: clique para editar, salva com Enter/blur,
 * cancela com Escape. Mostra um pequeno "salvando..." enquanto a mutation roda. */
export function EditableTextCell({
  value,
  onSave,
  saving,
  placeholder,
}: {
  value: string
  onSave: (novoValor: string) => void
  saving?: boolean
  placeholder?: string
}) {
  const [editando, setEditando] = useState(false)
  const [draft, setDraft] = useState(value)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => setDraft(value), [value])
  useEffect(() => {
    if (editando) inputRef.current?.focus()
  }, [editando])

  function commit() {
    setEditando(false)
    if (draft !== value) onSave(draft)
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') inputRef.current?.blur()
    if (e.key === 'Escape') {
      setDraft(value)
      setEditando(false)
    }
  }

  if (!editando) {
    return (
      <button
        onClick={() => setEditando(true)}
        className="w-full truncate rounded px-1.5 py-1 text-left hover:bg-gray-100 dark:hover:bg-gray-800"
        title="Clique para editar"
      >
        {value || <span className="text-gray-400">{placeholder ?? '—'}</span>}
        {saving && <span className="ml-1 text-[10px] text-emerald-600">salvando...</span>}
      </button>
    )
  }

  return (
    <Input
      ref={inputRef}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={onKeyDown}
      className="py-1"
    />
  )
}

export function EditableNumberCell({
  value,
  onSave,
  saving,
}: {
  value: number
  onSave: (novoValor: number) => void
  saving?: boolean
}) {
  const [editando, setEditando] = useState(false)
  const [draft, setDraft] = useState(String(value))
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => setDraft(String(value)), [value])
  useEffect(() => {
    if (editando) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editando])

  function commit() {
    setEditando(false)
    const parsed = Number(draft.replace(',', '.'))
    if (!Number.isNaN(parsed) && parsed !== value) onSave(parsed)
    else setDraft(String(value))
  }

  if (!editando) {
    return (
      <button
        onClick={() => setEditando(true)}
        className="w-full truncate rounded px-1.5 py-1 text-right font-medium tabular-nums hover:bg-gray-100 dark:hover:bg-gray-800"
        title="Clique para editar"
      >
        {formatCurrency(value)}
        {saving && <span className="ml-1 text-[10px] text-emerald-600">salvando...</span>}
      </button>
    )
  }

  return (
    <Input
      ref={inputRef}
      type="number"
      step="0.01"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.blur()}
      className="py-1 text-right"
    />
  )
}

export function EditableDateCell({
  value,
  onSave,
  saving,
}: {
  value: string | null | undefined
  onSave: (novoValor: string) => void
  saving?: boolean
}) {
  const [editando, setEditando] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editando) inputRef.current?.focus()
  }, [editando])

  if (!editando) {
    return (
      <button
        onClick={() => setEditando(true)}
        className="w-full truncate rounded px-1.5 py-1 text-left hover:bg-gray-100 dark:hover:bg-gray-800"
        title="Clique para editar"
      >
        {value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString('pt-BR') : <span className="text-gray-400">—</span>}
        {saving && <span className="ml-1 text-[10px] text-emerald-600">salvando...</span>}
      </button>
    )
  }

  return (
    <Input
      ref={inputRef}
      type="date"
      defaultValue={value?.slice(0, 10) ?? ''}
      onBlur={(e) => {
        setEditando(false)
        if (e.target.value && e.target.value !== value?.slice(0, 10)) onSave(e.target.value)
      }}
      className="py-1"
    />
  )
}

export function EditableSelectCell<T extends string>({
  value,
  options,
  onSave,
  saving,
  renderValue,
}: {
  value: T
  options: { value: T; label: string }[]
  onSave: (novoValor: T) => void
  saving?: boolean
  renderValue?: (value: T) => React.ReactNode
}) {
  return (
    <div className="relative">
      <Select
        value={value}
        onChange={(e) => onSave(e.target.value as T)}
        className="cursor-pointer appearance-none border-none bg-transparent py-1 pr-6 hover:bg-gray-100 dark:hover:bg-gray-800"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
      {renderValue && <div className="pointer-events-none absolute inset-0 flex items-center">{renderValue(value)}</div>}
      {saving && <span className="absolute -right-1 top-1/2 -translate-y-1/2 text-[10px] text-emerald-600">●</span>}
    </div>
  )
}
