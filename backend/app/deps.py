"""Dependencies de autenticacao: JWT de usuario (dashboard) vs SERVICE_TOKEN (agente/MCP).

Regra de contrato, critica:
- /service/* SO aceita o SERVICE_TOKEN estatico (header Authorization: Bearer <SERVICE_TOKEN>).
  JWT de usuario deve ser rejeitado (401/403) mesmo que seja valido.
- /api/* SO aceita JWT de usuario valido. SERVICE_TOKEN deve ser rejeitado mesmo
  que seja igual ao valor configurado.
- Token ausente ou malformado -> 401 em ambos.
"""
from fastapi import Depends, Header, HTTPException, status
from sqlmodel.ext.asyncio.session import AsyncSession

from app.config import get_settings
from app.database import get_session
from app.models.user import User
from app.security import TokenError, decode_token
from app.services.settings_service import numero_autorizado

settings = get_settings()


def _extract_bearer(authorization: str | None) -> str:
    if not authorization or not authorization.strip():
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token ausente")
    parts = authorization.split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer" or not parts[1].strip():
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Cabecalho Authorization invalido")
    return parts[1].strip()


async def require_service_token(
    authorization: str | None = Header(default=None),
    x_whatsapp_numero: str | None = Header(default=None, alias="X-Whatsapp-Numero"),
    session: AsyncSession = Depends(get_session),
) -> None:
    """Dependency dos endpoints /service/*. Aceita SOMENTE o SERVICE_TOKEN estatico.

    Se o chamador informar o header opcional X-Whatsapp-Numero (numero de origem
    da mensagem no WhatsApp), a allowlist configurada em settings e respeitada:
    numero fora da allowlist -> 403. Sem o header, nao ha numero para validar
    (chamada nao se origina de uma mensagem do whatsapp, ex. rotina interna) e a
    checagem e pulada.
    """
    token = _extract_bearer(authorization)

    # Um JWT valido de usuario tem 3 partes separadas por '.' e viria decodificavel;
    # ainda que o valor colidisse por acaso, comparamos sempre contra a env var --
    # nunca tentamos decodificar como JWT aqui, entao um JWT de usuario normalmente
    # nao sera igual ao SERVICE_TOKEN e cai no else (403).
    if token != settings.service_token:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Token de servico invalido")

    if x_whatsapp_numero:
        autorizado = await numero_autorizado(session, x_whatsapp_numero)
        if not autorizado:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Numero de WhatsApp nao autorizado")


async def get_current_user(
    authorization: str | None = Header(default=None),
    session: AsyncSession = Depends(get_session),
) -> User:
    """Dependency dos endpoints /api/*. Aceita SOMENTE um JWT de usuario valido (access token).

    Rejeita explicitamente o SERVICE_TOKEN: como o SERVICE_TOKEN nao e um JWT valido
    (nao decodifica com o segredo/algoritmo esperados, ou decodifica mas nao tem
    type=="access"), decode_token falha e devolvemos 401.
    """
    token = _extract_bearer(authorization)

    if token == settings.service_token:
        # Protecao explicita: mesmo que por coincidencia o SERVICE_TOKEN decodificasse
        # como JWT (nao deveria), barramos aqui o caso trivial.
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Credenciais invalidas")

    try:
        payload = decode_token(token)
    except TokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token invalido ou expirado")

    if payload.get("type") != "access":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Tipo de token invalido")

    user_id = payload.get("sub")
    if user_id is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token invalido")

    user = await session.get(User, int(user_id))
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuario nao encontrado")

    return user
