"""Autenticacao: /service/* rejeita JWT de usuario; /api/* rejeita SERVICE_TOKEN;
ambos rejeitam token ausente/invalido (criterio de aceite critico do contrato).
"""
import pytest

from app.config import get_settings

pytestmark = pytest.mark.asyncio

settings = get_settings()


async def test_service_endpoint_aceita_service_token(client, service_headers):
    resp = await client.get("/service/saldo", headers=service_headers)
    assert resp.status_code == 200


async def test_service_endpoint_rejeita_jwt_de_usuario(client, auth_headers):
    resp = await client.get("/service/saldo", headers=auth_headers)
    assert resp.status_code == 403


async def test_service_endpoint_rejeita_token_ausente(client):
    resp = await client.get("/service/saldo")
    assert resp.status_code == 401


async def test_service_endpoint_rejeita_token_invalido(client):
    resp = await client.get("/service/saldo", headers={"Authorization": "Bearer token-qualquer-invalido"})
    assert resp.status_code == 403


async def test_api_endpoint_aceita_jwt_de_usuario(client, auth_headers):
    resp = await client.get("/api/categorias", headers=auth_headers)
    assert resp.status_code == 200


async def test_api_endpoint_rejeita_service_token(client, service_headers):
    resp = await client.get("/api/categorias", headers=service_headers)
    assert resp.status_code == 401


async def test_api_endpoint_rejeita_token_ausente(client):
    resp = await client.get("/api/categorias")
    assert resp.status_code == 401


async def test_api_endpoint_rejeita_token_invalido(client):
    resp = await client.get("/api/categorias", headers={"Authorization": "Bearer lixo.invalido.aqui"})
    assert resp.status_code == 401


async def test_api_endpoint_rejeita_refresh_token_no_lugar_de_access_token(client, usuario_teste):
    from app.security import create_refresh_token

    refresh = create_refresh_token(usuario_teste.id)
    resp = await client.get("/api/categorias", headers={"Authorization": f"Bearer {refresh}"})
    assert resp.status_code == 401


async def test_health_nao_exige_autenticacao(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}
