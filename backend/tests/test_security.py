"""Testes de seguranca: hash de senha (argon2) e JWT (access/refresh)."""
import time

import pytest

from app.security import (
    TokenError,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)


def test_hash_password_gera_hash_diferente_da_senha_original():
    hash_gerado = hash_password("minha-senha-123")
    assert hash_gerado != "minha-senha-123"
    assert hash_gerado.startswith("$argon2")


def test_verify_password_aceita_senha_correta():
    hash_gerado = hash_password("minha-senha-123")
    assert verify_password("minha-senha-123", hash_gerado) is True


def test_verify_password_rejeita_senha_incorreta():
    hash_gerado = hash_password("minha-senha-123")
    assert verify_password("senha-errada", hash_gerado) is False


def test_access_token_decodifica_com_type_access():
    token = create_access_token(user_id=42, email="dono@empresa.com")
    payload = decode_token(token)
    assert payload["sub"] == "42"
    assert payload["type"] == "access"
    assert payload["email"] == "dono@empresa.com"


def test_refresh_token_decodifica_com_type_refresh():
    token = create_refresh_token(user_id=42)
    payload = decode_token(token)
    assert payload["sub"] == "42"
    assert payload["type"] == "refresh"


def test_decode_token_invalido_levanta_token_error():
    with pytest.raises(TokenError):
        decode_token("token.invalido.aqui")


def test_decode_token_adulterado_levanta_token_error():
    token = create_access_token(user_id=1, email="a@b.com")
    adulterado = token[:-3] + "xyz"
    with pytest.raises(TokenError):
        decode_token(adulterado)
