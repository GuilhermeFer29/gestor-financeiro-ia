"""Jobs deterministicos: marcar_atrasados e gerar_lancamentos_recorrentes."""
from datetime import date
from decimal import Decimal

import pytest

from app.models.recurring_rule import RecurringRule
from app.models.transaction import OrigemTransacao, StatusTransacao, TipoTransacao, Transaction
from app.services.jobs import gerar_lancamentos_recorrentes, marcar_atrasados

pytestmark = pytest.mark.asyncio


async def test_marcar_atrasados_so_afeta_pendentes_com_vencimento_passado(session):
    hoje = date(2026, 6, 15)

    vencida = Transaction(
        tipo=TipoTransacao.saida, valor=Decimal("100.00"), data_competencia=date(2026, 6, 1),
        vencimento=date(2026, 6, 10), status=StatusTransacao.pendente, origem=OrigemTransacao.manual,
    )
    nao_vencida = Transaction(
        tipo=TipoTransacao.saida, valor=Decimal("200.00"), data_competencia=date(2026, 6, 1),
        vencimento=date(2026, 6, 20), status=StatusTransacao.pendente, origem=OrigemTransacao.manual,
    )
    ja_paga_mas_vencida = Transaction(
        tipo=TipoTransacao.saida, valor=Decimal("300.00"), data_competencia=date(2026, 6, 1),
        vencimento=date(2026, 6, 5), data_pagamento=date(2026, 6, 4), status=StatusTransacao.pago,
        origem=OrigemTransacao.manual,
    )
    sem_vencimento = Transaction(
        tipo=TipoTransacao.entrada, valor=Decimal("400.00"), data_competencia=date(2026, 6, 1),
        status=StatusTransacao.pendente, origem=OrigemTransacao.manual,
    )
    session.add_all([vencida, nao_vencida, ja_paga_mas_vencida, sem_vencimento])
    await session.commit()

    qtd = await marcar_atrasados(session, hoje=hoje)

    await session.refresh(vencida)
    await session.refresh(nao_vencida)
    await session.refresh(ja_paga_mas_vencida)
    await session.refresh(sem_vencimento)

    assert qtd == 1
    assert vencida.status == StatusTransacao.atrasado
    assert nao_vencida.status == StatusTransacao.pendente
    assert ja_paga_mas_vencida.status == StatusTransacao.pago
    assert sem_vencimento.status == StatusTransacao.pendente


async def test_marcar_atrasados_e_idempotente(session):
    hoje = date(2026, 6, 15)
    vencida = Transaction(
        tipo=TipoTransacao.saida, valor=Decimal("100.00"), data_competencia=date(2026, 6, 1),
        vencimento=date(2026, 6, 10), status=StatusTransacao.pendente, origem=OrigemTransacao.manual,
    )
    session.add(vencida)
    await session.commit()

    primeira = await marcar_atrasados(session, hoje=hoje)
    segunda = await marcar_atrasados(session, hoje=hoje)

    assert primeira == 1
    assert segunda == 0  # ja estava atrasado, nao e "pendente" mais -> nao processa de novo


async def test_gerar_recorrentes_cria_lancamento_no_dia_configurado(session):
    hoje = date(2026, 7, 5)
    regra = RecurringRule(
        descricao="Aluguel do escritorio", valor=Decimal("1500.00"), tipo=TipoTransacao.saida,
        dia_do_mes=5, ativo=True,
    )
    session.add(regra)
    await session.commit()

    criados = await gerar_lancamentos_recorrentes(session, hoje=hoje)

    assert len(criados) == 1
    assert criados[0].valor == Decimal("1500.00")
    assert criados[0].status == StatusTransacao.pendente
    assert criados[0].data_competencia == hoje


async def test_gerar_recorrentes_nao_duplica_no_mesmo_mes(session):
    hoje = date(2026, 7, 5)
    regra = RecurringRule(
        descricao="Aluguel do escritorio", valor=Decimal("1500.00"), tipo=TipoTransacao.saida,
        dia_do_mes=5, ativo=True,
    )
    session.add(regra)
    await session.commit()

    primeira_rodada = await gerar_lancamentos_recorrentes(session, hoje=hoje)
    segunda_rodada = await gerar_lancamentos_recorrentes(session, hoje=hoje)

    assert len(primeira_rodada) == 1
    assert len(segunda_rodada) == 0


async def test_gerar_recorrentes_ignora_regra_inativa(session):
    hoje = date(2026, 7, 5)
    regra = RecurringRule(
        descricao="Assinatura cancelada", valor=Decimal("99.00"), tipo=TipoTransacao.saida,
        dia_do_mes=5, ativo=False,
    )
    session.add(regra)
    await session.commit()

    criados = await gerar_lancamentos_recorrentes(session, hoje=hoje)
    assert criados == []


async def test_gerar_recorrentes_ignora_dia_do_mes_diferente(session):
    hoje = date(2026, 7, 5)
    regra = RecurringRule(
        descricao="Outra conta", valor=Decimal("50.00"), tipo=TipoTransacao.saida,
        dia_do_mes=20, ativo=True,
    )
    session.add(regra)
    await session.commit()

    criados = await gerar_lancamentos_recorrentes(session, hoje=hoje)
    assert criados == []
