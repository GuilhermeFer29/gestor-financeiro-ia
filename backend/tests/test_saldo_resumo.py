"""somatorios (saldo, resumo_periodo) batem matematicamente com dados conhecidos (criterio de aceite)."""
from datetime import date
from decimal import Decimal

import pytest

from app.models.category import Category
from app.models.transaction import OrigemTransacao, StatusTransacao, TipoTransacao, Transaction
from app.services.transactions import calcular_saldo, resumo_periodo

pytestmark = pytest.mark.asyncio


async def _add(session, **kwargs):
    defaults = dict(origem=OrigemTransacao.manual)
    defaults.update(kwargs)
    t = Transaction(**defaults)
    session.add(t)
    return t


async def test_saldo_considera_somente_transacoes_pagas(session):
    hoje = date(2026, 5, 15)
    await _add(
        session, tipo=TipoTransacao.entrada, valor=Decimal("1000.00"), data_competencia=hoje,
        data_pagamento=hoje, status=StatusTransacao.pago,
    )
    await _add(
        session, tipo=TipoTransacao.saida, valor=Decimal("300.00"), data_competencia=hoje,
        data_pagamento=hoje, status=StatusTransacao.pago,
    )
    # pendente nao deve contar no saldo
    await _add(
        session, tipo=TipoTransacao.entrada, valor=Decimal("5000.00"), data_competencia=hoje,
        status=StatusTransacao.pendente,
    )
    await session.commit()

    resultado = await calcular_saldo(session, ate=hoje)

    assert resultado["entradas_total"] == Decimal("1000.00")
    assert resultado["saidas_total"] == Decimal("300.00")
    assert resultado["saldo_atual"] == Decimal("700.00")


async def test_saldo_ignora_pagamentos_futuros_a_data_de_corte(session):
    passado = date(2026, 1, 1)
    futuro = date(2026, 12, 31)
    await _add(
        session, tipo=TipoTransacao.entrada, valor=Decimal("200.00"), data_competencia=passado,
        data_pagamento=passado, status=StatusTransacao.pago,
    )
    await _add(
        session, tipo=TipoTransacao.entrada, valor=Decimal("999.00"), data_competencia=futuro,
        data_pagamento=futuro, status=StatusTransacao.pago,
    )
    await session.commit()

    resultado = await calcular_saldo(session, ate=date(2026, 6, 1))
    assert resultado["entradas_total"] == Decimal("200.00")


async def test_resumo_periodo_soma_por_tipo_e_por_categoria(session):
    cat_vendas = Category(nome="Vendas Teste", cor="#111", icone="a")
    cat_fornecedor = Category(nome="Fornecedores Teste", cor="#222", icone="b")
    session.add(cat_vendas)
    session.add(cat_fornecedor)
    await session.commit()
    await session.refresh(cat_vendas)
    await session.refresh(cat_fornecedor)

    inicio = date(2026, 4, 1)
    fim = date(2026, 4, 30)
    meio = date(2026, 4, 15)

    await _add(
        session, tipo=TipoTransacao.entrada, valor=Decimal("3000.00"), data_competencia=meio,
        status=StatusTransacao.pendente, categoria_id=cat_vendas.id,
    )
    await _add(
        session, tipo=TipoTransacao.saida, valor=Decimal("1200.50"), data_competencia=meio,
        status=StatusTransacao.pendente, categoria_id=cat_fornecedor.id,
    )
    await _add(
        session, tipo=TipoTransacao.saida, valor=Decimal("500.00"), data_competencia=meio,
        status=StatusTransacao.pendente, categoria_id=cat_fornecedor.id,
    )
    # fora do periodo -- nao deve entrar na soma
    await _add(
        session, tipo=TipoTransacao.saida, valor=Decimal("99999.00"), data_competencia=date(2026, 1, 1),
        status=StatusTransacao.pendente, categoria_id=cat_fornecedor.id,
    )
    await session.commit()

    resultado = await resumo_periodo(session, inicio=inicio, fim=fim)

    assert resultado["entradas"] == Decimal("3000.00")
    assert resultado["saidas"] == Decimal("1700.50")
    assert resultado["resultado"] == Decimal("1299.50")

    por_cat = {item["categoria_id"]: item["total"] for item in resultado["por_categoria"]}
    assert por_cat[cat_fornecedor.id] == Decimal("1700.50")
    assert por_cat[cat_vendas.id] == Decimal("3000.00")
