"""Servico de sugestao de categoria com base em classification_rules."""
from __future__ import annotations

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.models.category import Category
from app.models.classification_rule import ClassificationRule

CONFIANCA_BASE = 0.5
CONFIANCA_INCREMENTO = 0.1
CONFIANCA_MAXIMA = 0.98
CONFIANCA_SEM_MATCH = 0.3


async def sugerir_categoria(
    session: AsyncSession, *, fornecedor: str | None, descricao: str | None = None
) -> dict:
    """Busca em classification_rules por fornecedor exato.

    confianca cresce com vezes_confirmado: min(0.5 + 0.1*vezes_confirmado, 0.98).
    Sem match, retorna confianca baixa (0.3) com categoria_id None.
    """
    if fornecedor:
        stmt = select(ClassificationRule).where(ClassificationRule.fornecedor == fornecedor)
        regra = (await session.exec(stmt)).first()
        if regra is not None:
            categoria = await session.get(Category, regra.categoria_id)
            confianca = min(
                CONFIANCA_BASE + CONFIANCA_INCREMENTO * regra.vezes_confirmado,
                CONFIANCA_MAXIMA,
            )
            return {
                "categoria_id": regra.categoria_id,
                "categoria_nome": categoria.nome if categoria else None,
                "confianca": confianca,
            }

    return {"categoria_id": None, "categoria_nome": None, "confianca": CONFIANCA_SEM_MATCH}


async def registrar_correcao(
    session: AsyncSession, *, fornecedor: str, categoria_id: int
) -> ClassificationRule:
    """Cria ou atualiza classification_rules, incrementando vezes_confirmado."""
    stmt = select(ClassificationRule).where(ClassificationRule.fornecedor == fornecedor)
    regra = (await session.exec(stmt)).first()

    if regra is None:
        regra = ClassificationRule(fornecedor=fornecedor, categoria_id=categoria_id, vezes_confirmado=1)
        session.add(regra)
    else:
        regra.categoria_id = categoria_id
        regra.vezes_confirmado += 1
        session.add(regra)

    await session.commit()
    await session.refresh(regra)
    return regra
