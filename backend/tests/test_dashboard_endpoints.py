"""Endpoints /api/* via client HTTP real: paginacao, PATCH recalcula status, export CSV."""
from datetime import date, timedelta

import pytest

pytestmark = pytest.mark.asyncio


async def test_listar_transacoes_paginado(client, auth_headers, service_headers):
    hoje = date.today()
    for i in range(5):
        await client.post(
            "/service/lancamentos",
            json={
                "tipo": "saida", "valor": f"{10 + i}.00", "data_competencia": str(hoje),
                "fornecedor": f"Fornecedor {i}", "origem": "manual",
            },
            headers=service_headers,
        )

    resp = await client.get("/api/transacoes", params={"page": 1, "page_size": 2}, headers=auth_headers)
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] == 5
    assert len(body["items"]) == 2
    assert body["page"] == 1
    assert body["page_size"] == 2


async def test_patch_transacao_seta_pagamento_e_recalcula_status_para_pago(client, auth_headers, service_headers):
    hoje = date.today()
    criar = await client.post(
        "/service/lancamentos",
        json={
            "tipo": "saida", "valor": "500.00", "data_competencia": str(hoje),
            "vencimento": str(hoje - timedelta(days=1)), "fornecedor": "Fornecedor Patch", "origem": "manual",
        },
        headers=service_headers,
    )
    transacao_id = criar.json()["id"]
    assert criar.json()["status"] == "atrasado"

    patch = await client.patch(
        f"/api/transacoes/{transacao_id}", json={"data_pagamento": str(hoje)}, headers=auth_headers
    )
    assert patch.status_code == 200
    assert patch.json()["status"] == "pago"


async def test_patch_transacao_nao_aceita_status_diretamente(client, auth_headers, service_headers):
    """TransactionUpdate nem tem campo 'status' -- enviar e simplesmente ignorado."""
    hoje = date.today()
    criar = await client.post(
        "/service/lancamentos",
        json={"tipo": "saida", "valor": "10.00", "data_competencia": str(hoje), "origem": "manual"},
        headers=service_headers,
    )
    transacao_id = criar.json()["id"]

    patch = await client.patch(
        f"/api/transacoes/{transacao_id}",
        json={"status": "atrasado", "descricao": "tentativa de forcar status"},
        headers=auth_headers,
    )
    assert patch.status_code == 200
    # ignorou o campo status indevido e manteve o status calculado (pendente, sem vencimento)
    assert patch.json()["status"] == "pendente"
    assert patch.json()["descricao"] == "tentativa de forcar status"


async def test_deletar_transacao(client, auth_headers, service_headers):
    hoje = date.today()
    criar = await client.post(
        "/service/lancamentos",
        json={"tipo": "entrada", "valor": "77.00", "data_competencia": str(hoje), "origem": "manual"},
        headers=service_headers,
    )
    transacao_id = criar.json()["id"]

    resp = await client.delete(f"/api/transacoes/{transacao_id}", headers=auth_headers)
    assert resp.status_code == 204

    resp_404 = await client.delete(f"/api/transacoes/{transacao_id}", headers=auth_headers)
    assert resp_404.status_code == 404


async def test_export_csv_retorna_content_type_csv(client, auth_headers, service_headers):
    hoje = date.today()
    await client.post(
        "/service/lancamentos",
        json={"tipo": "saida", "valor": "33.00", "data_competencia": str(hoje), "origem": "manual"},
        headers=service_headers,
    )
    resp = await client.get("/api/transacoes/export.csv", headers=auth_headers)
    assert resp.status_code == 200
    assert "text/csv" in resp.headers["content-type"]
    assert "id,tipo,valor" in resp.text


