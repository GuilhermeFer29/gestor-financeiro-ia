"""CRUD de recurring_rules (/api/recorrentes) -- JWT de usuario."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.database import get_session
from app.deps import get_current_user
from app.models.recurring_rule import RecurringRule
from app.schemas.recurring_rule import RecurringRuleCreate, RecurringRuleRead, RecurringRuleUpdate

router = APIRouter(prefix="/api/recorrentes", tags=["recorrentes"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[RecurringRuleRead])
async def listar_recorrentes(session: AsyncSession = Depends(get_session)) -> list[RecurringRule]:
    stmt = select(RecurringRule).order_by(RecurringRule.id.asc())
    return list((await session.exec(stmt)).all())


@router.post("", response_model=RecurringRuleRead, status_code=status.HTTP_201_CREATED)
async def criar_recorrente(payload: RecurringRuleCreate, session: AsyncSession = Depends(get_session)) -> RecurringRule:
    regra = RecurringRule(**payload.model_dump())
    session.add(regra)
    await session.commit()
    await session.refresh(regra)
    return regra


@router.patch("/{regra_id}", response_model=RecurringRuleRead)
async def editar_recorrente(
    regra_id: int, payload: RecurringRuleUpdate, session: AsyncSession = Depends(get_session)
) -> RecurringRule:
    regra = await session.get(RecurringRule, regra_id)
    if regra is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Regra recorrente nao encontrada")
    for campo, valor in payload.model_dump(exclude_unset=True).items():
        setattr(regra, campo, valor)
    session.add(regra)
    await session.commit()
    await session.refresh(regra)
    return regra


@router.delete("/{regra_id}", status_code=status.HTTP_204_NO_CONTENT)
async def deletar_recorrente(regra_id: int, session: AsyncSession = Depends(get_session)) -> None:
    regra = await session.get(RecurringRule, regra_id)
    if regra is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Regra recorrente nao encontrada")
    await session.delete(regra)
    await session.commit()
