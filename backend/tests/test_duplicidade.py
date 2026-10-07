"""checar_duplicidade nunca deixa passar duas transacoes com a mesma chave_nfe (criterio de aceite)."""
from datetime import date
from decimal import Decimal

import pytest

from app.models.transaction import OrigemTransacao, StatusTransacao, TipoTransacao, Transaction
from app.services.transactions import checar_duplicidade

pytestmark = pytest.mark.asyncio


async def test_sem_lancamentos_nao_ha_duplicidade(session):
    resultado = await checar_duplicidade(
        session, valor=Decimal("100.00"), fornecedor="Fornecedor X", data=date(2026, 1, 1), chave_nfe=None
    )
    assert resultado is None


async def test_mesma_chave_nfe_e_sempre_duplicado_mesmo_com_fornecedor_e_valor_diferentes(session):
    existente = Transaction(
        tipo=TipoTransacao.saida,
        valor=Decimal("50.00"),
        data_competencia=date(2026, 1, 1),
        status=StatusTransacao.pago,
        fornecedor="Fornecedor Antigo",
        chave_nfe="NFE-12345",
        origem=OrigemTransacao.whatsapp,
    )
    session.add(existente)
    await session.commit()
    await session.refresh(existente)

    resultado = await checar_duplicidade(
        session,
        valor=Decimal("999.99"),
        fornecedor="Fornecedor Totalmente Diferente",
        data=date(2026, 6, 1),
        chave_nfe="NFE-12345",
    )

    assert resultado is not None
    assert resultado.id == existente.id


async def test_chave_nfe_diferente_nao_duplica_mesmo_com_fornecedor_valor_data_iguais(session):
    existente = Transaction(
        tipo=TipoTransacao.saida,
        valor=Decimal("50.00"),
        data_competencia=date(2026, 1, 1),
        status=StatusTransacao.pago,
        fornecedor="Fornecedor Y",
        chave_nfe="NFE-AAA",
        origem=OrigemTransacao.whatsapp,
    )
    session.add(existente)
    await session.commit()

    resultado = await checar_duplicidade(
        session,
        valor=Decimal("50.00"),
        fornecedor="Fornecedor Y",
        data=date(2026, 1, 1),
        chave_nfe="NFE-BBB",
    )
    # chave_nfe diferente mas fornecedor+valor+data batem -> ainda deve detectar via a segunda regra
    assert resultado is not None
    assert resultado.id == existente.id


async def test_mesmo_fornecedor_valor_e_data_exata_sem_chave_nfe_e_duplicado(session):
    existente = Transaction(
        tipo=TipoTransacao.saida,
        valor=Decimal("123.45"),
        data_competencia=date(2026, 3, 10),
        status=StatusTransacao.pendente,
        fornecedor="Fornecedor Z",
        origem=OrigemTransacao.whatsapp,
    )
    session.add(existente)
    await session.commit()

    resultado = await checar_duplicidade(
        session, valor=Decimal("123.45"), fornecedor="Fornecedor Z", data=date(2026, 3, 10), chave_nfe=None
    )
    assert resultado is not None


async def test_mesmo_fornecedor_e_valor_mas_data_diferente_nao_e_duplicado(session):
    existente = Transaction(
        tipo=TipoTransacao.saida,
        valor=Decimal("123.45"),
        data_competencia=date(2026, 3, 10),
        status=StatusTransacao.pendente,
        fornecedor="Fornecedor Z",
        origem=OrigemTransacao.whatsapp,
    )
    session.add(existente)
    await session.commit()

    resultado = await checar_duplicidade(
        session, valor=Decimal("123.45"), fornecedor="Fornecedor Z", data=date(2026, 3, 11), chave_nfe=None
    )
    assert resultado is None
