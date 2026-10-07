"""POST /auth/login, POST /auth/refresh -- autenticacao do dashboard."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.database import get_session
from app.deps import get_current_user
from app.models.user import User
from app.schemas.auth import (
    AccessTokenResponse,
    ChangePasswordRequest,
    LoginRequest,
    RefreshRequest,
    TokenResponse,
)
from app.schemas.service import OkResponse
from app.security import TokenError, create_access_token, create_refresh_token, decode_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest, session: AsyncSession = Depends(get_session)) -> TokenResponse:
    stmt = select(User).where(User.email == payload.email)
    user = (await session.exec(stmt)).first()

    if user is None or not verify_password(payload.senha, user.senha_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Email ou senha invalidos")

    access_token = create_access_token(user.id, user.email)
    refresh_token = create_refresh_token(user.id)
    return TokenResponse(access_token=access_token, refresh_token=refresh_token)


@router.post("/refresh", response_model=AccessTokenResponse)
async def refresh(payload: RefreshRequest, session: AsyncSession = Depends(get_session)) -> AccessTokenResponse:
    try:
        token_payload = decode_token(payload.refresh_token)
    except TokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token invalido ou expirado")

    if token_payload.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Tipo de token invalido")

    user_id = token_payload.get("sub")
    user = await session.get(User, int(user_id)) if user_id is not None else None
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuario nao encontrado")

    access_token = create_access_token(user.id, user.email)
    return AccessTokenResponse(access_token=access_token)


@router.patch("/senha", response_model=OkResponse)
async def trocar_senha(
    payload: ChangePasswordRequest,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> OkResponse:
    """Troca a própria senha (exige estar logado com a senha atual).

    Único jeito de mudar a senha -- não existe endpoint de registro nem de
    reset por e-mail de propósito (bootstrap é só via create_admin.py).
    """
    if not verify_password(payload.senha_atual, user.senha_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Senha atual incorreta")

    user.senha_hash = hash_password(payload.senha_nova)
    session.add(user)
    await session.commit()
    return OkResponse(ok=True)
