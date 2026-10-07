"""Deteccao de gasto fora do padrao (estatistica simples) e projecao de fluxo de caixa."""
from __future__ import annotations

import statistics
from datetime import date, timedelta
from decimal import Decimal

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.models.recurring_rule import RecurringRule
from app.models.transaction import StatusTransacao, Transaction, TipoTransacao

JANELA_DIAS_PADRAO = 90
DESVIOS_PADRAO_LIMITE = 2


async def detectar_gasto_fora_padrao(
    session: AsyncSession,
    *,
    categoria_id: int | None,
    valor: Decimal,
    hoje: date | None = None,
    janela_dias: int = JANELA_DIAS_PADRAO,
) -> dict:
    """Funcao reutilizavel (nao e endpoint ainda): valor > media + 2*desvio_padrao
    da mesma categoria nos ultimos `janela_dias` dias -> fora do padrao.

    Com menos de 2 pontos historicos na janela, nao da pra calcular desvio padrao
    de forma confiavel -> retorna fora_padrao=False.
    """
    hoje = hoje or date.today()
    inicio = hoje - timedelta(days=janela_dias)

    stmt = select(Transaction.valor).where(
        Transaction.categoria_id == categoria_id,
        Transaction.tipo == TipoTransacao.saida,
        Transaction.data_competencia >= inicio,
        Transaction.data_competencia <= hoje,
    )
    valores = [Decimal(v) for v in (await session.exec(stmt)).all()]

    if len(valores) < 2:
        return {
            "fora_padrao": False,
            "media": None,
            "desvio_padrao": None,
            "limite": None,
        }

    media = statistics.mean(valores)
    desvio = statistics.stdev(valores)
    limite = media + DESVIOS_PADRAO_LIMITE * desvio

    return {
        "fora_padrao": valor > limite,
        "media": Decimal(media),
        "desvio_padrao": Decimal(desvio),
        "limite": Decimal(limite),
    }


async def projecao_fluxo_caixa(
    session: AsyncSession,
    *,
    dias: int = 30,
    hoje: date | None = None,
) -> list[dict]:
    """Projeta saldo acumulado dos proximos `dias` dias a partir de:
    - recorrentes ativas (recurring_rules) que vao gerar lancamento no periodo;
    - media historica diaria de entradas/saidas dos ultimos 90 dias (para dias sem recorrente).
    """
    hoje = hoje or date.today()
    inicio_historico = hoje - timedelta(days=90)

    stmt_hist = select(Transaction.tipo, Transaction.valor).where(
        Transaction.data_competencia >= inicio_historico,
        Transaction.data_competencia < hoje,
    )
    historico = (await session.exec(stmt_hist)).all()

    dias_historico = max((hoje - inicio_historico).days, 1)
    entradas_hist = sum(Decimal(v) for t, v in historico if t == TipoTransacao.entrada)
    saidas_hist = sum(Decimal(v) for t, v in historico if t == TipoTransacao.saida)
    media_diaria_entradas = Decimal(entradas_hist) / dias_historico
    media_diaria_saidas = Decimal(saidas_hist) / dias_historico

    stmt_recorrentes = select(RecurringRule).where(RecurringRule.ativo.is_(True))
    recorrentes = (await session.exec(stmt_recorrentes)).all()

    projecao = []
    acumulado = Decimal("0")
    for offset in range(1, dias + 1):
        dia = hoje + timedelta(days=offset)
        valor_dia = media_diaria_entradas - media_diaria_saidas

        for regra in recorrentes:
            if regra.dia_do_mes == dia.day:
                sinal = 1 if regra.tipo == TipoTransacao.entrada else -1
                valor_dia += sinal * Decimal(regra.valor)

        acumulado += valor_dia
        projecao.append({"data": dia, "valor_projetado": valor_dia, "acumulado": acumulado})

    return projecao
