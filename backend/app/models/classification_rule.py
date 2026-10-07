"""ClassificationRule: historico de correcoes usuario->categoria por fornecedor."""
from datetime import datetime, timezone

from sqlmodel import Field, SQLModel


class ClassificationRule(SQLModel, table=True):
    __tablename__ = "classification_rules"

    id: int | None = Field(default=None, primary_key=True)
    fornecedor: str = Field(index=True)
    categoria_id: int = Field(foreign_key="categories.id")
    criado_em: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    vezes_confirmado: int = Field(default=1)
