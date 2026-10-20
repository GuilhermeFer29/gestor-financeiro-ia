"""Servidor MCP do Gestor Financeiro IA.

Ponte ENTRE o agente Hermes (que conversa no WhatsApp) e a API determinística
(FastAPI, em ../backend). Cada tool aqui e uma chamada HTTP fina para um
endpoint /service/* -- NENHUMA regra de negocio, calculo de saldo/status ou
deduplicacao vive neste arquivo. Se um dia uma tool parecer precisar de
logica alem de "montar o payload e chamar a API", essa logica pertence ao
backend, nao aqui.

Autenticacao: SERVICE_TOKEN estatico (env var), nunca o JWT de usuario do
dashboard -- os dois mecanismos sao mutuamente exclusivos na API.

Transporte: stdio (o Hermes inicia este processo e fala por stdin/stdout,
como qualquer MCP server local). Ver hermes/mcp-config.json na raiz do
projeto para o registro.
"""
from __future__ import annotations

import os
from datetime import date
from decimal import Decimal
from pathlib import Path
from typing import Any

import httpx
from dotenv import load_dotenv
from mcp.server.fastmcp import FastMCP

# O .env ao lado deste arquivo e a FONTE DA VERDADE do SERVICE_TOKEN.
#
# Dois detalhes que ja custaram um debug inteiro (403 "Token de servico
# invalido" em todas as 12 tools, com handshake e tools/list funcionando):
#
# 1. `load_dotenv()` sem argumento procura o .env subindo a partir do CWD. O
#    Hermes inicia este processo com o CWD da SESSAO, nao o da pasta mcp-tools,
#    entao o arquivo simplesmente nao era encontrado. Resolver o caminho a
#    partir de __file__ torna isso independente de onde o processo e iniciado.
#
# 2. `override=False` (o default) faz o .env PERDER para qualquer variavel ja
#    presente no ambiente. Bastava o shell que inicia o Hermes ter um
#    SERVICE_TOKEN exportado (ex.: de uma rodada de pytest) para o MCP falar com
#    a API usando o token errado e tomar 403 em tudo, sem nenhuma pista do
#    motivo. O arquivo do projeto tem de vencer.
load_dotenv(Path(__file__).resolve().parent / ".env", override=True)

API_BASE_URL = os.environ.get("GESTOR_API_BASE_URL", "http://localhost:8000")
SERVICE_TOKEN = os.environ.get("SERVICE_TOKEN")

if not SERVICE_TOKEN:
    raise RuntimeError(
        "SERVICE_TOKEN não configurado. Defina em mcp-tools/.env "
        "(mesmo valor usado pelo backend em docker-compose/.env)."
    )

mcp = FastMCP("gestor-financeiro")

_client = httpx.Client(
    base_url=API_BASE_URL,
    headers={"Authorization": f"Bearer {SERVICE_TOKEN}"},
    timeout=30.0,
)


def _call(method: str, path: str, **kwargs: Any) -> Any:
    """Chamada HTTP fina com erro legível para o agente (nunca engole falha)."""
    try:
        resp = _client.request(method, path, **kwargs)
    except httpx.ConnectError as exc:
        # Mensagem acionavel: sem isso o agente so via um traceback de socket e
        # podia concluir "nao tem lancamento" quando na verdade a API esta fora.
        raise RuntimeError(
            f"API do Gestor Financeiro inacessivel em {API_BASE_URL} ({exc}). "
            "Os containers provavelmente estao parados: rode "
            "`docker compose up -d` na pasta do projeto. NUNCA responda com um "
            "valor estimado enquanto a API estiver fora."
        ) from exc

    if resp.status_code in (401, 403):
        raise RuntimeError(
            f"API recusou o SERVICE_TOKEN ({resp.status_code}) em {method} {path}. "
            "O valor em mcp-tools/.env precisa ser IDENTICO ao do .env da raiz "
            "(que o container da API carrega). Confira tambem se nao existe um "
            "SERVICE_TOKEN exportado no shell sobrescrevendo o arquivo."
        )
    if resp.status_code >= 400:
        raise RuntimeError(
            f"API respondeu {resp.status_code} em {method} {path}: {resp.text}"
        )
    if resp.status_code == 204 or not resp.content:
        return {"ok": True}
    return resp.json()


