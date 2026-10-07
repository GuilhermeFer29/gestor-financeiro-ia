"""Schemas de Insight."""
from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.insight import TipoInsight


class InsightIn(BaseModel):
    titulo: str
    corpo: str
    tipo: TipoInsight
    acao_sugerida: str | None = None
    destaque: bool = False


class InsightsBatchRequest(BaseModel):
    lista: list[InsightIn]


class InsightRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    titulo: str
    corpo: str
    tipo: TipoInsight
    acao_sugerida: str | None
    destaque: bool
    criado_em: datetime
