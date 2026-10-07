"""Schemas de RecurringRule."""
from decimal import Decimal

from pydantic import BaseModel, ConfigDict

from app.models.transaction import TipoTransacao


class RecurringRuleCreate(BaseModel):
    descricao: str
    valor: Decimal
    tipo: TipoTransacao
    categoria_id: int | None = None
    dia_do_mes: int
    ativo: bool = True


class RecurringRuleUpdate(BaseModel):
    descricao: str | None = None
    valor: Decimal | None = None
    tipo: TipoTransacao | None = None
    categoria_id: int | None = None
    dia_do_mes: int | None = None
    ativo: bool | None = None


class RecurringRuleRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    descricao: str
    valor: Decimal
    tipo: TipoTransacao
    categoria_id: int | None
    dia_do_mes: int
    ativo: bool
