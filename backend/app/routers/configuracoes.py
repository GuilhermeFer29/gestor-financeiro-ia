"""Configuracoes (/api/configuracoes) -- JWT de usuario."""
from fastapi import APIRouter, Depends
from sqlmodel.ext.asyncio.session import AsyncSession

from app.database import get_session
from app.deps import get_current_user
from app.schemas.setting import ConfiguracoesResponse
from app.services.settings_service import atualizar_config_geral, obter_config_geral

router = APIRouter(prefix="/api/configuracoes", tags=["configuracoes"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=ConfiguracoesResponse)
async def obter_configuracoes(session: AsyncSession = Depends(get_session)) -> ConfiguracoesResponse:
    config = await obter_config_geral(session)
    conhecidas = {"whatsapp_numeros_autorizados", "horario_alertas"}
    extra = {k: v for k, v in config.items() if k not in conhecidas}
    return ConfiguracoesResponse(
        whatsapp_numeros_autorizados=config.get("whatsapp_numeros_autorizados", []),
        horario_alertas=config.get("horario_alertas", "08:00"),
        extra=extra,
    )


@router.patch("", response_model=ConfiguracoesResponse)
async def atualizar_configuracoes(
    payload: dict, session: AsyncSession = Depends(get_session)
) -> ConfiguracoesResponse:
    config = await atualizar_config_geral(session, novos_valores=payload)
    conhecidas = {"whatsapp_numeros_autorizados", "horario_alertas"}
    extra = {k: v for k, v in config.items() if k not in conhecidas}
    return ConfiguracoesResponse(
        whatsapp_numeros_autorizados=config.get("whatsapp_numeros_autorizados", []),
        horario_alertas=config.get("horario_alertas", "08:00"),
        extra=extra,
    )