# ---------------------------------------------------------------------------
# Lançamentos
# ---------------------------------------------------------------------------


@mcp.tool()
def criar_lancamento(
    tipo: str,
    valor: float,
    data_competencia: str,
    data_pagamento: str | None = None,
    vencimento: str | None = None,
    categoria_id: int | None = None,
    fornecedor: str | None = None,
    descricao: str | None = None,
    forma_pagamento: str | None = None,
    confianca: float | None = None,
    arquivo_id: int | None = None,
    chave_nfe: str | None = None,
) -> dict:
    """Grava um lançamento financeiro (entrada ou saída).

    Use depois que o usuário CONFIRMAR os dados extraídos da nota/recibo —
    nunca grave antes da confirmação. O status (pendente/pago/atrasado) é
    sempre calculado pela API a partir de data_pagamento/vencimento; não
    existe parâmetro de status aqui de propósito.

    tipo: "entrada" ou "saida".
    valor: positivo, em reais (ex.: 149.90).
    data_competencia: data do fato gerador, formato YYYY-MM-DD (obrigatória).
    data_pagamento: se já foi pago, formato YYYY-MM-DD; senão omita.
    vencimento: data limite de pagamento, formato YYYY-MM-DD; senão omita.
    chave_nfe: chave de acesso da NFe/NFCe, se disponível (ajuda a checar_duplicidade).
    """
    payload = {
        "tipo": tipo,
        "valor": str(Decimal(str(valor))),
        "data_competencia": data_competencia,
        "data_pagamento": data_pagamento,
        "vencimento": vencimento,
        "categoria_id": categoria_id,
        "fornecedor": fornecedor,
        "descricao": descricao,
        "forma_pagamento": forma_pagamento,
        "origem": "whatsapp",
        "confianca": confianca,
        "arquivo_id": arquivo_id,
        "chave_nfe": chave_nfe,
    }
    return _call("POST", "/service/lancamentos", json=payload)


@mcp.tool()
def checar_duplicidade(
    valor: float,
    data: str,
    fornecedor: str | None = None,
    chave_nfe: str | None = None,
) -> dict:
    """Verifica se um lançamento parecido já existe, ANTES de gravar.

    Chame sempre antes de criar_lancamento quando o usuário mandar uma nota —
    evita lançar a mesma compra duas vezes (ex.: foto enviada 2x por engano).
    data: formato YYYY-MM-DD.
    Retorna {"duplicado": bool, "lancamento_id": int|null}.
    """
    params: dict[str, Any] = {"valor": valor, "data": data}
    if fornecedor:
        params["fornecedor"] = fornecedor
    if chave_nfe:
        params["chave_nfe"] = chave_nfe
    return _call("GET", "/service/lancamentos/duplicidade", params=params)


@mcp.tool()
def sugerir_categoria(fornecedor: str | None = None, descricao: str | None = None) -> dict:
    """Sugere uma categoria com base no histórico de correções já aprendidas.

    Use antes de perguntar a categoria ao usuário — se a confiança vier alta,
    você pode propor a categoria em vez de perguntar do zero (mas sempre deixe
    o usuário confirmar ou corrigir).
    Retorna {"categoria_id": int|null, "categoria_nome": str|null, "confianca": float}.
    """
    params: dict[str, Any] = {}
    if fornecedor:
        params["fornecedor"] = fornecedor
    if descricao:
        params["descricao"] = descricao
    return _call("GET", "/service/categorias/sugestao", params=params)


@mcp.tool()
def registrar_correcao(fornecedor: str, categoria_id: int) -> dict:
    """Ensina a API: da próxima vez que vir esse fornecedor, sugira essa categoria.

    Chame sempre que o usuário corrigir a categoria que você sugeriu — é assim
    que o sistema fica mais preciso com o tempo, sem repetir a mesma pergunta.
    """
    return _call(
        "POST", "/service/regras/correcao", json={"fornecedor": fornecedor, "categoria_id": categoria_id}
    )


