"""sugerir_categoria e registrar_correcao (classification_rules)."""
from decimal import Decimal

import pytest

from app.models.category import Category
from app.services.classification import registrar_correcao, sugerir_categoria

pytestmark = pytest.mark.asyncio


async def test_sem_match_retorna_confianca_baixa_e_categoria_nula(session):
    resultado = await sugerir_categoria(session, fornecedor="Fornecedor Desconhecido")
    assert resultado["categoria_id"] is None
    assert resultado["categoria_nome"] is None
    assert resultado["confianca"] == 0.3


async def test_primeira_correcao_cria_regra_com_confianca_base(session):
    categoria = Category(nome="Fornecedores", cor="#111111", icone="truck")
    session.add(categoria)
    await session.commit()
    await session.refresh(categoria)

    await registrar_correcao(session, fornecedor="Padaria do Joao", categoria_id=categoria.id)

    resultado = await sugerir_categoria(session, fornecedor="Padaria do Joao")
    assert resultado["categoria_id"] == categoria.id
    assert resultado["categoria_nome"] == "Fornecedores"
    assert resultado["confianca"] == pytest.approx(0.6)  # 0.5 + 0.1*1


async def test_confirmacoes_repetidas_aumentam_confianca_ate_o_teto(session):
    categoria = Category(nome="Fornecedores", cor="#111111", icone="truck")
    session.add(categoria)
    await session.commit()
    await session.refresh(categoria)

    for _ in range(10):
        await registrar_correcao(session, fornecedor="Padaria do Joao", categoria_id=categoria.id)

    resultado = await sugerir_categoria(session, fornecedor="Padaria do Joao")
    # vezes_confirmado = 10 -> 0.5 + 0.1*10 = 1.5 > 0.98 -> deve ser limitado a 0.98
    assert resultado["confianca"] == 0.98


async def test_correcao_para_fornecedor_existente_atualiza_categoria(session):
    cat_a = Category(nome="Categoria A", cor="#111111", icone="a")
    cat_b = Category(nome="Categoria B", cor="#222222", icone="b")
    session.add(cat_a)
    session.add(cat_b)
    await session.commit()
    await session.refresh(cat_a)
    await session.refresh(cat_b)

    await registrar_correcao(session, fornecedor="Fornecedor Unico", categoria_id=cat_a.id)
    regra = await registrar_correcao(session, fornecedor="Fornecedor Unico", categoria_id=cat_b.id)

    assert regra.categoria_id == cat_b.id
    assert regra.vezes_confirmado == 2