async def test_listar_categorias_inclui_seed(client, auth_headers, session):
    """O fixture de app usa create_all (schema vazio, sem seed de migration) --
    entao simulamos aqui a mesma categoria que a migration de seed cria, para
    validar que o endpoint reflete o que estiver na tabela. A cobertura de que
    a MIGRATION de seed realmente insere os 14 registros esperados esta em
    tests/test_migrations.py (roda o Alembic de verdade).
    """
    from app.models.category import Category

    session.add(Category(nome="Vendas", cor="#16A34A", icone="trending-up"))
    session.add(Category(nome="Outros", cor="#6B7280", icone="tag"))
    await session.commit()

    resp = await client.get("/api/categorias", headers=auth_headers)
    assert resp.status_code == 200
    nomes = [c["nome"] for c in resp.json()]
    assert "Vendas" in nomes
    assert "Outros" in nomes


async def test_dashboard_resumo_endpoint(client, auth_headers, service_headers):
    hoje = date.today()
    await client.post(
        "/service/lancamentos",
        json={
            "tipo": "entrada", "valor": "100.00", "data_competencia": str(hoje),
            "data_pagamento": str(hoje), "origem": "manual",
        },
        headers=service_headers,
    )
    resp = await client.get("/api/dashboard/resumo", headers=auth_headers)
    assert resp.status_code == 200
    body = resp.json()
    assert "saldo_atual" in body
    assert "atrasado_qtd" in body


async def test_recorrentes_crud(client, auth_headers):
    criar = await client.post(
        "/api/recorrentes",
        json={"descricao": "Internet", "valor": "150.00", "tipo": "saida", "dia_do_mes": 10, "ativo": True},
        headers=auth_headers,
    )
    assert criar.status_code == 201
    regra_id = criar.json()["id"]

    listar = await client.get("/api/recorrentes", headers=auth_headers)
    assert any(r["id"] == regra_id for r in listar.json())

    patch = await client.patch(f"/api/recorrentes/{regra_id}", json={"ativo": False}, headers=auth_headers)
    assert patch.json()["ativo"] is False

    delete = await client.delete(f"/api/recorrentes/{regra_id}", headers=auth_headers)
    assert delete.status_code == 204


# ===== Graficos do dashboard =====
# Regressao: /graficos/evolucao-categoria quebrava com 500 em Postgres real
# ("column must appear in the GROUP BY clause") porque func.date_trunc("month", ...)
# era chamado 3x, gerando 3 bind params distintos -- o Postgres nao reconhece
# date_trunc($1, col) e date_trunc($6, col) como a MESMA expressao.
# Nenhum teste cobria os endpoints de grafico, por isso passou despercebido.


@pytest.mark.parametrize(
    "rota",
    [
        "/api/dashboard/graficos/por-categoria",
        "/api/dashboard/graficos/top-fornecedores",
        "/api/dashboard/graficos/comparativo-mes-anterior",
        "/api/dashboard/graficos/evolucao-categoria",
        "/api/dashboard/graficos/fluxo-caixa",
    ],
)
async def test_graficos_dashboard_respondem_200(client, auth_headers, service_headers, rota):
    """Todo endpoint de grafico deve responder 200 com dados reais no banco."""
    hoje = date.today()
    await client.post(
        "/service/lancamentos",
        json={
            "tipo": "saida", "valor": "250.00", "data_competencia": str(hoje),
            "data_pagamento": str(hoje), "fornecedor": "Fornecedor Grafico", "origem": "manual",
        },
        headers=service_headers,
    )

    resp = await client.get(rota, params={"periodo": "mes_atual"}, headers=auth_headers)
    assert resp.status_code == 200, f"{rota} devolveu {resp.status_code}: {resp.text[:400]}"


