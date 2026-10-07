"""Attachment: arquivo anexado (foto de nota/recibo) salvo em disco."""
from datetime import datetime, timezone

from sqlmodel import Field, SQLModel


class Attachment(SQLModel, table=True):
    __tablename__ = "attachments"

    id: int | None = Field(default=None, primary_key=True)
    caminho_arquivo: str
    tipo_mime: str
    tamanho_bytes: int
    criado_em: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
