"""Endpoints do DASHBOARD (/api/transacoes) -- JWT de usuario."""
import csv
import io
from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.database import get_session
from app.deps import get_current_user
from app.models.transaction import OrigemTransacao, StatusTransacao, Transaction, TipoTransacao
from app.schemas.transaction import PaginatedTransactions, TransactionRead, TransactionUpdate
from app.services.transactions import calcular_status

router = APIRouter(prefix="/api/transacoes", tags=["transacoes"], dependencies=[Depends(get_current_user)])


def _aplicar_filtros(
    stmt,
    *,
    tipo: TipoTransacao | None,
    categoria_id: int | None,
    status_filtro: StatusTransacao | None,
    fornecedor: str | None,
    forma_pagamento: str | None,
    inicio: date | None,
    fim: date | None,
):
    if tipo is not None:
        stmt = stmt.where(Transaction.tipo == tipo)
    if categoria_id is not None:
        stmt = stmt.where(Transaction.categoria_id == categoria_id)
    if status_filtro is not None:
        stmt = stmt.where(Transaction.status == status_filtro)
    if fornecedor is not None:
        stmt = stmt.where(Transaction.fornecedor.ilike(f"%{fornecedor}%"))
    if forma_pagamento is not None:
        stmt = stmt.where(Transaction.forma_pagamento == forma_pagamento)
    if inicio is not None:
        stmt = stmt.where(Transaction.data_competencia >= inicio)
    if fim is not None:
        stmt = stmt.where(Transaction.data_competencia <= fim)
    return stmt


@router.get("", response_model=PaginatedTransactions)
async def listar_transacoes(
    tipo: TipoTransacao | None = None,
    categoria_id: int | None = None,
    status: StatusTransacao | None = None,
    fornecedor: str | None = None,
    forma_pagamento: str | None = None,
    inicio: date | None = None,
    fim: date | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=200),
    session: AsyncSession = Depends(get_session),
) -> PaginatedTransactions:
    base_stmt = select(Transaction)
    base_stmt = _aplicar_filtros(
        base_stmt,
        tipo=tipo,
        categoria_id=categoria_id,
        status_filtro=status,
        fornecedor=fornecedor,
        forma_pagamento=forma_pagamento,
        inicio=inicio,
        fim=fim,
    )

    count_stmt = select(func.count()).select_from(base_stmt.subquery())
    total = (await session.exec(count_stmt)).one()

    stmt = (
        base_stmt.order_by(Transaction.data_competencia.desc(), Transaction.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    itens = (await session.exec(stmt)).all()

    return PaginatedTransactions(
        items=[TransactionRead.model_validate(i) for i in itens],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/export.csv")
async def exportar_csv(
    tipo: TipoTransacao | None = None,
    categoria_id: int | None = None,
    status: StatusTransacao | None = None,
    fornecedor: str | None = None,
    forma_pagamento: str | None = None,
    inicio: date | None = None,
    fim: date | None = None,
    session: AsyncSession = Depends(get_session),
) -> StreamingResponse:
    stmt = select(Transaction)
    stmt = _aplicar_filtros(
        stmt,
        tipo=tipo,
        categoria_id=categoria_id,
        status_filtro=status,
        fornecedor=fornecedor,
        forma_pagamento=forma_pagamento,
        inicio=inicio,
        fim=fim,
    ).order_by(Transaction.data_competencia.desc())
    itens = (await session.exec(stmt)).all()

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        [
            "id", "tipo", "valor", "data_competencia", "data_pagamento", "vencimento",
            "status", "categoria_id", "fornecedor", "descricao", "forma_pagamento",
            "origem", "confianca", "chave_nfe",
        ]
    )
    for t in itens:
        writer.writerow(
            [
                t.id, t.tipo.value, t.valor, t.data_competencia, t.data_pagamento or "",
                t.vencimento or "", t.status.value, t.categoria_id or "", t.fornecedor or "",
                t.descricao or "", t.forma_pagamento or "", t.origem.value, t.confianca or "",
                t.chave_nfe or "",
            ]
        )

    buffer.seek(0)
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=transacoes.csv"},
    )


@router.patch("/{transacao_id}", response_model=TransactionRead)
async def editar_transacao(
    transacao_id: int, payload: TransactionUpdate, session: AsyncSession = Depends(get_session)
) -> Transaction:
    transacao = await session.get(Transaction, transacao_id)
    if transacao is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transacao nao encontrada")

    dados = payload.model_dump(exclude_unset=True)
    for campo, valor in dados.items():
        setattr(transacao, campo, valor)

    # status e sempre recalculado -- nunca aceito via payload externo.
    transacao.status = calcular_status(data_pagamento=transacao.data_pagamento, vencimento=transacao.vencimento)
    transacao.updated_at = datetime.now(timezone.utc)

    session.add(transacao)
    await session.commit()
    await session.refresh(transacao)
    return transacao


@router.delete("/{transacao_id}", status_code=status.HTTP_204_NO_CONTENT)
async def deletar_transacao(transacao_id: int, session: AsyncSession = Depends(get_session)) -> None:
    transacao = await session.get(Transaction, transacao_id)
    if transacao is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transacao nao encontrada")
    await session.delete(transacao)
    await session.commit()