async def test_evolucao_categoria_agrupa_por_mes_e_categoria(client, auth_headers, service_headers, session):
    """Dois lancamentos do mesmo mes+categoria somam num unico valor.

    (O formato WIDE em si esta coberto por
    test_evolucao_categoria_vem_pivotada_uma_linha_por_periodo.)
    """
    from app.models.category import Category

    categoria = Category(nome="Transporte", cor="#2563EB", icone="car")
    session.add(categoria)
    await session.commit()
    await session.refresh(categoria)

    hoje = date.today()
    for valor in ("100.00", "50.00"):
        await client.post(
            "/service/lancamentos",
            json={
                "tipo": "saida", "valor": valor, "data_competencia": str(hoje),
                "categoria_id": categoria.id, "fornecedor": "Posto X", "origem": "manual",
            },
            headers=service_headers,
        )

    resp = await client.get(
        "/api/dashboard/graficos/evolucao-categoria", params={"periodo": "mes_atual"}, headers=auth_headers
    )
    assert resp.status_code == 200, resp.text[:400]

    corpo = resp.json()
    assert len(corpo) == 1, "os 2 lancamentos sao do mesmo mes -> UMA linha"
    assert float(corpo[0]["Transporte"]) == 150.0


# ===== Contrato: formato que o frontend consome =====
# O dashboard React quebrou em producao com "TypeError: t.findIndex is not a
# function" porque /graficos/fluxo-caixa devolvia {historico, projecao} (objeto)
# e o Recharts esperava uma LISTA. O mesmo valia para comparativo-mes-anterior,
# que devolvia {mes_atual, mes_anterior} e deixava o grafico silenciosamente
# vazio. Status 200 nao prova nada: estes testes travam o FORMATO.


async def test_fluxo_caixa_retorna_lista_de_pontos_com_flag_projetado(client, auth_headers, service_headers):
    """Contrato: lista de {data, acumulado, projetado}, historico antes da projecao."""
    hoje = date.today()
    await client.post(
        "/service/lancamentos",
        json={
            "tipo": "entrada", "valor": "500.00", "data_competencia": str(hoje),
            "data_pagamento": str(hoje), "origem": "manual",
        },
        headers=service_headers,
    )

    resp = await client.get(
        "/api/dashboard/graficos/fluxo-caixa", params={"periodo": "mes_atual"}, headers=auth_headers
    )
    assert resp.status_code == 200, resp.text[:400]

    corpo = resp.json()
    assert isinstance(corpo, list), f"esperava lista (Recharts faz .findIndex), veio {type(corpo).__name__}"
    assert corpo, "deveria ter ao menos o ponto historico do lancamento criado"

    for ponto in corpo:
        assert set(ponto) >= {"data", "acumulado", "projetado"}, f"ponto fora do contrato: {ponto}"
        assert isinstance(ponto["projetado"], bool)

    # historico (projetado=False) vem antes da projecao (projetado=True)
    flags = [p["projetado"] for p in corpo]
    assert flags == sorted(flags), "pontos projetados devem vir DEPOIS dos realizados"
    assert any(f is False for f in flags), "deveria haver ponto realizado"
    assert any(f is True for f in flags), "deveria haver projecao de 30 dias"


async def test_comparativo_mes_anterior_retorna_lista_de_metricas(client, auth_headers, service_headers):
    """Contrato: lista de {metrica, mes_atual, mes_anterior} -- uma linha por metrica."""
    hoje = date.today()
    await client.post(
        "/service/lancamentos",
        json={
            "tipo": "entrada", "valor": "300.00", "data_competencia": str(hoje),
            "data_pagamento": str(hoje), "origem": "manual",
        },
        headers=service_headers,
    )

    resp = await client.get("/api/dashboard/graficos/comparativo-mes-anterior", headers=auth_headers)
    assert resp.status_code == 200, resp.text[:400]

    corpo = resp.json()
    assert isinstance(corpo, list), f"esperava lista, veio {type(corpo).__name__}"

    metricas = {linha["metrica"] for linha in corpo}
    assert metricas == {"entradas", "saidas", "resultado"}, f"metricas inesperadas: {metricas}"

    for linha in corpo:
        assert set(linha) >= {"metrica", "mes_atual", "mes_anterior"}, f"linha fora do contrato: {linha}"

    entradas = next(l for l in corpo if l["metrica"] == "entradas")
    assert float(entradas["mes_atual"]) == 300.0


