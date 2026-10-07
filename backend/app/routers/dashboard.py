"""Resumo e graficos do dashboard (/api/dashboard/*) -- JWT de usuario."""
from datetime import date, timedelta
from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.database import get_session
from app.deps import get_current_user
from app.models.transaction import StatusTransacao, Transaction, TipoTransacao
from app.schemas.service import DashboardResumoResponse
from app.services.analytics import projecao_fluxo_caixa
from app.services.dashboard import (
    comparativo_mes_anterior,
    entradas_saidas_por_dia,
    evolucao_categoria,
    por_categoria,
    resolve_periodo,
    top_fornecedores,
)
from app.services.transactions import calcular_saldo, resumo_periodo

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"], dependencies=[Depends(get_current_user)])


@router.get("/resumo", response_model=DashboardResumoResponse)
async def dashboard_resumo(session: AsyncSession = Depends(get_session)) -> DashboardResumoResponse:
    hoje = date.today()
    saldo = await calcular_saldo(session)

    inicio_mes = hoje.replace(day=1)
    resumo = await resumo_periodo(session, inicio=inicio_mes, fim=hoje)

    limite_vencer = hoje + timedelta(days=7)
    stmt_a_pagar = select(func.coalesce(func.sum(Transaction.valor), 0)).where(
        Transaction.status == StatusTransacao.pendente,
        Transaction.tipo == TipoTransacao.saida,
        Transaction.vencimento.is_not(None),
        Transaction.vencimento <= limite_vencer,
    )
    a_pagar_7d = Decimal((await session.exec(stmt_a_pagar)).one())

    stmt_atrasado_valor = select(func.coalesce(func.sum(Transaction.valor), 0)).where(
        Transaction.status == StatusTransacao.atrasado
    )
    atrasado_valor = Decimal((await session.exec(stmt_atrasado_valor)).one())

    stmt_atrasado_qtd = select(func.count()).where(Transaction.status == StatusTransacao.atrasado)
    atrasado_qtd = (await session.exec(stmt_atrasado_qtd)).one()

    stmt_a_receber = select(func.coalesce(func.sum(Transaction.valor), 0)).where(
        Transaction.status == StatusTransacao.pendente,
        Transaction.tipo == TipoTransacao.entrada,
    )
    a_receber = Decimal((await session.exec(stmt_a_receber)).one())

    return DashboardResumoResponse(
        saldo_atual=saldo["saldo_atual"],
        entradas=resumo["entradas"],
        saidas=resumo["saidas"],
        resultado_periodo=resumo["resultado"],
        a_pagar_7d=a_pagar_7d,
        atrasado_valor=atrasado_valor,
        atrasado_qtd=atrasado_qtd,
        a_receber=a_receber,
    )


@router.get("/graficos/entradas-saidas")
async def grafico_entradas_saidas(periodo: str | None = None, session: AsyncSession = Depends(get_session)):
    inicio, fim = resolve_periodo(periodo)
    return await entradas_saidas_por_dia(session, inicio=inicio, fim=fim)


@router.get("/graficos/fluxo-caixa")
async def grafico_fluxo_caixa(periodo: str | None = None, session: AsyncSession = Depends(get_session)):
    """Acumulado historico do periodo + projecao de 30 dias, como UMA serie continua.

    Contrato (consumido pelo Recharts no dashboard): LISTA de
    {data, acumulado, projetado}, com os pontos realizados (projetado=False)
    antes dos projetados (projetado=True). Nao devolver objeto agrupado aqui --
    o grafico faz .findIndex no retorno e quebra com um dict.
    """
    inicio, fim = resolve_periodo(periodo)
    historico = await entradas_saidas_por_dia(session, inicio=inicio, fim=fim)

    serie: list[dict] = []
    acumulado = Decimal("0")
    for item in historico:
        acumulado += item["entradas"] - item["saidas"]
        # entradas_saidas_por_dia devolve a chave como 'periodo'; aqui o contrato
        # do grafico de linha e 'data' (eixo X formatado como data).
        serie.append({"data": item["periodo"], "acumulado": acumulado, "projetado": False})

    projecao = await projecao_fluxo_caixa(session, dias=30)
    # encadeia a projecao a partir do acumulado historico ja calculado
    acumulado_base = acumulado
    for item in projecao:
        acumulado_base += item["valor_projetado"]
        serie.append({"data": item["data"], "acumulado": acumulado_base, "projetado": True})

    return serie


@router.get("/graficos/por-categoria")
async def grafico_por_categoria(periodo: str | None = None, session: AsyncSession = Depends(get_session)):
    inicio, fim = resolve_periodo(periodo)
    return await por_categoria(session, inicio=inicio, fim=fim)


@router.get("/graficos/evolucao-categoria")
async def grafico_evolucao_categoria(periodo: str | None = None, session: AsyncSession = Depends(get_session)):
    """Contrato: formato WIDE -- uma linha por periodo, uma chave por categoria.

        [{"periodo": "2026-10", "Transporte": 150.0, "Alimentacao": 80.0}]

    O grafico de barras empilhadas faz Object.keys(linha) e cria uma barra para
    cada chave != 'periodo'. Devolver o formato longo (uma linha por
    categoria/mes) faria aparecerem barras chamadas 'categoria_id' e 'total'.
    """
    inicio, fim = resolve_periodo(periodo)
    linhas = await evolucao_categoria(session, inicio=inicio, fim=fim)

    por_periodo: dict[str, dict] = {}
    for linha in linhas:
        chave = linha["mes"].strftime("%Y-%m")
        bucket = por_periodo.setdefault(chave, {"periodo": chave})
        nome = linha["categoria_nome"] or "Sem categoria"
        bucket[nome] = bucket.get(nome, Decimal("0")) + linha["total"]

    return [por_periodo[k] for k in sorted(por_periodo)]


@router.get("/graficos/top-fornecedores")
async def grafico_top_fornecedores(periodo: str | None = None, session: AsyncSession = Depends(get_session)):
    inicio, fim = resolve_periodo(periodo)
    return await top_fornecedores(session, inicio=inicio, fim=fim)


@router.get("/graficos/comparativo-mes-anterior")
async def grafico_comparativo_mes_anterior(session: AsyncSession = Depends(get_session)):
    """Contrato: LISTA de {metrica, mes_atual, mes_anterior} -- uma linha por metrica.

    O grafico de barras usa `metrica` como eixo X e as duas chaves como series;
    um dict {mes_atual, mes_anterior} deixaria o grafico silenciosamente vazio.
    """
    totais = await comparativo_mes_anterior(session)
    return [
        {
            "metrica": metrica,
            "mes_atual": totais["mes_atual"][metrica],
            "mes_anterior": totais["mes_anterior"][metrica],
        }
        for metrica in ("entradas", "saidas", "resultado")
    ]
