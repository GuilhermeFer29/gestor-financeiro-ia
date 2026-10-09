"""Agregacoes para os graficos do dashboard (/api/dashboard/graficos/*)."""
from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy import func, literal
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.models.category import Category
from app.models.transaction import StatusTransacao, Transaction, TipoTransacao


def _ultimo_dia_do_mes(d: date) -> date:
    """Ultimo dia do mes de `d`, sem depender de calendar.monthrange."""
    primeiro_do_proximo = (d.replace(day=28) + timedelta(days=4)).replace(day=1)
    return primeiro_do_proximo - timedelta(days=1)


def resolve_periodo(periodo: str | None, hoje: date | None = None) -> tuple[date, date]:
    """Resolve a string `periodo` em (inicio, fim).

    Formatos aceitos: "Nd" (N dias atras ate hoje, ex "30d"), "Nm" (N meses,
    aproximados em blocos de 30 dias), "mes_atual", "ano_atual", ou
    "YYYY-MM-DD,YYYY-MM-DD" (intervalo explicito). Default: "30d".

    IMPORTANTE: "mes_atual" e "ano_atual" vao ate o FIM do periodo, nao ate
    hoje. Lancamento com data_competencia no futuro do mes corrente (salario
    do dia 10 visto no dia 9) precisa entrar no total -- senao o card do
    dashboard diverge da tabela de lancamentos, que mostra o mes inteiro.
    As janelas moveis ("30d", "90d") continuam terminando hoje, de proposito.
    """
    hoje = hoje or date.today()
    periodo = (periodo or "30d").strip().lower()

    if periodo == "mes_atual":
        return hoje.replace(day=1), _ultimo_dia_do_mes(hoje)
    if periodo == "ano_atual":
        return hoje.replace(month=1, day=1), hoje.replace(month=12, day=31)
    if "," in periodo:
        ini_s, fim_s = periodo.split(",", 1)
        return date.fromisoformat(ini_s.strip()), date.fromisoformat(fim_s.strip())
    if periodo.endswith("d") and periodo[:-1].isdigit():
        return hoje - timedelta(days=int(periodo[:-1])), hoje
    if periodo.endswith("m") and periodo[:-1].isdigit():
        return hoje - timedelta(days=30 * int(periodo[:-1])), hoje

    return hoje - timedelta(days=30), hoje


async def entradas_saidas_por_dia(session: AsyncSession, *, inicio: date, fim: date) -> list[dict]:
    stmt = (
        select(
            Transaction.data_competencia,
            Transaction.tipo,
            func.coalesce(func.sum(Transaction.valor), 0),
        )
        .where(Transaction.data_competencia >= inicio, Transaction.data_competencia <= fim)
        .group_by(Transaction.data_competencia, Transaction.tipo)
        .order_by(Transaction.data_competencia.asc())
    )
    rows = (await session.exec(stmt)).all()

    por_dia: dict[date, dict[str, Decimal]] = {}
    for dia, tipo, total in rows:
        bucket = por_dia.setdefault(dia, {"entradas": Decimal("0"), "saidas": Decimal("0")})
        chave = "entradas" if tipo == TipoTransacao.entrada else "saidas"
        bucket[chave] += Decimal(total)

    return [
        {"periodo": dia, "entradas": valores["entradas"], "saidas": valores["saidas"]}
        for dia, valores in sorted(por_dia.items())
    ]


async def por_categoria(session: AsyncSession, *, inicio: date, fim: date) -> list[dict]:
    stmt = (
        select(
            Transaction.categoria_id,
            Category.nome,
            Category.cor,
            func.coalesce(func.sum(Transaction.valor), 0),
        )
        .join(Category, Category.id == Transaction.categoria_id, isouter=True)
        .where(
            Transaction.tipo == TipoTransacao.saida,
            Transaction.data_competencia >= inicio,
            Transaction.data_competencia <= fim,
        )
        .group_by(Transaction.categoria_id, Category.nome, Category.cor)
        .order_by(func.sum(Transaction.valor).desc())
    )
    rows = (await session.exec(stmt)).all()
    # 'cor' alimenta o <Cell fill> do grafico de pizza -- sem ela o dashboard
    # cai numa paleta generica e ignora a cor configurada na categoria.
    return [
        {"categoria_id": categoria_id, "categoria_nome": nome, "cor": cor, "total": Decimal(total)}
        for categoria_id, nome, cor, total in rows
    ]


