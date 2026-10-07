"""Allowlist de numeros do whatsapp e respeitada onde relevante (criterio de aceite)."""
import pytest

from app.services.settings_service import atualizar_config_geral, numero_autorizado

pytestmark = pytest.mark.asyncio


async def test_sem_configuracao_qualquer_numero_e_permitido(session):
    assert await numero_autorizado(session, "5511999990000") is True


async def test_com_allowlist_numero_presente_e_permitido(session):
    await atualizar_config_geral(session, novos_valores={"whatsapp_numeros_autorizados": ["5511999990000"]})
    assert await numero_autorizado(session, "5511999990000") is True


async def test_com_allowlist_numero_ausente_e_negado(session):
    await atualizar_config_geral(session, novos_valores={"whatsapp_numeros_autorizados": ["5511999990000"]})
    assert await numero_autorizado(session, "5511888887777") is False


async def test_endpoint_service_rejeita_numero_fora_da_allowlist(client, service_headers, session):
    await atualizar_config_geral(session, novos_valores={"whatsapp_numeros_autorizados": ["5511999990000"]})

    headers_bloqueado = {**service_headers, "X-Whatsapp-Numero": "5511000000000"}
    resp = await client.get("/service/saldo", headers=headers_bloqueado)
    assert resp.status_code == 403


async def test_endpoint_service_aceita_numero_dentro_da_allowlist(client, service_headers, session):
    await atualizar_config_geral(session, novos_valores={"whatsapp_numeros_autorizados": ["5511999990000"]})

    headers_permitido = {**service_headers, "X-Whatsapp-Numero": "5511999990000"}
    resp = await client.get("/service/saldo", headers=headers_permitido)
    assert resp.status_code == 200


async def test_endpoint_service_sem_header_numero_nao_e_bloqueado_mesmo_com_allowlist(
    client, service_headers, session
):
    """Chamadas sem X-Whatsapp-Numero (ex: rotinas internas) nao sao afetadas pela allowlist."""
    await atualizar_config_geral(session, novos_valores={"whatsapp_numeros_autorizados": ["5511999990000"]})
    resp = await client.get("/service/saldo", headers=service_headers)
    assert resp.status_code == 200
