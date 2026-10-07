"""Schemas de Settings (configuracoes chave-valor)."""
from typing import Any

from pydantic import BaseModel


class SettingRead(BaseModel):
    chave: str
    valor: Any


class SettingUpdate(BaseModel):
    valor: Any


class ConfiguracoesResponse(BaseModel):
    """Visao agregada e tipada das configuracoes mais usadas pelo dashboard."""

    whatsapp_numeros_autorizados: list[str] = []
    horario_alertas: str = "08:00"
    extra: dict[str, Any] = {}
