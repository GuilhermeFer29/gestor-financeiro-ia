import { useEffect, useState } from 'react'
import { useConfiguracoes, useUpdateConfiguracoes } from '@/hooks/useConfiguracoes'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { LoadingBlock } from '@/components/ui/Spinner'
import { ErrorState } from '@/components/ui/EmptyState'
import { pushToast } from '@/components/ui/Toast'

/** Aba de configuracoes gerais. Expoe exatamente os campos tipados do
 * contrato (ConfiguracoesResponse): `whatsapp_numeros_autorizados` (allowlist
 * de numeros que podem enviar lancamentos via WhatsApp) e `horario_alertas`
 * (horario diario de envio de alertas/insights). Qualquer campo adicional
 * que o backend devolva em `extra` e exibido somente leitura, pois o
 * frontend nao conhece seu formato/semantica. */
export function ConfiguracoesTab() {
  const { data, isLoading, isError, refetch } = useConfiguracoes()
  const updateMutation = useUpdateConfiguracoes()

  const [numeros, setNumeros] = useState<string[]>([])
  const [novoNumero, setNovoNumero] = useState('')
  const [horarioAlertas, setHorarioAlertas] = useState('08:00')

  useEffect(() => {
    if (!data) return
    setNumeros(data.whatsapp_numeros_autorizados ?? [])
    setHorarioAlertas(data.horario_alertas ?? '08:00')
  }, [data])

  const sujo =
    !!data &&
    (JSON.stringify(numeros) !== JSON.stringify(data.whatsapp_numeros_autorizados ?? []) ||
      horarioAlertas !== (data.horario_alertas ?? '08:00'))

  function adicionarNumero() {
    const valor = novoNumero.trim()
    if (!valor || numeros.includes(valor)) return
    setNumeros((prev) => [...prev, valor])
    setNovoNumero('')
  }

  function removerNumero(numero: string) {
    setNumeros((prev) => prev.filter((n) => n !== numero))
  }

  function salvar() {
    updateMutation.mutate(
      { whatsapp_numeros_autorizados: numeros, horario_alertas: horarioAlertas },
      {
        onSuccess: () => pushToast('Configurações salvas', 'success'),
        onError: () => pushToast('Erro ao salvar configurações', 'error'),
      },
    )
  }

  function descartar() {
    if (!data) return
    setNumeros(data.whatsapp_numeros_autorizados ?? [])
    setHorarioAlertas(data.horario_alertas ?? '08:00')
  }

  if (isLoading) {
    return (
      <Card>
        <CardBody>
          <LoadingBlock label="Carregando configurações..." />
        </CardBody>
      </Card>
    )
  }

  if (isError || !data) {
    return (
      <Card>
        <CardBody>
          <ErrorState onRetry={() => refetch()} message="Não foi possível carregar as configurações." />
        </CardBody>
      </Card>
    )
  }

  const extraEntries = Object.entries(data.extra ?? {})

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="Números autorizados no WhatsApp"
          subtitle="Somente esses números podem enviar lançamentos para o agente via WhatsApp. Lista vazia = sem restrição."
        />
        <CardBody className="space-y-3">
          <div className="flex gap-2">
            <Input
              value={novoNumero}
              onChange={(e) => setNovoNumero(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), adicionarNumero())}
              placeholder="+55 11 98888-7777"
              className="flex-1"
            />
            <Button variant="secondary" size="sm" onClick={adicionarNumero} disabled={!novoNumero.trim()}>
              Adicionar
            </Button>
          </div>

          {numeros.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Nenhum número cadastrado — qualquer número pode enviar lançamentos.
            </p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {numeros.map((numero) => (
                <li
                  key={numero}
                  className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1.5 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-200"
                >
                  {numero}
                  <button
                    onClick={() => removerNumero(numero)}
                    className="text-gray-400 hover:text-red-600 dark:hover:text-red-400"
                    aria-label={`Remover ${numero}`}
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Horário de alertas" subtitle="Horário diário em que o agente envia o resumo e os insights" />
        <CardBody>
          <Input
            type="time"
            value={horarioAlertas}
            onChange={(e) => setHorarioAlertas(e.target.value)}
            className="w-40"
          />
        </CardBody>
      </Card>

      {extraEntries.length > 0 && (
        <Card>
          <CardHeader title="Outras configurações" subtitle="Campos adicionais devolvidos pela API (somente leitura)" />
          <CardBody>
            <dl className="divide-y divide-gray-100 dark:divide-gray-800">
              {extraEntries.map(([chave, valor]) => (
                <div key={chave} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <dt className="font-medium text-gray-600 dark:text-gray-400">{chave}</dt>
                  <dd className="truncate text-gray-900 dark:text-gray-100">
                    {typeof valor === 'object' ? JSON.stringify(valor) : String(valor)}
                  </dd>
                </div>
              ))}
            </dl>
          </CardBody>
        </Card>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={descartar} disabled={!sujo || updateMutation.isPending}>
          Descartar alterações
        </Button>
        <Button size="sm" onClick={salvar} loading={updateMutation.isPending} disabled={!sujo}>
          Salvar configurações
        </Button>
      </div>
    </div>
  )
}
