"""Transaction: lancamento financeiro (entrada ou saida)."""
from datetime import date, datetime, timezone
from decimal import Decimal
from enum import Enum

from sqlalchemy import Numeric
from sqlmodel import Field, SQLModel, Column


class TipoTransacao(str, Enum):
    entrada = "entrada"
    saida = "saida"


class StatusTransacao(str, Enum):
    pendente = "pendente"
    pago = "pago"
    atrasado = "atrasado"


class OrigemTransacao(str, Enum):
    whatsapp = "whatsapp"
    manual = "manual"


class Transaction(SQLModel, table=True):
    __tablename__ = "transactions"

    id: int | None = Field(default=None, primary_key=True)
    tipo: TipoTransacao = Field(index=True)
    valor: Decimal = Field(sa_column=Column(Numeric(14, 2), nullable=False))
    data_competencia: date = Field(index=True)
    data_pagamento: date | None = Field(default=None)
    vencimento: date | None = Field(default=None, index=True)
    status: StatusTransacao = Field(default=StatusTransacao.pendente, index=True)
    categoria_id: int | None = Field(default=None, foreign_key="categories.id")
    fornecedor: str | None = Field(default=None, index=True)
    descricao: str | None = Field(default=None)
    forma_pagamento: str | None = Field(default=None)
    origem: OrigemTransacao = Field(default=OrigemTransacao.manual)
    confianca: float | None = Field(default=None)
    arquivo_id: int | None = Field(default=None, foreign_key="attachments.id")
    chave_nfe: str | None = Field(default=None, unique=True, index=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
