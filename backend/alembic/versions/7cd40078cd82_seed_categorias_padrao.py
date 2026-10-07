"""seed categorias padrao

Revision ID: 7cd40078cd82
Revises: 1cf8260f9511
Create Date: 2026-10-07 14:08:37.809081

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.sql import table, column

from alembic import op

# revision identifiers, used by Alembic.
revision: str = '7cd40078cd82'
down_revision: Union[str, Sequence[str], None] = '1cf8260f9511'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

categories_table = table(
    "categories",
    column("nome", sa.String),
    column("cor", sa.String),
    column("icone", sa.String),
)

CATEGORIAS_PADRAO = [
    {"nome": "Vendas", "cor": "#16A34A", "icone": "trending-up"},
    {"nome": "Servicos Prestados", "cor": "#22C55E", "icone": "briefcase"},
    {"nome": "Fornecedores", "cor": "#DC2626", "icone": "truck"},
    {"nome": "Folha de Pagamento", "cor": "#EA580C", "icone": "users"},
    {"nome": "Impostos e Taxas", "cor": "#B91C1C", "icone": "landmark"},
    {"nome": "Aluguel", "cor": "#7C3AED", "icone": "home"},
    {"nome": "Utilidades (Agua/Luz/Internet)", "cor": "#2563EB", "icone": "zap"},
    {"nome": "Marketing", "cor": "#DB2777", "icone": "megaphone"},
    {"nome": "Material de Escritorio", "cor": "#CA8A04", "icone": "pencil"},
    {"nome": "Transporte", "cor": "#0891B2", "icone": "car"},
    {"nome": "Alimentacao", "cor": "#F97316", "icone": "utensils"},
    {"nome": "Equipamentos e Software", "cor": "#4F46E5", "icone": "laptop"},
    {"nome": "Tarifas Bancarias", "cor": "#64748B", "icone": "credit-card"},
    {"nome": "Outros", "cor": "#6B7280", "icone": "tag"},
]


def upgrade() -> None:
    op.bulk_insert(categories_table, CATEGORIAS_PADRAO)


def downgrade() -> None:
    conn = op.get_bind()
    nomes = [c["nome"] for c in CATEGORIAS_PADRAO]
    conn.execute(
        categories_table.delete().where(categories_table.c.nome.in_(nomes))
    )
