"""POST /auth/login e POST /auth/refresh (fluxo completo do dashboard)."""
import pytest

pytestmark = pytest.mark.asyncio


async def test_login_com_credenciais_corretas_retorna_tokens(client, usuario_teste):
    resp = await client.post(
        "/auth/login", json={"email": "dono@empresa.com", "senha": "senha-super-secreta-123"}
    )
    assert resp.status_code == 200
    body = resp.json()
    assert "access_token" in body
    assert "refresh_token" in body


async def test_login_com_senha_errada_retorna_401(client, usuario_teste):
    resp = await client.post("/auth/login", json={"email": "dono@empresa.com", "senha": "senha-errada"})
    assert resp.status_code == 401


async def test_login_com_email_inexistente_retorna_401(client):
    resp = await client.post("/auth/login", json={"email": "naoexiste@empresa.com", "senha": "qualquer"})
    assert resp.status_code == 401


async def test_refresh_com_token_valido_retorna_novo_access_token(client, usuario_teste):
    login_resp = await client.post(
        "/auth/login", json={"email": "dono@empresa.com", "senha": "senha-super-secreta-123"}
    )
    refresh_token = login_resp.json()["refresh_token"]

    resp = await client.post("/auth/refresh", json={"refresh_token": refresh_token})
    assert resp.status_code == 200
    assert "access_token" in resp.json()


async def test_refresh_com_token_invalido_retorna_401(client):
    resp = await client.post("/auth/refresh", json={"refresh_token": "token-invalido"})
    assert resp.status_code == 401


async def test_refresh_com_access_token_no_lugar_de_refresh_retorna_401(client, usuario_teste):
    login_resp = await client.post(
        "/auth/login", json={"email": "dono@empresa.com", "senha": "senha-super-secreta-123"}
    )
    access_token = login_resp.json()["access_token"]

    resp = await client.post("/auth/refresh", json={"refresh_token": access_token})
    assert resp.status_code == 401


async def test_trocar_senha_com_senha_atual_correta_permite_logar_com_a_nova(client, usuario_teste):
    login_resp = await client.post(
        "/auth/login", json={"email": "dono@empresa.com", "senha": "senha-super-secreta-123"}
    )
    access_token = login_resp.json()["access_token"]

    resp = await client.patch(
        "/auth/senha",
        json={"senha_atual": "senha-super-secreta-123", "senha_nova": "nova-senha-456"},
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert resp.status_code == 200
    assert resp.json()["ok"] is True

    # senha antiga nao loga mais
    resp_antiga = await client.post(
        "/auth/login", json={"email": "dono@empresa.com", "senha": "senha-super-secreta-123"}
    )
    assert resp_antiga.status_code == 401

    # senha nova loga normalmente
    resp_nova = await client.post(
        "/auth/login", json={"email": "dono@empresa.com", "senha": "nova-senha-456"}
    )
    assert resp_nova.status_code == 200


async def test_trocar_senha_com_senha_atual_errada_retorna_401_e_nao_muda_nada(client, usuario_teste):
    login_resp = await client.post(
        "/auth/login", json={"email": "dono@empresa.com", "senha": "senha-super-secreta-123"}
    )
    access_token = login_resp.json()["access_token"]

    resp = await client.patch(
        "/auth/senha",
        json={"senha_atual": "senha-errada-qualquer", "senha_nova": "nova-senha-456"},
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert resp.status_code == 401

    # senha original continua valendo
    resp_login = await client.post(
        "/auth/login", json={"email": "dono@empresa.com", "senha": "senha-super-secreta-123"}
    )
    assert resp_login.status_code == 200


async def test_trocar_senha_sem_token_retorna_401(client):
    resp = await client.patch(
        "/auth/senha", json={"senha_atual": "x", "senha_nova": "y"}
    )
    assert resp.status_code == 401


async def test_trocar_senha_com_service_token_e_rejeitado(client, usuario_teste):
    import os

    resp = await client.patch(
        "/auth/senha",
        json={"senha_atual": "senha-super-secreta-123", "senha_nova": "nova-senha-456"},
        headers={"Authorization": f"Bearer {os.environ['SERVICE_TOKEN']}"},
    )
    assert resp.status_code == 401
