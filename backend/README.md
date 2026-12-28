# Backend -- Gestor Financeiro IA

Camada **deterministica** do assistente financeiro PJ: FastAPI + SQLModel + PostgreSQL
(driver async `asyncpg`) + Alembic. Nenhum calculo de saldo/status/duplicidade e feito
pelo agente de IA -- tudo que envolve dinheiro ou regra de negocio passa por aqui.

## Stack

- Python 3.11, FastAPI, SQLModel (sobre SQLAlchemy 2.x async)
- PostgreSQL via `asyncpg`; migrations com Alembic (modo async)
- Auth JWT (access + refresh) com hashing de senha **argon2** (`argon2-cffi`)
- APScheduler embutido no processo (job de hora em hora + job diario)
- Testes com `pytest` + `pytest-asyncio` + `httpx` (ASGITransport, sem subir servidor real)

## Estrutura

```
backend/
  app/
    models/       # SQLModel (tabelas)
    schemas/       # Pydantic (request/response)
    routers/       # /auth, /service/*, /api/*, /health
    services/      # regras de negocio (status, duplicidade, saldo, jobs, analytics)
    config.py       # Settings (pydantic-settings, le .env)
    database.py      # engine + session async
    security.py      # argon2 + JWT
    deps.py          # dependencies de auth (JWT usuario vs SERVICE_TOKEN)
    scheduler.py     # APScheduler (jobs deterministicos)
    main.py          # monta app + routers + lifespan
  alembic/           # migrations (schema inicial + seed de categorias)
  tests/             # pytest (110 testes)
  scripts/
    create_admin.py  # bootstrap do 1o usuario do dashboard
  Dockerfile         # multi-stage, imagem final enxuta
  pyproject.toml
  .env.example
```

## Contrato de API (resumo)

- `POST /auth/login`, `POST /auth/refresh` -- autenticacao do dashboard (JWT).
- `/api/*` -- consumido pelo dashboard React, exige `Authorization: Bearer <jwt_usuario>`.
- `/service/*` -- consumido pelo servidor MCP / agente de IA, exige
  `Authorization: Bearer <SERVICE_TOKEN>` (token estatico, env var `SERVICE_TOKEN`).
  Os dois mecanismos de auth sao mutuamente exclusivos: um JWT de usuario e
  **rejeitado** em `/service/*` e o `SERVICE_TOKEN` e **rejeitado** em `/api/*`.
- `GET /health` -- sem autenticacao (healthcheck do Docker / do servidor MCP).

Detalhes completos dos campos e regras de negocio (status calculado, duplicidade por
`chave_nfe`, sugestao de categoria, etc.) estao nos docstrings de `app/services/*.py`.

## Rodando localmente (sem Docker)

Pre-requisitos: Python 3.11+, um Postgres acessível (local ou em container), `uv` (ou `pip`).

```bash
cd backend
uv venv .venv && source .venv/bin/activate
uv pip install -e ".[dev]"

cp .env.example .env
# edite .env: DATABASE_URL, JWT_SECRET, SERVICE_TOKEN (nunca use os valores de exemplo em producao)

# sobe um Postgres descartavel, se nao tiver um:
docker run -d --name gestor-fin-pg -e POSTGRES_USER=gestor -e POSTGRES_PASSWORD=gestor \
  -e POSTGRES_DB=gestor_financeiro -p 5432:5432 postgres:16-alpine

# roda as migrations (cria schema + seed de categorias)
alembic upgrade head

# cria o primeiro usuario do dashboard (nao ha endpoint publico de registro, de proposito)
python -m scripts.create_admin voce@empresa.com "sua-senha-aqui"

# sobe a API com reload
uvicorn app.main:app --reload
```

A API fica em `http://localhost:8000` (`/docs` para o Swagger UI).

### Rodando a suite de testes

Os testes usam o MESMO `DATABASE_URL` configurado no ambiente, mas criam/derrubam o
schema a cada teste (`SQLModel.metadata.create_all`/`drop_all`) -- **use um banco de
teste separado do de desenvolvimento** para nao perder dados:

```bash
export DATABASE_URL="postgresql+asyncpg://gestor:gestor@localhost:5432/gestor_financeiro_test"
export JWT_SECRET="qualquer-valor-com-32-bytes-ou-mais-para-testes"
export SERVICE_TOKEN="qualquer-valor-para-testes"
export DISABLE_SCHEDULER=true   # evita o APScheduler competir com o event loop dos testes

# crie o banco de teste uma vez:
docker exec -it <container-do-postgres> psql -U gestor -d postgres -c "CREATE DATABASE gestor_financeiro_test;"

pytest tests/ -v
```

## Rodando via Docker

```bash
cd backend
docker build -t gestor-financeiro-backend .

# Postgres (se ainda nao tiver um):
docker network create gestor-fin-net
docker run -d --name gestor-fin-pg --network gestor-fin-net \
  -e POSTGRES_USER=gestor -e POSTGRES_PASSWORD=gestor -e POSTGRES_DB=gestor_financeiro \
  postgres:16-alpine

docker run -d --name gestor-fin-api --network gestor-fin-net \
  -e DATABASE_URL="postgresql+asyncpg://gestor:gestor@gestor-fin-pg:5432/gestor_financeiro" \
  -e JWT_SECRET="troque-por-um-segredo-forte" \
  -e SERVICE_TOKEN="troque-por-um-token-de-servico-forte" \
  -p 8000:8000 \
  -v gestor-fin-attachments:/data/attachments \
  gestor-financeiro-backend
```

O `CMD` da imagem roda `alembic upgrade head` automaticamente antes de subir o
`uvicorn` -- toda vez que o container inicia, o schema fica em dia. O volume
`/data/attachments` persiste as fotos de notas/recibos enviadas via `/service/anexos`.

Para criar o primeiro usuario do dashboard dentro do container ja rodando:

```bash
docker exec -it gestor-fin-api python -m scripts.create_admin voce@empresa.com "sua-senha-aqui"
```

## Variaveis de ambiente (`.env.example`)

| Variavel | Descricao |
|---|---|
| `DATABASE_URL` | String de conexao async (`postgresql+asyncpg://...`) |
| `JWT_SECRET` | Segredo HS256 para assinar os JWT do dashboard (32+ bytes) |
| `JWT_ALGORITHM` | Default `HS256` |
| `JWT_ACCESS_EXPIRE_MINUTES` | Expiracao do access token (default 30) |
| `JWT_REFRESH_EXPIRE_DAYS` | Expiracao do refresh token (default 7) |
| `SERVICE_TOKEN` | Token estatico usado pelo servidor MCP em `/service/*` |
| `ATTACHMENTS_DIR` | Pasta onde os anexos sao salvos (`/data/attachments` no Docker) |
| `CORS_ORIGINS` | Dominios do dashboard separados por virgula, ou `*` |
| `DISABLE_SCHEDULER` | `true` desliga o APScheduler (usado em testes) |

## Rotinas deterministicas (APScheduler)

- A cada hora: marca como `atrasado` toda transacao `pendente` com `vencimento < hoje`.
- Diariamente (00:05): gera lancamentos a partir de `recurring_rules` ativas cujo
  `dia_do_mes` bate com o dia corrente (idempotente -- nao duplica no mesmo mes).
- `app/services/analytics.py` expoe `detectar_gasto_fora_padrao` (valor >
  media + 2*desvio padrao da categoria nos ultimos 90 dias) como funcao reutilizavel,
  pronta para outro servico chamar; ainda nao e um endpoint.
