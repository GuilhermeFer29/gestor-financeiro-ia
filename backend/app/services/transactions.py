"""Servicos de negocio relacionados a Transaction: status calculado, duplicidade, saldo, resumo."""
from __future__ import annotations

from datetime import date
from decimal import Decimal

from sqlalchemy import func
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.models.category import Category
from app.models.transaction import StatusTransacao, Transaction, TipoTransacao


def calcular_status(
    *,
    data_pagamento: date | None,
    vencimento: date | None,
    hoje: date | None = None,
) -> StatusTransacao:
    """Status e SEMPRE calculado, nunca setado manualmente como 'atrasado'.

    Regras:
    - Se ja tem data_pagamento -> pago.
    - Senao, se tem vencimento e hoje > vencimento -> atrasado.
    - Senao -> pendente.
    """
    if data_pagamento is not None:
        return StatusTransacao.pago

    hoje = hoje or date.today()
    if vencimento is not None and hoje > vencimento:
        return StatusTransacao.atrasado

    return StatusTransacao.pendente


async def checar_duplicidade(
    session: AsyncSession,
    *,
    valor: Decimal,
    fornecedor: str | None,
    data: date,
    chave_nfe: str | None,
) -> Transaction | None:
    """SEMPRE duplicado se chave_nfe bate com uma existente; senao, duplicado se
    mesmo fornecedor+valor+data (mesma data exata) ja existe.
    """
    if chave_nfe:
        stmt = select(Transaction).where(Transaction.chave_nfe == chave_nfe)
        result = await session.exec(stmt)
        existente = result.first()
        if existente is not None:
            return existente

    stmt = select(Transaction).where(
        Transaction.fornecedor == fornecedor,
        Transaction.valor == valor,
        Transaction.data_competencia == data,
    )
    result = await session.exec(stmt)
    return result.first()


async def calcular_saldo(session: AsyncSession, *, ate: date | None = None) -> dict[str, Decimal]:
    """Saldo atual: tudo que esta PAGO, ate a data informada (default: hoje)."""
    ate = ate or date.today()

    stmt_entradas = select(func.coalesce(func.sum(Transaction.valor), 0)).where(
        Transaction.tipo == TipoTransacao.entrada,
        Transaction.status == StatusTransacao.pago,
        Transaction.data_pagamento <= ate,
    )
    stmt_saidas = select(func.coalesce(func.sum(Transaction.valor), 0)).where(
        Transaction.tipo == TipoTransacao.saida,
        Transaction.status == StatusTransacao.pago,
        Transaction.data_pagamento <= ate,
    )

    entradas_total = (await session.exec(stmt_entradas)).one()
    saidas_total = (await session.exec(stmt_saidas)).one()
    entradas_total = Decimal(entradas_total)
    saidas_total = Decimal(saidas_total)

    return {
        "saldo_atual": entradas_total - saidas_total,
        "entradas_total": entradas_total,
        "saidas_total": saidas_total,
    }


async def resumo_periodo(
    session: AsyncSession, *, inicio: date, fim: date
) -> dict:
    """Resumo por tipo e por categoria dentro de [inicio, fim] (data_competencia)."""
    stmt_entradas = select(func.coalesce(func.sum(Transaction.valor), 0)).where(
        Transaction.tipo == TipoTransacao.entrada,
        Transaction.data_competencia >= inicio,
        Transaction.data_competencia <= fim,
    )
    stmt_saidas = select(func.coalesce(func.sum(Transaction.valor), 0)).where(
        Transaction.tipo == TipoTransacao.saida,
        Transaction.data_competencia >= inicio,
        Transaction.data_competencia <= fim,
    )
    entradas = Decimal((await session.exec(stmt_entradas)).one())
    saidas = Decimal((await session.exec(stmt_saidas)).one())

    stmt_categoria = (
        select(
            Transaction.categoria_id,
            Category.nome,
            func.coalesce(func.sum(Transaction.valor), 0),
        )
        .join(Category, Category.id == Transaction.categoria_id, isouter=True)
        .where(
            Transaction.data_competencia >= inicio,
            Transaction.data_competencia <= fim,
        )
        .group_by(Transaction.categoria_id, Category.nome)
    )
    rows = (await session.exec(stmt_categoria)).all()
    por_categoria = [
        {
            "categoria_id": categoria_id,
            "categoria_nome": nome,
            "total": Decimal(total),
        }
        for categoria_id, nome, total in rows
    ]

    return {
        "entradas": entradas,
        "saidas": saidas,
        "resultado": entradas - saidas,
        "por_categoria": por_categoria,
    }
