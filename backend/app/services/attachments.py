"""Servico de anexos: salva arquivo em disco e cria registro attachments."""
from __future__ import annotations

import uuid
from pathlib import Path

from app.config import get_settings
from app.models.attachment import Attachment

settings = get_settings()


def _ensure_dir() -> Path:
    path = Path(settings.attachments_dir)
    path.mkdir(parents=True, exist_ok=True)
    return path


async def salvar_anexo_em_disco(*, nome_original: str, conteudo: bytes, tipo_mime: str) -> tuple[str, int]:
    """Salva os bytes em disco com nome unico e devolve (caminho_absoluto, tamanho_bytes)."""
    pasta = _ensure_dir()
    extensao = Path(nome_original).suffix
    nome_unico = f"{uuid.uuid4().hex}{extensao}"
    caminho = pasta / nome_unico
    caminho.write_bytes(conteudo)
    return str(caminho), len(conteudo)


def construir_attachment(*, caminho_arquivo: str, tipo_mime: str, tamanho_bytes: int) -> Attachment:
    return Attachment(caminho_arquivo=caminho_arquivo, tipo_mime=tipo_mime, tamanho_bytes=tamanho_bytes)
