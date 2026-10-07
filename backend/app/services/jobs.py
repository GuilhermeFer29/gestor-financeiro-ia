"""Jobs deterministicos: marcar atrasados, gerar recorrentes.

Reutilizados tanto pelo APScheduler (app/scheduler.py) quanto pelos testes
(chamados diretamente, sem depender do agendador real).
"""
from __future__ import annotations

from datetime import date

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.models.recurring_rule import RecurringRule
from app.models.transaction import OrigemTransacao, StatusTransacao, Transaction


async def marcar_atrasados(session: AsyncSession, *, hoje: date | None = None) -> int:
    """Marca como 'atrasado' toda transacao pendente com vencimento < hoje.

    Retorna a quantidade de linhas atualizadas. Idempotente.
    """
    hoje = hoje or date.today()

    stmt = select(Transaction).where(
        Transaction.status == StatusTransacao.pendente,
        Transaction.vencimento.is_not(None),
        Transaction.vencimento < hoje,
    )
    resultado = (await session.exec(stmt)).all()

    for transacao in resultado:
        transacao.status = StatusTransacao.atrasado
        session.add(transacao)

    if resultado:
        await session.commit()

    return len(resultado)


async def gerar_lancamentos_recorrentes(session: AsyncSession, *, hoje: date | None = None) -> list[Transaction]:
    """Gera lancamentos a partir de recurring_rules ativas cujo dia_do_mes bate com hoje,
    evitando duplicar (nao gera de novo se ja existe um lancamento deste mes para a mesma regra).

    A deducao de "ja gerado este mes" usa fornecedor=None + descricao da regra +
    valor + tipo + data_competencia dentro do mes corrente, origem='manual'
    (job interno, nao e mensagem do whatsapp).
    """
    hoje = hoje or date.today()

    stmt_regras = select(RecurringRule).where(
        RecurringRule.ativo.is_(True),
        RecurringRule.dia_do_mes == hoje.day,
    )
    regras = (await session.exec(stmt_regras)).all()

    criados: list[Transaction] = []
    inicio_mes = hoje.replace(day=1)

    for regra in regras:
        stmt_existente = select(Transaction).where(
            Transaction.descricao == regra.descricao,
            Transaction.valor == regra.valor,
            Transaction.tipo == regra.tipo,
            Transaction.data_competencia >= inicio_mes,
            Transaction.data_competencia <= hoje,
        )
        existente = (await session.exec(stmt_existente)).first()
        if existente is not None:
            continue

        nova = Transaction(
            tipo=regra.tipo,
            valor=regra.valor,
            data_competencia=hoje,
            vencimento=hoje,
            categoria_id=regra.categoria_id,
            descricao=regra.descricao,
            origem=OrigemTransacao.manual,
            status=StatusTransacao.pendente,
        )
        session.add(nova)
        criados.append(nova)

    if criados:
        await session.commit()
        for transacao in criados:
            await session.refresh(transacao)

    return criados
