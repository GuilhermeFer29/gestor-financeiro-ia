"""Engine e sessao async do SQLAlchemy/SQLModel, unica fonte de conexao com o Postgres.

Usa o AsyncSession de sqlmodel (nao o de sqlalchemy.ext.asyncio puro): e o que
expoe session.exec(select(...)) retornando instancias de modelo diretamente,
usado em todo o resto do codigo (services e routers).
"""
from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlmodel.ext.asyncio.session import AsyncSession

from app.config import get_settings

settings = get_settings()

engine = create_async_engine(settings.database_url, echo=False, future=True, pool_pre_ping=True)

async_session_maker = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    async with async_session_maker() as session:
        yield session
