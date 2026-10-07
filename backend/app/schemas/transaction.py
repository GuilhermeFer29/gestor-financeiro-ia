"""Schemas de Transaction (lancamentos)."""
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict

from app.models.transaction import OrigemTransacao, StatusTransacao, TipoTransacao


class TransactionCreate(BaseModel):
    """Payload aceito em POST /service/lancamentos (vem do agente de IA).

    Nunca aceita id nem status -- status e sempre calculado pela API.
    """

    tipo: TipoTransacao
    valor: Decimal
    data_competencia: date
    data_pagamento: date | None = None
    vencimento: date | None = None
    categoria_id: int | None = None
    fornecedor: str | None = None
    descricao: str | None = None
    forma_pagamento: str | None = None
    origem: OrigemTransacao = OrigemTransacao.whatsapp
    confianca: float | None = None
    arquivo_id: int | None = None
    chave_nfe: str | None = None


class TransactionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    tipo: TipoTransacao
    valor: Decimal
    data_competencia: date
    data_pagamento: date | None
    vencimento: date | None
    status: StatusTransacao
    categoria_id: int | None
    fornecedor: str | None
    descricao: str | None
    forma_pagamento: str | None
    origem: OrigemTransacao
    confianca: float | None
    arquivo_id: int | None
    chave_nfe: str | None
    created_at: datetime
    updated_at: datetime


class TransactionUpdate(BaseModel):
    """Edicao inline pelo dashboard (PATCH). Status NAO e editavel diretamente aqui;

    so passa a 'pago' setando data_pagamento (regra de negocio no service).
    """

    tipo: TipoTransacao | None = None
    valor: Decimal | None = None
    data_competencia: date | None = None
    data_pagamento: date | None = None
    vencimento: date | None = None
    categoria_id: int | None = None
    fornecedor: str | None = None
    descricao: str | None = None
    forma_pagamento: str | None = None


class PaginatedTransactions(BaseModel):
    items: list[TransactionRead]
    total: int
    page: int
    page_size: int
