"""Contrato de /health e /health/scheduler.

O endpoint de scheduler existe para ser OBSERVAVEL: sem ele nao ha como provar,
de fora, que o APScheduler subiu dentro do uvicorn. Importar `app.scheduler` em
outro processo (`docker compose exec`) cria um objeto novo que sempre responde
`running=False`, e os jobs so logam quando tem trabalho -- os dois sinais que
pareciam "scheduler morto" quando ele estava saudavel.
"""
import pytest

pytestmark = pytest.mark.asyncio


async def test_health_simples_nao_exige_auth(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


async def test_health_scheduler_expoe_estado_e_jobs(client):
    """O payload tem de trazer os 3 campos que tornam o diagnostico possivel."""
    resp = await client.get("/health/scheduler")
    assert resp.status_code == 200

    corpo = resp.json()
    assert set(corpo) == {"disable_scheduler", "running", "jobs"}
    assert isinstance(corpo["disable_scheduler"], bool)
    assert isinstance(corpo["running"], bool)
    assert isinstance(corpo["jobs"], list)


async def test_health_scheduler_desligado_na_suite(client):
    """Nos testes DISABLE_SCHEDULER=true, entao nao pode haver job agendado.

    Trava a garantia de que a suite nunca compete com o event loop nem depende
    de um Postgres ativo em background.
    """
    corpo = (await client.get("/health/scheduler")).json()
    assert corpo["disable_scheduler"] is True
    assert corpo["running"] is False
    assert corpo["jobs"] == []


async def test_health_scheduler_nao_exige_autenticacao(client):
    """Sem auth de proposito: e o endpoint usado para diagnosticar a infra."""
    resp = await client.get("/health/scheduler")
    assert resp.status_code not in (401, 403)
