"""Category: categoria de classificacao de lancamentos."""
from sqlmodel import Field, SQLModel


class Category(SQLModel, table=True):
    __tablename__ = "categories"

    id: int | None = Field(default=None, primary_key=True)
    nome: str = Field(index=True, unique=True)
    cor: str = Field(default="#6B7280")  # hex
    icone: str = Field(default="tag")
