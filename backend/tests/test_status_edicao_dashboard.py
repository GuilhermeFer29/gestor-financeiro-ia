"""Ciclo de status pelo PATCH /api/transacoes/{id} (edicao inline do dashboard).

O dashboard NAO manda 'status' -- ele e derivado. Para o usuario, a coluna
Status e um select; por baixo, o frontend traduz a escolha em datas:

    pago     -> data_pagamento = hoje
    pendente -> data_pagamento = null
    atrasado -> data_pagamento = null + vencimento no passado

Estes testes travam o lado do backend desse contrato: mandar 'status' no
payload nao pode ter efeito, e mandar as datas tem que produzir o status certo.
"""
from datetime import date, timedelta

import pytest

pytestmark = pytest.mark.asyncio


async def _criar(client, service_headers, **extra) -> dict:
    payload = {
        "tipo": "saida",
        "valor": "100.00",
        "data_competencia": str(date.today()),
        "fornecedor": "Fornecedor Teste",
        "origem": "manual",
    }
    payload.update(extra)
    resp = await client.post("/service/lancamentos", json=payload, headers=service_headers)
    assert resp.status_code in (200, 201), resp.text[:400]
    return resp.json()


async def test_patch_com_data_pagamento_vira_pago(client, auth_headers, service_headers):
    criada = await _criar(client, service_headers)
    assert criada["status"] == "pendente"

    hoje = str(date.today())
    resp = await client.patch(
        f"/api/transacoes/{criada['id']}", json={"data_pagamento": hoje}, headers=auth_headers
    )
    assert resp.status_code == 200, resp.text[:400]
    assert resp.json()["status"] == "pago"
    assert resp.json()["data_pagamento"] == hoje


async def test_patch_limpando_data_pagamento_volta_para_pendente(client, auth_headers, service_headers):
    """Mandar null tem que LIMPAR o campo -- e o que faz 'pago -> pendente' funcionar.

    Se o backend usasse exclude_none em vez de exclude_unset, o null seria
    descartado e o lancamento ficaria preso em 'pago' para sempre.
    """
    criada = await _criar(client, service_headers, data_pagamento=str(date.today()))
    assert criada["status"] == "pago"

    resp = await client.patch(
        f"/api/transacoes/{criada['id']}", json={"data_pagamento": None}, headers=auth_headers
    )
    assert resp.status_code == 200, resp.text[:400]
    assert resp.json()["status"] == "pendente"
    assert resp.json()["data_pagamento"] is None


async def test_patch_sem_pagamento_e_vencido_vira_atrasado(client, auth_headers, service_headers):
    ontem = date.today() - timedelta(days=1)
    criada = await _criar(client, service_headers, data_pagamento=str(date.today()))
    assert criada["status"] == "pago"

    resp = await client.patch(
        f"/api/transacoes/{criada['id']}",
        json={"data_pagamento": None, "vencimento": str(ontem)},
        headers=auth_headers,
    )
    assert resp.status_code == 200, resp.text[:400]
    assert resp.json()["status"] == "atrasado"


async def test_patch_mandando_status_direto_e_ignorado(client, auth_headers, service_headers):
    """Regra de negocio: status nunca e aceito via payload.

    Era exatamente isto que fazia o dashboard 'dar como atualizado e nao ir':
    a UI mandava {status: 'pago'}, o Pydantic descartava o campo silenciosamente
    e a API devolvia 200 com o status ANTIGO.
    """
    criada = await _criar(client, service_headers)
    assert criada["status"] == "pendente"

    resp = await client.patch(
        f"/api/transacoes/{criada['id']}", json={"status": "pago"}, headers=auth_headers
    )
    assert resp.status_code == 200, resp.text[:400]
    assert resp.json()["status"] == "pendente", "status nao pode mudar sem data_pagamento"
    assert resp.json()["data_pagamento"] is None


async def test_ciclo_completo_pago_pendente_atrasado(client, auth_headers, service_headers):
    """Simula a sequencia que o usuario faz no dashboard, em uma unica transacao."""
    hoje = date.today()
    ontem = hoje - timedelta(days=1)
    criada = await _criar(client, service_headers, vencimento=str(ontem))
    tid = criada["id"]
    assert criada["status"] == "atrasado", "sem pagamento e vencido ontem"

    # atrasado -> pago
    r = await client.patch(f"/api/transacoes/{tid}", json={"data_pagamento": str(hoje)}, headers=auth_headers)
    assert r.json()["status"] == "pago"

    # pago -> atrasado (limpa pagamento, vencimento continua no passado)
    r = await client.patch(f"/api/transacoes/{tid}", json={"data_pagamento": None}, headers=auth_headers)
    assert r.json()["status"] == "atrasado"

    # atrasado -> pendente (limpa o vencimento vencido)
    r = await client.patch(f"/api/transacoes/{tid}", json={"vencimento": None}, headers=auth_headers)
    assert r.json()["status"] == "pendente"


async def test_resposta_usa_a_chave_vencimento(client, auth_headers, service_headers):
    """Contrato: a chave e 'vencimento', nao 'data_vencimento'.

    O frontend lia 'data_vencimento' e por isso a coluna Vencimento aparecia
    toda como '--' mesmo com 13 de 22 lancamentos tendo vencimento no banco.
    """
    venc = date.today() + timedelta(days=10)
    criada = await _criar(client, service_headers, vencimento=str(venc))

    assert "vencimento" in criada
    assert "data_vencimento" not in criada
    assert criada["vencimento"] == str(venc)

    listagem = await client.get("/api/transacoes", headers=auth_headers)
    assert listagem.status_code == 200
    item = listagem.json()["items"][0]
    assert "vencimento" in item, f"chaves retornadas: {sorted(item)}"
    assert "data_vencimento" not in item
