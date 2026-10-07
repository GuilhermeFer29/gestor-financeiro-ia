"""Schemas de Category."""
from pydantic import BaseModel, ConfigDict


class CategoryCreate(BaseModel):
    nome: str
    cor: str = "#6B7280"
    icone: str = "tag"


class CategoryUpdate(BaseModel):
    nome: str | None = None
    cor: str | None = None
    icone: str | None = None


class CategoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nome: str
    cor: str
    icone: str
