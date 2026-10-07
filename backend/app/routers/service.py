"""Endpoints de SERVICO (/service/*) -- usados pelo servidor MCP / agente de IA.

Autenticados SOMENTE pelo SERVICE_TOKEN estatico (dependency require_service_token),
nunca por JWT de usuario.
"""
from datetime import date, timedelta

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.database import get_session
from app.deps import require_service_token
from app.models.attachment import Attachment
from app.models.transaction import OrigemTransacao, StatusTransacao, Transaction
from app.schemas.insight import InsightsBatchRequest
from app.schemas.service import (
    AttachmentUploadResponse,
    CorrecaoRequest,
    DesfazerUltimoResponse,
    DuplicidadeResponse,
    OkResponse,
    ResumoPeriodoResponse,
    SaldoResponse,
    SugestaoCategoriaResponse,
)
from app.schemas.transaction import TransactionCreate, TransactionRead
from app.services.attachments import construir_attachment, salvar_anexo_em_disco
from app.services.classification import registrar_correcao, sugerir_categoria
from app.services.transactions import calcular_saldo, calcular_status, checar_duplicidade, resumo_periodo
from app.models.insight import Insight

router = APIRouter(prefix="/service", tags=["service"], dependencies=[Depends(require_service_token)])


@router.post("/lancamentos", response_model=TransactionRead, status_code=status.HTTP_201_CREATED)
async def criar_lancamento(payload: TransactionCreate, session: AsyncSession = Depends(get_session)) -> Transaction:
    status_calculado = calcular_status(data_pagamento=payload.data_pagamento, vencimento=payload.vencimento)

    transacao = Transaction(
        **payload.model_dump(),
        status=status_calculado,
    )
    session.add(transacao)
    await session.commit()
    await session.refresh(transacao)
    return transacao


@router.get("/lancamentos/duplicidade", response_model=DuplicidadeResponse)
async def checar_duplicidade_endpoint(
    valor: float,
    data: date,
    fornecedor: str | None = None,
    chave_nfe: str | None = None,
    session: AsyncSession = Depends(get_session),
) -> DuplicidadeResponse:
    from decimal import Decimal

    existente = await checar_duplicidade(
        session, valor=Decimal(str(valor)), fornecedor=fornecedor, data=data, chave_nfe=chave_nfe
    )
    if existente is None:
        return DuplicidadeResponse(duplicado=False, lancamento_id=None)
    return DuplicidadeResponse(duplicado=True, lancamento_id=existente.id)


@router.get("/categorias/sugestao", response_model=SugestaoCategoriaResponse)
async def sugerir_categoria_endpoint(
    fornecedor: str | None = None,
    descricao: str | None = None,
    session: AsyncSession = Depends(get_session),
) -> SugestaoCategoriaResponse:
    resultado = await sugerir_categoria(session, fornecedor=fornecedor, descricao=descricao)
    return SugestaoCategoriaResponse(**resultado)


@router.post("/regras/correcao", response_model=OkResponse)
async def registrar_correcao_endpoint(
    payload: CorrecaoRequest, session: AsyncSession = Depends(get_session)
) -> OkResponse:
    await registrar_correcao(session, fornecedor=payload.fornecedor, categoria_id=payload.categoria_id)
    return OkResponse(ok=True)


@router.post("/anexos", response_model=AttachmentUploadResponse, status_code=status.HTTP_201_CREATED)
async def salvar_anexo_endpoint(
    file: UploadFile = File(...), session: AsyncSession = Depends(get_session)
) -> AttachmentUploadResponse:
    conteudo = await file.read()
    caminho, tamanho = await salvar_anexo_em_disco(
        nome_original=file.filename or "arquivo", conteudo=conteudo, tipo_mime=file.content_type or "application/octet-stream"
    )
    anexo = construir_attachment(caminho_arquivo=caminho, tipo_mime=file.content_type or "application/octet-stream", tamanho_bytes=tamanho)
    session.add(anexo)
    await session.commit()
    await session.refresh(anexo)
    return AttachmentUploadResponse(arquivo_id=anexo.id, caminho=anexo.caminho_arquivo)


@router.get("/saldo", response_model=SaldoResponse)
async def consultar_saldo_endpoint(session: AsyncSession = Depends(get_session)) -> SaldoResponse:
    resultado = await calcular_saldo(session)
    return SaldoResponse(**resultado)


@router.get("/resumo", response_model=ResumoPeriodoResponse)
async def resumo_periodo_endpoint(
    inicio: date, fim: date, session: AsyncSession = Depends(get_session)
) -> ResumoPeriodoResponse:
    resultado = await resumo_periodo(session, inicio=inicio, fim=fim)
    return ResumoPeriodoResponse(**resultado)


@router.get("/contas-a-vencer", response_model=list[TransactionRead])
async def contas_a_vencer_endpoint(
    dias: int = 7, session: AsyncSession = Depends(get_session)
) -> list[Transaction]:
    hoje = date.today()
    limite = hoje + timedelta(days=dias)
    stmt = select(Transaction).where(
        Transaction.status == StatusTransacao.pendente,
        Transaction.vencimento.is_not(None),
        Transaction.vencimento <= limite,
    ).order_by(Transaction.vencimento.asc())
    resultado = (await session.exec(stmt)).all()
    return list(resultado)


@router.get("/contas-atrasadas", response_model=list[TransactionRead])
async def contas_atrasadas_endpoint(session: AsyncSession = Depends(get_session)) -> list[Transaction]:
    stmt = select(Transaction).where(Transaction.status == StatusTransacao.atrasado).order_by(Transaction.vencimento.asc())
    resultado = (await session.exec(stmt)).all()
    return list(resultado)


@router.get("/ultimos-lancamentos", response_model=list[TransactionRead])
async def ultimos_lancamentos_endpoint(
    n: int = 10, session: AsyncSession = Depends(get_session)
) -> list[Transaction]:
    stmt = select(Transaction).order_by(Transaction.created_at.desc()).limit(n)
    resultado = (await session.exec(stmt)).all()
    return list(resultado)


@router.post("/desfazer-ultimo", response_model=DesfazerUltimoResponse)
async def desfazer_ultimo_endpoint(session: AsyncSession = Depends(get_session)) -> DesfazerUltimoResponse:
    stmt = (
        select(Transaction)
        .where(Transaction.origem == OrigemTransacao.whatsapp)
        .order_by(Transaction.created_at.desc())
        .limit(1)
    )
    ultima = (await session.exec(stmt)).first()
    if ultima is None:
        return DesfazerUltimoResponse(ok=False, lancamento_removido=None)

    removido_id = ultima.id
    await session.delete(ultima)
    await session.commit()
    return DesfazerUltimoResponse(ok=True, lancamento_removido=removido_id)


@router.post("/insights", response_model=OkResponse)
async def publicar_insights_endpoint(
    payload: InsightsBatchRequest, session: AsyncSession = Depends(get_session)
) -> OkResponse:
    for item in payload.lista:
        insight = Insight(**item.model_dump())
        session.add(insight)
    await session.commit()
    return OkResponse(ok=True)
