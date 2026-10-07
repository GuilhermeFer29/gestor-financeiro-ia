"""Fixtures compartilhadas: app, engine de teste isolado, client HTTP async, helpers de auth.

Importante: as fixtures `session` e `app_instance` reutilizam
app.database.async_session_maker (a factory REAL usada em producao), apenas
trocando o `bind` para o engine de teste via `.configure(bind=...)`. Isso
garante que os testes exercitem a mesma classe de sessao e a mesma configuracao
que o processo real usa -- um bug no `class_=` de app/database.py (por exemplo)
tem que aparecer nos testes, nao so em producao.
"""
import os

os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://gestor:gestor@localhost:55432/gestor_financeiro_test")
os.environ.setdefault("JWT_SECRET", "test-secret-com-pelo-menos-32-bytes-de-tamanho-para-hs256")
os.environ.setdefault("SERVICE_TOKEN", "test-service-token")
os.environ.setdefault("DISABLE_SCHEDULER", "true")

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import create_async_engine
from sqlmodel import SQLModel

from app import database as app_database
from app.config import get_settings
from app.models.user import User
from app.security import create_access_token, hash_password

settings = get_settings()

TEST_DATABASE_URL = settings.database_url


@pytest_asyncio.fixture(scope="function")
async def engine():
    test_engine = create_async_engine(TEST_DATABASE_URL, echo=False, future=True)
    async with test_engine.begin() as conn:
        await conn.run_sync(SQLModel.metadata.drop_all)
        await conn.run_sync(SQLModel.metadata.create_all)

    # reaponta a factory REAL da app para o engine de teste (mesma classe de
    # sessao, mesmos kwargs que producao usa) em vez de recriar um sessionmaker
    # paralelo que poderia esconder um bug de configuracao do modulo real.
    app_database.async_session_maker.configure(bind=test_engine)

    yield test_engine

    app_database.async_session_maker.configure(bind=app_database.engine)
    await test_engine.dispose()


@pytest_asyncio.fixture(scope="function")
async def session(engine):
    async with app_database.async_session_maker() as s:
        yield s


@pytest_asyncio.fixture(scope="function")
async def app_instance(engine):
    """App FastAPI com get_session sobrescrito para usar o engine isolado de teste.

    A dependency override continua existindo (cada teste precisa de uma sessao
    por request, nao uma unica sessao global), mas chama app_database.get_session
    -- a mesma funcao de producao -- que por sua vez usa async_session_maker,
    ja reapontado para o engine de teste pela fixture `engine` acima.
    """
    from app.main import app as fastapi_app

    fastapi_app.dependency_overrides[app_database.get_session] = app_database.get_session
    yield fastapi_app
    fastapi_app.dependency_overrides.clear()


@pytest_asyncio.fixture(scope="function")
async def client(app_instance):
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c


@pytest_asyncio.fixture(scope="function")
async def usuario_teste(session) -> User:
    user = User(email="dono@empresa.com", senha_hash=hash_password("senha-super-secreta-123"))
    session.add(user)
    await session.commit()
    await session.refresh(user)
    return user


@pytest.fixture
def auth_headers(usuario_teste):
    token = create_access_token(usuario_teste.id, usuario_teste.email)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def service_headers():
    return {"Authorization": f"Bearer {settings.service_token}"}
