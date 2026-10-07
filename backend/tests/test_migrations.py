"""Testa que as migrations Alembic rodam de verdade e o seed de categorias e aplicado.

Diferente dos demais testes (que isolam com SQLModel.metadata.create_all/drop_all
para velocidade), este modulo dispara o Alembic de verdade (mesma API usada pelo
comando `alembic upgrade head`) contra o banco de teste, cobrindo a migration de
schema + a migration de seed fim a fim.
"""
import os
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, text

BACKEND_DIR = Path(__file__).resolve().parent.parent

# Alembic (via psycopg2, sync) precisa de uma URL sync; os testes usam asyncpg.
SYNC_DATABASE_URL = os.environ["DATABASE_URL"].replace("postgresql+asyncpg://", "postgresql+psycopg2://")


def _alembic_config() -> Config:
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    return cfg


@pytest.fixture
def banco_limpo():
    """Garante um schema public vazio antes e depois do teste (psycopg2, sync)."""
    sync_engine = create_engine(SYNC_DATABASE_URL)
    with sync_engine.begin() as conn:
        conn.execute(text("DROP SCHEMA public CASCADE"))
        conn.execute(text("CREATE SCHEMA public"))
    yield
    with sync_engine.begin() as conn:
        conn.execute(text("DROP SCHEMA public CASCADE"))
        conn.execute(text("CREATE SCHEMA public"))
    sync_engine.dispose()


def test_alembic_upgrade_head_cria_schema_e_aplica_seed_categorias(banco_limpo):
    cfg = _alembic_config()

    command.upgrade(cfg, "head")

    sync_engine = create_engine(SYNC_DATABASE_URL)
    with sync_engine.connect() as conn:
        tabelas = {
            row[0]
            for row in conn.execute(
                text("SELECT table_name FROM information_schema.tables WHERE table_schema='public'")
            )
        }
        assert "transactions" in tabelas
        assert "categories" in tabelas
        assert "alembic_version" in tabelas

        nomes_categorias = {row[0] for row in conn.execute(text("SELECT nome FROM categories"))}
        assert "Vendas" in nomes_categorias
        assert "Outros" in nomes_categorias
        assert len(nomes_categorias) == 14

        versao = conn.execute(text("SELECT version_num FROM alembic_version")).scalar()
        assert versao is not None
    sync_engine.dispose()


def test_alembic_downgrade_seed_remove_categorias_padrao(banco_limpo):
    cfg = _alembic_config()
    command.upgrade(cfg, "head")
    command.downgrade(cfg, "1cf8260f9511")  # volta so antes do seed

    sync_engine = create_engine(SYNC_DATABASE_URL)
    with sync_engine.connect() as conn:
        total = conn.execute(text("SELECT count(*) FROM categories")).scalar()
        assert total == 0
    sync_engine.dispose()
