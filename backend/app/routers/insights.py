"""Leitura de insights (/api/insights) -- JWT de usuario."""
from fastapi import APIRouter, Depends
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.database import get_session
from app.deps import get_current_user
from app.models.insight import Insight
from app.schemas.insight import InsightRead

router = APIRouter(prefix="/api/insights", tags=["insights"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[InsightRead])
async def listar_insights(session: AsyncSession = Depends(get_session)) -> list[Insight]:
    stmt = select(Insight).order_by(Insight.criado_em.desc())
    return list((await session.exec(stmt)).all())
