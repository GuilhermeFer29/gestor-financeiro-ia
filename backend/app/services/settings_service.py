"""Servico de settings: leitura/escrita da config geral e checagem de allowlist whatsapp."""
from __future__ import annotations

from typing import Any

from sqlmodel.ext.asyncio.session import AsyncSession

from app.models.setting import Setting

CHAVE_GERAL = "geral"

DEFAULT_CONFIG: dict[str, Any] = {
    "whatsapp_numeros_autorizados": [],
    "horario_alertas": "08:00",
}


async def obter_config_geral(session: AsyncSession) -> dict[str, Any]:
    row = await session.get(Setting, CHAVE_GERAL)
    if row is None:
        return dict(DEFAULT_CONFIG)
    config = dict(DEFAULT_CONFIG)
    config.update(row.valor or {})
    return config


async def atualizar_config_geral(session: AsyncSession, *, novos_valores: dict[str, Any]) -> dict[str, Any]:
    row = await session.get(Setting, CHAVE_GERAL)
    if row is None:
        config = dict(DEFAULT_CONFIG)
        config.update(novos_valores)
        row = Setting(chave=CHAVE_GERAL, valor=config)
    else:
        config = dict(row.valor or {})
        config.update(novos_valores)
        row.valor = config
    session.add(row)
    await session.commit()
    await session.refresh(row)
    return row.valor


async def numero_autorizado(session: AsyncSession, numero: str) -> bool:
    """Allowlist de numeros do whatsapp. Lista vazia/nao configurada = sem restricao (permite)."""
    config = await obter_config_geral(session)
    numeros = config.get("whatsapp_numeros_autorizados") or []
    if not numeros:
        return True
    return numero in numeros
