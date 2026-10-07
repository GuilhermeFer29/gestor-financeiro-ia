"""Endpoints /service/lancamentos, duplicidade, categorias/sugestao, desfazer-ultimo, insights
via client HTTP real -- cobrindo o contrato tal como o servidor MCP vai consumir.
"""
from datetime import date, timedelta

import pytest

pytestmark = pytest.mark.asyncio


async def test_criar_lancamento_calcula_status_e_ignora_status_no_payload(client, service_headers):
    hoje = date.today()
    vencimento_passado = hoje - timedelta(days=5)

    payload = {
        "tipo": "saida",
        "valor": "250.75",
        "data_competencia": str(hoje),
        "vencimento": str(vencimento_passado),
        "fornecedor": "Fornecedor Teste API",
        "origem": "whatsapp",
        # mesmo se o chamador tentasse mandar status, o schema TransactionCreate nem aceita o campo
        "status": "pendente",
    }
    resp = await client.post("/service/lancamentos", json=payload, headers=service_headers)
    assert resp.status_code == 201
    body = resp.json()
    # vencimento no passado + sem pagamento -> API calculou 'atrasado' sozinha
    assert body["status"] == "atrasado"
    assert body["valor"] == "250.75"


async def test_criar_lancamento_sem_vencimento_fica_pendente(client, service_headers):
    hoje = date.today()
    payload = {
        "tipo": "entrada",
        "valor": "1000.00",
        "data_competencia": str(hoje),
        "fornecedor": "Cliente Teste",
        "origem": "whatsapp",
    }
    resp = await client.post("/service/lancamentos", json=payload, headers=service_headers)
    assert resp.status_code == 201
    assert resp.json()["status"] == "pendente"


async def test_duplicidade_endpoint_detecta_mesma_chave_nfe(client, service_headers):
    hoje = date.today()
    payload = {
        "tipo": "saida",
        "valor": "99.90",
        "data_competencia": str(hoje),
        "fornecedor": "Mercado X",
        "chave_nfe": "NFE-SERVICE-TEST-001",
        "origem": "whatsapp",
    }
    criar = await client.post("/service/lancamentos", json=payload, headers=service_headers)
    assert criar.status_code == 201

    resp = await client.get(
        "/service/lancamentos/duplicidade",
        params={"valor": 99.90, "data": str(hoje), "chave_nfe": "NFE-SERVICE-TEST-001"},
        headers=service_headers,
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["duplicado"] is True
    assert body["lancamento_id"] == criar.json()["id"]


async def test_sugestao_categoria_endpoint_sem_match(client, service_headers):
    resp = await client.get(
        "/service/categorias/sugestao", params={"fornecedor": "Fornecedor Nunca Visto"}, headers=service_headers
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["categoria_id"] is None
    assert body["confianca"] == 0.3


async def test_registrar_correcao_depois_sugestao_reflete_a_correcao(client, service_headers, session):
    from app.models.category import Category

    categoria = Category(nome="Categoria Teste Correcao", cor="#123456", icone="x")
    session.add(categoria)
    await session.commit()
    await session.refresh(categoria)

    correcao = await client.post(
        "/service/regras/correcao",
        json={"fornecedor": "Posto Combustivel ABC", "categoria_id": categoria.id},
        headers=service_headers,
    )
    assert correcao.status_code == 200
    assert correcao.json()["ok"] is True

    sugestao = await client.get(
        "/service/categorias/sugestao", params={"fornecedor": "Posto Combustivel ABC"}, headers=service_headers
    )
    assert sugestao.json()["categoria_id"] == categoria.id


async def test_saldo_e_resumo_endpoints_respondem_200(client, service_headers):
    saldo = await client.get("/service/saldo", headers=service_headers)
    assert saldo.status_code == 200
    assert set(saldo.json().keys()) == {"saldo_atual", "entradas_total", "saidas_total"}

    hoje = date.today()
    resumo = await client.get(
        "/service/resumo",
        params={"inicio": str(hoje - timedelta(days=30)), "fim": str(hoje)},
        headers=service_headers,
    )
    assert resumo.status_code == 200
    assert "por_categoria" in resumo.json()


async def test_desfazer_ultimo_remove_ultima_transacao_whatsapp(client, service_headers):
    hoje = date.today()
    criar = await client.post(
        "/service/lancamentos",
        json={
            "tipo": "saida", "valor": "42.00", "data_competencia": str(hoje),
            "fornecedor": "Para Desfazer", "origem": "whatsapp",
        },
        headers=service_headers,
    )
    transacao_id = criar.json()["id"]

    resp = await client.post("/service/desfazer-ultimo", headers=service_headers)
    assert resp.status_code == 200
    body = resp.json()
    assert body["ok"] is True
    assert body["lancamento_removido"] == transacao_id

    dup = await client.get(
        "/service/lancamentos/duplicidade",
        params={"valor": 42.00, "data": str(hoje), "fornecedor": "Para Desfazer"},
        headers=service_headers,
    )
    assert dup.json()["duplicado"] is False


async def test_publicar_insights_endpoint_grava_em_lote(client, service_headers):
    payload = {
        "lista": [
            {"titulo": "Gasto alto detectado", "corpo": "Categoria X acima da media", "tipo": "alerta", "destaque": True},
            {"titulo": "Mes positivo", "corpo": "Resultado acima do esperado", "tipo": "positivo"},
        ]
    }
    resp = await client.post("/service/insights", json=payload, headers=service_headers)
    assert resp.status_code == 200
    assert resp.json()["ok"] is True