@mcp.tool()
def desfazer_ultimo() -> dict:
    """Remove o último lançamento que VOCÊ (agente) criou via WhatsApp.

    Use quando o usuário disser algo como "desfaz", "apaga esse último" ou
    "errei, cancela". Só afeta lançamentos com origem=whatsapp — nunca remove
    algo que o usuário editou manualmente pelo dashboard.
    Retorna {"ok": bool, "lancamento_removido": int|null}. ok=false significa
    que não havia nada para desfazer.
    """
    return _call("POST", "/service/desfazer-ultimo")


@mcp.tool()
def ultimos_lancamentos(n: int = 10) -> list[dict]:
    """Lista os últimos lançamentos (qualquer origem), mais recente primeiro.

    Use para responder "o que você registrou hoje?" ou para confirmar visualmente
    antes de um desfazer_ultimo.
    """
    return _call("GET", "/service/ultimos-lancamentos", params={"n": n})


# ---------------------------------------------------------------------------
# Consultas (saldo, resumo, contas)
# ---------------------------------------------------------------------------


@mcp.tool()
def consultar_saldo() -> dict:
    """Retorna o saldo atual e os totais de entradas/saídas (tudo-o-tempo).

    Nunca calcule saldo você mesmo a partir de lançamentos individuais —
    sempre chame esta tool; o cálculo oficial vive na API.
    Retorna {"saldo_atual": decimal, "entradas_total": decimal, "saidas_total": decimal}.
    """
    return _call("GET", "/service/saldo")


@mcp.tool()
def resumo_periodo(inicio: str, fim: str) -> dict:
    """Resumo financeiro de um período: entradas, saídas, resultado e por categoria.

    inicio, fim: formato YYYY-MM-DD (inclusive).
    Use para responder "como foi esse mês?" ou "quanto gastei em outubro?".
    """
    return _call("GET", "/service/resumo", params={"inicio": inicio, "fim": fim})


@mcp.tool()
def contas_a_vencer(dias: int = 7) -> list[dict]:
    """Lista contas pendentes com vencimento nos próximos N dias (default 7).

    Use para montar o alerta periódico de "contas a vencer" mandado no grupo.
    """
    return _call("GET", "/service/contas-a-vencer", params={"dias": dias})


@mcp.tool()
def contas_atrasadas() -> list[dict]:
    """Lista todas as contas com status atrasado (vencimento já passou, não pagas).

    Use para montar o alerta de "contas atrasadas" mandado no grupo.
    """
    return _call("GET", "/service/contas-atrasadas")


# ---------------------------------------------------------------------------
# Anexos e insights
# ---------------------------------------------------------------------------


@mcp.tool()
def salvar_anexo(caminho_arquivo_local: str, tipo_mime: str) -> dict:
    """Envia um arquivo (foto de nota/recibo) para a API e retorna seu ID.

    Chame ANTES de criar_lancamento quando o usuário mandar uma imagem/PDF —
    use o arquivo_id retornado aqui no campo arquivo_id de criar_lancamento.
    caminho_arquivo_local: caminho no disco onde o Hermes já salvou o anexo
    recebido do WhatsApp (o arquivo em si nunca sai da sua máquina além
    deste upload interno para a API, que também roda localmente).
    """
    with open(caminho_arquivo_local, "rb") as fh:
        filename = os.path.basename(caminho_arquivo_local)
        files = {"file": (filename, fh, tipo_mime)}
        # multipart: não usar json=, o httpx monta o Content-Type sozinho.
        resp = _client.post("/service/anexos", files=files)
    if resp.status_code >= 400:
        raise RuntimeError(f"API respondeu {resp.status_code} em POST /service/anexos: {resp.text}")
    return resp.json()


@mcp.tool()
def publicar_insights(insights: list[dict]) -> dict:
    """Publica achados automáticos para aparecerem no dashboard (seção Insights).

    Cada item de `insights` deve ter pelo menos {"titulo": str, "descricao": str};
    campos extras que o schema aceitar passam direto. Use para gastos fora do
    padrão, resumos semanais ou qualquer observação que valha guardar.
    """
    return _call("POST", "/service/insights", json={"lista": insights})


def main() -> None:
    mcp.run(transport="stdio")


if __name__ == "__main__":
    main()
