"""Setting: configuracoes chave-valor (json) -- allowlist whatsapp, horarios de alerta etc."""
from sqlmodel import Field, SQLModel
from sqlalchemy import Column, JSON


class Setting(SQLModel, table=True):
    __tablename__ = "settings"

    chave: str = Field(primary_key=True)
    valor: dict = Field(default_factory=dict, sa_column=Column(JSON, nullable=False))
