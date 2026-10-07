"""Leitura de classification_rules (/api/regras) -- JWT de usuario."""
from fastapi import APIRouter, Depends
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.database import get_session
from app.deps import get_current_user
from app.models.classification_rule import ClassificationRule
from app.schemas.classification_rule import ClassificationRuleRead

router = APIRouter(prefix="/api/regras", tags=["regras"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[ClassificationRuleRead])
async def listar_regras(session: AsyncSession = Depends(get_session)) -> list[ClassificationRule]:
    stmt = select(ClassificationRule).order_by(ClassificationRule.fornecedor.asc())
    return list((await session.exec(stmt)).all())
