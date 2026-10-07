"""Schemas diversos usados pelos endpoints /service/* e /api/dashboard/*."""
from datetime import date
from decimal import Decimal

from pydantic import BaseModel


class DuplicidadeResponse(BaseModel):
    duplicado: bool
    lancamento_id: int | None = None


class SugestaoCategoriaResponse(BaseModel):
    categoria_id: int | None
    categoria_nome: str | None
    confianca: float


class CorrecaoRequest(BaseModel):
    fornecedor: str
    categoria_id: int


class OkResponse(BaseModel):
    ok: bool = True


class SaldoResponse(BaseModel):
    saldo_atual: Decimal
    entradas_total: Decimal
    saidas_total: Decimal


class ResumoPorCategoria(BaseModel):
    categoria_id: int | None
    categoria_nome: str | None
    total: Decimal


class ResumoPeriodoResponse(BaseModel):
    entradas: Decimal
    saidas: Decimal
    resultado: Decimal
    por_categoria: list[ResumoPorCategoria]


class DesfazerUltimoResponse(BaseModel):
    ok: bool
    lancamento_removido: int | None


class AttachmentUploadResponse(BaseModel):
    arquivo_id: int
    caminho: str


class DashboardResumoResponse(BaseModel):
    saldo_atual: Decimal
    entradas: Decimal
    saidas: Decimal
    resultado_periodo: Decimal
    a_pagar_7d: Decimal
    atrasado_valor: Decimal
    atrasado_qtd: int
    a_receber: Decimal
