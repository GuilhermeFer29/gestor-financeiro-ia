"""Modelos SQLModel (tabelas) do dominio financeiro."""
from app.models.transaction import Transaction, StatusTransacao, TipoTransacao, OrigemTransacao
from app.models.category import Category
from app.models.classification_rule import ClassificationRule
from app.models.attachment import Attachment
from app.models.recurring_rule import RecurringRule
from app.models.agent_message import AgentMessage, Remetente
from app.models.insight import Insight, TipoInsight
from app.models.user import User
from app.models.setting import Setting

__all__ = [
    "Transaction",
    "StatusTransacao",
    "TipoTransacao",
    "OrigemTransacao",
    "Category",
    "ClassificationRule",
    "Attachment",
    "RecurringRule",
    "AgentMessage",
    "Remetente",
    "Insight",
    "TipoInsight",
    "User",
    "Setting",
]
