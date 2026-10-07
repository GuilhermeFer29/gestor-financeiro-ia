"""Schemas de ClassificationRule (regras de classificacao fornecedor->categoria)."""
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ClassificationRuleRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    fornecedor: str
    categoria_id: int
    criado_em: datetime
    vezes_confirmado: int
