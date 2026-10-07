"""RecurringRule: regra para geracao automatica de lancamentos recorrentes."""
from decimal import Decimal

from sqlalchemy import Numeric
from sqlmodel import Field, SQLModel, Column

from app.models.transaction import TipoTransacao


class RecurringRule(SQLModel, table=True):
    __tablename__ = "recurring_rules"

    id: int | None = Field(default=None, primary_key=True)
    descricao: str
    valor: Decimal = Field(sa_column=Column(Numeric(14, 2), nullable=False))
    tipo: TipoTransacao
    categoria_id: int | None = Field(default=None, foreign_key="categories.id")
    dia_do_mes: int
    ativo: bool = Field(default=True)
