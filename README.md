# Gestor Financeiro IA

Assistente financeiro para empresas pequenas (PJ). A pessoa manda uma mensagem ou a foto de uma nota no WhatsApp, a IA entende e lança. Um painel web mostra saldo, contas a vencer e gráficos.

Este repositório tem a API, o painel e o servidor MCP. O agente que conversa no WhatsApp e lê as fotos é externo (uso o Hermes) e se conecta pelo MCP; qualquer agente compatível serve.

**A regra que guia o projeto: a IA conversa e classifica, mas nunca faz conta.** Saldo, vencimento e duplicidade são sempre calculados pelo backend, com testes. Um modelo de linguagem pode errar uma soma, e em finanças um número errado custa caro.

![Painel com saldo, entradas, saídas, contas em atraso e gráficos](docs/painel.png)

![Tabela de lançamentos com edição direta e filtros](docs/lancamentos.png)

<sub>Telas do modo demonstração, com dados fictícios.</sub>

## Veja funcionando

**[Abra a demonstração](https://gestor-financeiro-demo.web.app)**: o acesso já vem preenchido, é só clicar em Entrar. Ela roda inteira no navegador, sem banco nem servidor, com dados fictícios.

Para rodar na sua máquina:

```bash
cd frontend
npm install
npm run dev
```

Abra `http://localhost:5173` e entre com `demo@empresa.com` / `demo123`.

## Como funciona

```mermaid
flowchart LR
    Z[WhatsApp] <--> A[Agente de IA<br/>externo]
    A -- 12 ferramentas MCP --> M[Servidor MCP]
    M -- "/service/* com token de serviço" --> B[API FastAPI<br/>regras e cálculos]
    P[Painel React] -- "/api/* com login JWT" --> B
    B <--> D[(PostgreSQL)]
```

O servidor MCP é uma camada fina: cada ferramenta é uma chamada HTTP, sem regra de negócio. Se não conseguir falar com a API, ele devolve um erro que instrui o agente a **não responder com valor estimado**.

| Ferramentas do agente | Para quê |
|---|---|
| `criar_lancamento`, `desfazer_ultimo`, `ultimos_lancamentos` | Lançar e corrigir |
| `checar_duplicidade` | Evitar lançar a mesma nota duas vezes |
| `sugerir_categoria`, `registrar_correcao` | Classificar e aprender com a correção |
| `consultar_saldo`, `resumo_periodo` | Responder perguntas sobre o dinheiro |
| `contas_a_vencer`, `contas_atrasadas` | Avisar sobre vencimentos |
| `salvar_anexo`, `publicar_insights` | Guardar notas e publicar análises no painel |

## Decisões técnicas

- **Situação calculada, nunca digitada.** Pago, pendente ou atrasado sai das datas de pagamento e vencimento. Ninguém grava "atrasado" à mão, nem o agente nem o painel.
- **Duplicidade em duas etapas.** Primeiro pela chave da nota fiscal; depois por fornecedor, valor e data iguais.
- **Classificação que aprende sem treinar modelo.** Cada correção vira uma regra por fornecedor, e a confiança sobe a cada registro, até o limite de 98%.
- **Duas autenticações que não se misturam.** O login do painel é recusado nas rotas do agente, e o token do agente é recusado nas rotas do painel.
- **Rotas do agente fora da internet.** O proxy responde 404 para `/service/*`; só um processo na própria máquina chega até elas.

## Tecnologias

| Parte | O que usa |
|---|---|
| API | Python 3.11, FastAPI, SQLModel, PostgreSQL 16, Alembic, APScheduler |
| Segurança | JWT com renovação, senhas com argon2 |
| Agente | Servidor MCP em Python (FastMCP) |
| Painel | React 18, TypeScript, Vite, TanStack Query, Zustand, Tailwind, Recharts |
| Infraestrutura | Docker Compose e Caddy |

## Testes

- **Backend: 110 testes** com pytest, contra um PostgreSQL de verdade. Cobrem saldo, situação, duplicidade, classificação, migrações, tarefas agendadas e a separação das autenticações.
- **Frontend: 4 testes** de fumaça com Vitest. É a parte que mais precisa crescer.

```bash
cd frontend && npm test
```

Os testes do backend precisam de um banco separado; o passo a passo está em [backend/README.md](backend/README.md).

## Rodar o sistema completo

```bash
cp .env.example .env        # preencha as senhas e os tokens
docker compose up -d --build
docker exec -it gestor-fin-api python -m scripts.create_admin voce@empresa.com "sua-senha"
```

O painel abre em `http://localhost:5556`. Para ligar um agente, instale `mcp-tools/requirements.txt`, copie `mcp-tools/.env.example` para `mcp-tools/.env`, use o mesmo `SERVICE_TOKEN` e registre `mcp-tools/server.py` como servidor MCP (stdio).

Para publicar a demonstração: `npm run build:demo` e `npx firebase-tools deploy --only hosting`, dentro de `frontend/`.

Mais detalhes: [backend](backend/README.md) e [frontend](frontend/README.md).

## Autoria

Feito por Guilherme Fernandes do Bem. Conheça os outros projetos em [guilhermeport.pro](https://guilhermeport.pro/projetos/gestor-financeiro).
