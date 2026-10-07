"""AgentMessage: auditoria de mensagens trocadas com o agente de IA via WhatsApp."""
from datetime import datetime, timezone
from enum import Enum

from sqlmodel import Field, SQLModel


class Remetente(str, Enum):
    usuario = "usuario"
    agente = "agente"


class AgentMessage(SQLModel, table=True):
    __tablename__ = "agent_messages"

    id: int | None = Field(default=None, primary_key=True)
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc), index=True)
    remetente: Remetente
    conteudo: str
    transaction_id: int | None = Field(default=None, foreign_key="transactions.id")
