"""Deteccao de gasto fora do padrao e projecao de fluxo de caixa (analytics)."""
from datetime import date
from decimal import Decimal

import pytest

from app.models.category import Category
from app.models.recurring_rule import RecurringRule
from app.models.transaction import OrigemTransacao, StatusTransacao, TipoTransacao, Transaction
from app.services.analytics import detectar_gasto_fora_padrao, projecao_fluxo_caixa

pytestmark = pytest.mark.asyncio


async def test_sem_historico_suficiente_nao_marca_fora_padrao(session):
    categoria = Category(nome="Categoria Historico Curto", cor="#111", icone="a")
    session.add(categoria)
    await session.commit()
    await session.refresh(categoria)

    resultado = await detectar_gasto_fora_padrao(
        session, categoria_id=categoria.id, valor=Decimal("10000.00"), hoje=date(2026, 8, 1)
    )
    assert resultado["fora_padrao"] is False


async def test_valor_dentro_do_padrao_nao_e_marcado(session):
    categoria = Category(nome="Categoria Estavel", cor="#111", icone="a")
    session.add(categoria)
    await session.commit()
    await session.refresh(categoria)

    hoje = date(2026, 8, 30)
    valores_historicos = [Decimal("100.00"), Decimal("105.00"), Decimal("95.00"), Decimal("102.00"), Decimal("98.00")]
    for i, valor in enumerate(valores_historicos):
        t = Transaction(
            tipo=TipoTransacao.saida, valor=valor, data_competencia=date(2026, 8, i + 1),
            status=StatusTransacao.pago, categoria_id=categoria.id, origem=OrigemTransacao.manual,
        )
        session.add(t)
    await session.commit()

    resultado = await detectar_gasto_fora_padrao(session, categoria_id=categoria.id, valor=Decimal("103.00"), hoje=hoje)
    assert resultado["fora_padrao"] is False


async def test_valor_muito_acima_da_media_e_marcado_fora_padrao(session):
    categoria = Category(nome="Categoria Com Outlier", cor="#111", icone="a")
    session.add(categoria)
    await session.commit()
    await session.refresh(categoria)

    hoje = date(2026, 8, 30)
    valores_historicos = [Decimal("100.00"), Decimal("105.00"), Decimal("95.00"), Decimal("102.00"), Decimal("98.00")]
    for i, valor in enumerate(valores_historicos):
        t = Transaction(
            tipo=TipoTransacao.saida, valor=valor, data_competencia=date(2026, 8, i + 1),
            status=StatusTransacao.pago, categoria_id=categoria.id, origem=OrigemTransacao.manual,
        )
        session.add(t)
    await session.commit()

    # media ~100, desvio pequeno -> 5000 deve estourar media + 2*desvio
    resultado = await detectar_gasto_fora_padrao(session, categoria_id=categoria.id, valor=Decimal("5000.00"), hoje=hoje)
    assert resultado["fora_padrao"] is True
    assert resultado["media"] is not None
    assert resultado["limite"] is not None
    assert Decimal("5000.00") > resultado["limite"]


async def test_projecao_fluxo_caixa_inclui_recorrentes_no_dia_certo(session):
    hoje = date(2026, 9, 1)
    regra = RecurringRule(
        descricao="Assinatura SaaS", valor=Decimal("300.00"), tipo=TipoTransacao.saida,
        dia_do_mes=10, ativo=True,
    )
    session.add(regra)
    await session.commit()

    projecao = await projecao_fluxo_caixa(session, dias=30, hoje=hoje)

    assert len(projecao) == 30
    dia_10 = next(p for p in projecao if p["data"] == date(2026, 9, 10))
    dia_11 = next(p for p in projecao if p["data"] == date(2026, 9, 11))
    # no dia 10 o valor projetado deve ser menor que no dia 11 (desconta os 300 da recorrente)
    assert dia_10["valor_projetado"] < dia_11["valor_projetado"]


async def test_projecao_fluxo_caixa_usa_media_historica_quando_nao_ha_recorrente(session):
    hoje = date(2026, 9, 1)
    # historico: entradas de 1000 em 10 dias diferentes dos ultimos 90 dias
    for i in range(10):
        t = Transaction(
            tipo=TipoTransacao.entrada, valor=Decimal("1000.00"),
            data_competencia=date(2026, 8, i + 1), status=StatusTransacao.pago,
            origem=OrigemTransacao.manual,
        )
        session.add(t)
    await session.commit()

    projecao = await projecao_fluxo_caixa(session, dias=5, hoje=hoje)
    assert len(projecao) == 5
    # com entradas historicas e nenhuma saida, o valor projetado diario deve ser positivo
    assert all(p["valor_projetado"] > 0 for p in projecao)
    # acumulado deve ser estritamente crescente dia a dia
    acumulados = [p["acumulado"] for p in projecao]
    assert acumulados == sorted(acumulados)