async def evolucao_categoria(session: AsyncSession, *, inicio: date, fim: date) -> list[dict]:
    """Evolucao mensal de gasto por categoria dentro do periodo."""
    # IMPORTANTE: a expressao date_trunc precisa ser UMA unica instancia reusada
    # no SELECT, no GROUP BY e no ORDER BY. Chamar func.date_trunc("month", ...)
    # tres vezes gera tres bind params distintos ($1, $6, $7) e o Postgres nao
    # reconhece date_trunc($1, col) e date_trunc($6, col) como a mesma expressao
    # -> "column must appear in the GROUP BY clause". Literal evita o bind param.
    mes = func.date_trunc(literal("month"), Transaction.data_competencia)
    stmt = (
        select(
            Transaction.categoria_id,
            Category.nome,
            mes,
            func.coalesce(func.sum(Transaction.valor), 0),
        )
        .join(Category, Category.id == Transaction.categoria_id, isouter=True)
        .where(
            Transaction.tipo == TipoTransacao.saida,
            Transaction.data_competencia >= inicio,
            Transaction.data_competencia <= fim,
        )
        .group_by(Transaction.categoria_id, Category.nome, mes)
        .order_by(mes.asc())
    )
    rows = (await session.exec(stmt)).all()
    return [
        {
            "categoria_id": categoria_id,
            "categoria_nome": nome,
            "mes": mes.date() if hasattr(mes, "date") else mes,
            "total": Decimal(total),
        }
        for categoria_id, nome, mes, total in rows
    ]


async def top_fornecedores(session: AsyncSession, *, inicio: date, fim: date, limite: int = 10) -> list[dict]:
    stmt = (
        select(Transaction.fornecedor, func.coalesce(func.sum(Transaction.valor), 0))
        .where(
            Transaction.tipo == TipoTransacao.saida,
            Transaction.fornecedor.is_not(None),
            Transaction.data_competencia >= inicio,
            Transaction.data_competencia <= fim,
        )
        .group_by(Transaction.fornecedor)
        .order_by(func.sum(Transaction.valor).desc())
        .limit(limite)
    )
    rows = (await session.exec(stmt)).all()
    return [{"fornecedor": fornecedor, "total": Decimal(total)} for fornecedor, total in rows]


async def comparativo_mes_anterior(session: AsyncSession, *, hoje: date | None = None) -> dict:
    hoje = hoje or date.today()
    inicio_mes_atual = hoje.replace(day=1)

    ultimo_dia_mes_anterior = inicio_mes_atual - timedelta(days=1)
    inicio_mes_anterior = ultimo_dia_mes_anterior.replace(day=1)

    async def _totais(inicio: date, fim: date) -> dict[str, Decimal]:
        stmt_e = select(func.coalesce(func.sum(Transaction.valor), 0)).where(
            Transaction.tipo == TipoTransacao.entrada,
            Transaction.data_competencia >= inicio,
            Transaction.data_competencia <= fim,
        )
        stmt_s = select(func.coalesce(func.sum(Transaction.valor), 0)).where(
            Transaction.tipo == TipoTransacao.saida,
            Transaction.data_competencia >= inicio,
            Transaction.data_competencia <= fim,
        )
        entradas = Decimal((await session.exec(stmt_e)).one())
        saidas = Decimal((await session.exec(stmt_s)).one())
        return {"entradas": entradas, "saidas": saidas, "resultado": entradas - saidas}

    atual = await _totais(inicio_mes_atual, hoje)
    anterior = await _totais(inicio_mes_anterior, ultimo_dia_mes_anterior)

    return {"mes_atual": atual, "mes_anterior": anterior}
