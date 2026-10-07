"""Insight: achados automaticos publicados pelo agente/jobs para o dashboard."""
from datetime import datetime, timezone
from enum import Enum

from sqlmodel import Field, SQLModel


class TipoInsight(str, Enum):
    alerta = "alerta"
    positivo = "positivo"
    sugestao = "sugestao"


class Insight(SQLModel, table=True):
    __tablename__ = "insights"

    id: int | None = Field(default=None, primary_key=True)
    titulo: str
    corpo: str
    tipo: TipoInsight
    acao_sugerida: str | None = Field(default=None)
    destaque: bool = Field(default=False)
    criado_em: datetime = Field(default_factory=lambda: datetime.now(timezone.utc), index=True)