async def test_entradas_saidas_usa_chave_periodo_no_eixo_x(client, auth_headers, service_headers):
    """Contrato: o componente usa dataKey='periodo'. Mandar 'data' deixa o eixo X vazio."""
    hoje = date.today()
    await client.post(
        "/service/lancamentos",
        json={"tipo": "entrada", "valor": "120.00", "data_competencia": str(hoje), "origem": "manual"},
        headers=service_headers,
    )

    resp = await client.get(
        "/api/dashboard/graficos/entradas-saidas", params={"periodo": "mes_atual"}, headers=auth_headers
    )
    assert resp.status_code == 200, resp.text[:400]

    corpo = resp.json()
    assert isinstance(corpo, list) and corpo
    for ponto in corpo:
        assert set(ponto) >= {"periodo", "entradas", "saidas"}, f"ponto fora do contrato: {ponto}"


async def test_evolucao_categoria_vem_pivotada_uma_linha_por_periodo(
    client, auth_headers, service_headers, session
):
    """Contrato: formato WIDE -- {periodo, '<nome da categoria>': total}.

    O componente faz Object.keys(linha) e cria uma barra para cada chave != 'periodo'.
    No formato longo ({categoria_id, categoria_nome, mes, total}) ele criaria barras
    chamadas 'categoria_id', 'categoria_nome' e 'total'.
    """
    from app.models.category import Category

    transporte = Category(nome="Transporte", cor="#2563EB", icone="car")
    alimentacao = Category(nome="Alimentacao", cor="#F59E0B", icone="utensils")
    session.add(transporte)
    session.add(alimentacao)
    await session.commit()
    await session.refresh(transporte)
    await session.refresh(alimentacao)

    hoje = date.today()
    for cat_id, valor in ((transporte.id, "100.00"), (transporte.id, "50.00"), (alimentacao.id, "80.00")):
        await client.post(
            "/service/lancamentos",
            json={
                "tipo": "saida", "valor": valor, "data_competencia": str(hoje),
                "categoria_id": cat_id, "origem": "manual",
            },
            headers=service_headers,
        )

    resp = await client.get(
        "/api/dashboard/graficos/evolucao-categoria", params={"periodo": "mes_atual"}, headers=auth_headers
    )
    assert resp.status_code == 200, resp.text[:400]

    corpo = resp.json()
    assert isinstance(corpo, list) and corpo
    assert len(corpo) == 1, "os lancamentos sao todos do mesmo mes -> UMA linha"

    linha = corpo[0]
    assert "periodo" in linha, f"faltou a chave 'periodo' (eixo X): {linha}"
    # nenhuma chave de formato longo pode vazar -- viraria barra no grafico
    assert not {"categoria_id", "categoria_nome", "total", "mes"} & set(linha), (
        f"formato longo vazou para o grafico: {linha}"
    )
    assert float(linha["Transporte"]) == 150.0, "os 2 lancamentos de Transporte deviam somar"
    assert float(linha["Alimentacao"]) == 80.0


async def test_por_categoria_inclui_cor_da_categoria(client, auth_headers, service_headers, session):
    """O grafico de pizza usa entry.cor; sem isso cai no fallback e ignora a cor configurada."""
    from app.models.category import Category

    categoria = Category(nome="Marketing", cor="#EC4899", icone="megaphone")
    session.add(categoria)
    await session.commit()
    await session.refresh(categoria)

    hoje = date.today()
    await client.post(
        "/service/lancamentos",
        json={
            "tipo": "saida", "valor": "200.00", "data_competencia": str(hoje),
            "categoria_id": categoria.id, "origem": "manual",
        },
        headers=service_headers,
    )

    resp = await client.get(
        "/api/dashboard/graficos/por-categoria", params={"periodo": "mes_atual"}, headers=auth_headers
    )
    assert resp.status_code == 200, resp.text[:400]

    fatia = next(f for f in resp.json() if f["categoria_nome"] == "Marketing")
    assert set(fatia) >= {"categoria_nome", "total", "cor"}, f"fatia fora do contrato: {fatia}"
    assert fatia["cor"] == "#EC4899"
