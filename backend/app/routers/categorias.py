"""CRUD de categorias (/api/categorias) -- JWT de usuario."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.database import get_session
from app.deps import get_current_user
from app.models.category import Category
from app.schemas.category import CategoryCreate, CategoryRead, CategoryUpdate

router = APIRouter(prefix="/api/categorias", tags=["categorias"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[CategoryRead])
async def listar_categorias(session: AsyncSession = Depends(get_session)) -> list[Category]:
    stmt = select(Category).order_by(Category.nome.asc())
    return list((await session.exec(stmt)).all())


@router.post("", response_model=CategoryRead, status_code=status.HTTP_201_CREATED)
async def criar_categoria(payload: CategoryCreate, session: AsyncSession = Depends(get_session)) -> Category:
    categoria = Category(**payload.model_dump())
    session.add(categoria)
    await session.commit()
    await session.refresh(categoria)
    return categoria


@router.patch("/{categoria_id}", response_model=CategoryRead)
async def editar_categoria(
    categoria_id: int, payload: CategoryUpdate, session: AsyncSession = Depends(get_session)
) -> Category:
    categoria = await session.get(Category, categoria_id)
    if categoria is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Categoria nao encontrada")
    for campo, valor in payload.model_dump(exclude_unset=True).items():
        setattr(categoria, campo, valor)
    session.add(categoria)
    await session.commit()
    await session.refresh(categoria)
    return categoria


@router.delete("/{categoria_id}", status_code=status.HTTP_204_NO_CONTENT)
async def deletar_categoria(categoria_id: int, session: AsyncSession = Depends(get_session)) -> None:
    categoria = await session.get(Category, categoria_id)
    if categoria is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Categoria nao encontrada")
    await session.delete(categoria)
    await session.commit()
