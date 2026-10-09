"""Os cards do topo (/api/dashboard/resumo) respeitam o filtro de periodo.

Dois bugs reais que estes testes travam:

1. O endpoint nao declarava NENHUM parametro de periodo. O frontend mandava
   ?periodo=... e o FastAPI descartava em silencio -- trocar o filtro no topo
   nao mexia nos cards.

2. 'mes_atual' resolvia para (dia 1, HOJE), entao um lancamento com competencia
   no futuro do mesmo mes (salario do dia 10 visto no dia 9) entrava na tabela
   mas nao no card. O card mostrava R$ 1.908,61 e a tabela R$ 6.908,61 --
   exatamente os R$ 5.000 do salario de amanha.
"""
from datetime import date, timedelta

import pytest

from app.services.dashboard import resolve_periodo

# pyproject tem asyncio_mode = "auto": funcoes async viram testes async sozinhas,
# e as sincronas (resolve_periodo) rodam normal. Nenhum pytestmark necessario.


def test_mes_atual_vai_ate_o_fim_do_mes_nao_ate_hoje():
    """Compet\u00eancia futura DENTRO do mes corrente conta no mes_atual."""
    hoje = date(2026, 10, 9)
    inicio, fim = resolve_periodo("mes_atual", hoje=hoje)
    assert inicio == date(2026, 10, 1)
    assert fim == date(2026, 10, 31), "mes_atual deve ir ate o ULTIMO dia do mes"


def test_mes_atual_em_fevereiro_bissexto():
    inicio, fim = resolve_periodo("mes_atual", hoje=date(2028, 2, 10))
    assert (inicio, fim) == (date(2028, 2, 1), date(2028, 2, 29))


def test_mes_atual_em_dezembro_nao_estoura_o_ano():
    inicio, fim = resolve_periodo("mes_atual", hoje=date(2026, 12, 5))
    assert (inicio, fim) == (date(2026, 12, 1), date(2026, 12, 31))


def test_ano_atual_vai_ate_31_12():
    inicio, fim = resolve_periodo("ano_atual", hoje=date(2026, 10, 9))
    assert (inicio, fim) == (date(2026, 1, 1), date(2026, 12, 31))


def test_periodo_em_dias_continua_terminando_hoje():
    """'30d' e uma janela movel que termina hoje -- nao deve virar fim de mes."""
    hoje = date(2026, 10, 9)
    inicio, fim = resolve_periodo("30d", hoje=hoje)
    assert fim == hoje
    assert inicio == hoje - timedelta(days=30)


async def _criar(client, service_headers, **extra) -> dict:
    payload = {
        "tipo": "entrada",
        "valor": "100.00",
        "data_competencia": str(date.today()),
        "origem": "manual",
    }
    payload.update(extra)
    resp = await client.post("/service/lancamentos", json=payload, headers=service_headers)
    assert resp.status_code in (200, 201), resp.text[:400]
    return resp.json()


async def test_resumo_aceita_parametro_periodo(client, auth_headers, service_headers):
    """O endpoint tem que DECLARAR periodo -- senao o filtro do front vira no-op."""
    await _criar(client, service_headers, valor="250.00")

    resp = await client.get(
        "/api/dashboard/resumo", params={"periodo": "mes_atual"}, headers=auth_headers
    )
    assert resp.status_code == 200, resp.text[:400]
    assert float(resp.json()["entradas"]) == 250.0


async def test_resumo_muda_quando_o_periodo_muda(client, auth_headers, service_headers):
    """Prova que o filtro tem EFEITO: um lancamento antigo entra em 90d e some em 7d."""
    hoje = date.today()
    await _criar(client, service_headers, valor="400.00", data_competencia=str(hoje - timedelta(days=45)))
    await _criar(client, service_headers, valor="60.00", data_competencia=str(hoje))

    r90 = await client.get("/api/dashboard/resumo", params={"periodo": "90d"}, headers=auth_headers)
    r7 = await client.get("/api/dashboard/resumo", params={"periodo": "7d"}, headers=auth_headers)

    assert float(r90.json()["entradas"]) == 460.0, "90d pega os dois"
    assert float(r7.json()["entradas"]) == 60.0, "7d pega so o recente"


async def test_resumo_inclui_competencia_futura_do_mes_corrente(client, auth_headers, service_headers):
    """O bug do usuario: salario com competencia amanha sumia dos cards.

    So roda de verdade quando ainda nao e o ultimo dia do mes -- caso contrario
    nao existe 'amanha dentro do mes'.
    """
    hoje = date.today()
    amanha = hoje + timedelta(days=1)
    if amanha.month != hoje.month:
        pytest.skip("ultimo dia do mes: nao existe competencia futura dentro do mes")

    await _criar(client, service_headers, valor="5000.00", data_competencia=str(amanha))
    await _criar(client, service_headers, valor="100.00", data_competencia=str(hoje))

    resp = await client.get(
        "/api/dashboard/resumo", params={"periodo": "mes_atual"}, headers=auth_headers
    )
    assert float(resp.json()["entradas"]) == 5100.0, (
        "o lancamento com competencia futura DENTRO do mes tem que contar"
    )


async def test_periodo_livre_usa_inicio_e_fim_escolhidos(client, auth_headers, service_headers):
    """O seletor 'Periodo livre' manda periodo=livre + inicio + fim separados.

    O backend nao conhecia a palavra 'livre': caia no default de 30 dias e
    ignorava as datas escolhidas, sem erro nenhum.
    """
    hoje = date.today()
    antigo = hoje - timedelta(days=200)
    await _criar(client, service_headers, valor="777.00", data_competencia=str(antigo))
    await _criar(client, service_headers, valor="11.00", data_competencia=str(hoje))

    resp = await client.get(
        "/api/dashboard/resumo",
        params={"periodo": "livre", "inicio": str(antigo), "fim": str(antigo)},
        headers=auth_headers,
    )
    assert resp.status_code == 200, resp.text[:400]
    assert float(resp.json()["entradas"]) == 777.0, (
        "tem que usar a janela escolhida, nao o default de 30 dias"
    )


async def test_resumo_bate_com_a_listagem_no_mesmo_periodo(client, auth_headers, service_headers):
    """Card e tabela nao podem divergir -- foi a queixa literal ('nao batem')."""
    hoje = date.today()
    amanha = hoje + timedelta(days=1)
    if amanha.month != hoje.month:
        pytest.skip("ultimo dia do mes")

    await _criar(client, service_headers, valor="1834.61", data_competencia=str(hoje))
    await _criar(client, service_headers, valor="5000.00", data_competencia=str(amanha))

    resumo = await client.get(
        "/api/dashboard/resumo", params={"periodo": "mes_atual"}, headers=auth_headers
    )
    primeiro = hoje.replace(day=1)
    ultimo = (primeiro + timedelta(days=32)).replace(day=1) - timedelta(days=1)
    listagem = await client.get(
        "/api/transacoes",
        params={"tipo": "entrada", "inicio": str(primeiro), "fim": str(ultimo), "page_size": 100},
        headers=auth_headers,
    )

    soma_tabela = sum(float(i["valor"]) for i in listagem.json()["items"])
    assert float(resumo.json()["entradas"]) == soma_tabela
