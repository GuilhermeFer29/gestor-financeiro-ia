# Gestor Financeiro IA — Frontend

Dashboard financeiro PJ (React 18 + TypeScript + Vite) que consome a API FastAPI do
`gestor-financeiro-ia`: resumo e gráficos financeiros, lançamentos com edição inline,
regras de classificação aprendidas, lançamentos recorrentes e configurações gerais.

## Stack

- React 18 + TypeScript + Vite 5
- React Router 6 (rotas protegidas por `RequireAuth`)
- TanStack Query 5 (cache/fetch de dados do servidor)
- Zustand 5 (estado de UI: auth, tema, filtros)
- Tailwind CSS 3 (tema claro/escuro via classe `dark`)
- Recharts 2 (gráficos do dashboard)
- Vitest + Testing Library (smoke tests)

## Comandos

```bash
npm install        # instala as dependências

npm run dev         # sobe o Vite dev server em http://localhost:5173
npm run build        # tsc --noEmit && vite build -> gera frontend/dist/
npm run preview     # serve o build de produção localmente (porta 4173)
npm run typecheck    # tsc --noEmit (sem emitir arquivos)
npm run test         # roda a suíte de testes (vitest run)
```

## Variáveis de ambiente

Crie um `.env.development` na raiz do `frontend/` (veja `.env.example` como referência).
Nunca commite um `.env.development` com segredos reais — ele já está no `.gitignore`.

| Variável              | Obrigatória | Descrição                                                                                                   |
| --------------------- | :---------: | ------------------------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`   |     Sim     | URL base da API FastAPI (ex: `http://localhost:8000`). Em produção é **inlinada no bundle** no momento do `npm run build` — não há leitura em runtime. |
| `VITE_USE_MOCKS`      |     Não     | `"true"` liga a camada de mocks em memória (`src/api/mocks`), permitindo rodar o app por inteiro sem o backend real. Use `"false"` (ou omita) para falar com a API de verdade. Login demo em modo mock: `demo@empresa.com` / `demo123`. |

## Estrutura

```
src/
  api/            client HTTP (fetch + refresh automático de token) e um arquivo por recurso
  api/mocks/      dataset determinístico + "backend" em memória (dev sem backend real)
  stores/         Zustand: authStore, themeStore, dashboardFiltersStore, transacoesFiltersStore
  hooks/          hooks TanStack Query por recurso (useAuth, useDashboard, useTransacoes, ...)
  components/ui/  kit base (Button, Card, Modal, ConfirmDialog, Toast, ...)
  components/dashboard/   cards de resumo, filtros globais, insights, 6 gráficos Recharts
  components/transacoes/  tabela de lançamentos com edição inline, paginação, export CSV
  components/ajustes/     CRUD de categorias, regras (leitura), CRUD de recorrentes, config geral
  pages/          DashboardPage, TransacoesPage, AjustesPage, LoginPage
  routes/         RequireAuth (guard de rota)
  types/          tipos TS espelhando o contrato da API
  lib/            format.ts, constants.ts, queryClient.ts, clsx.ts
```

## Rotas

| Rota                     | Acesso    | Descrição                                                        |
| ------------------------ | --------- | ----------------------------------------------------------------- |
| `/login`                 | Pública   | Formulário de login                                                |
| `/dashboard`             | Protegida | Resumo financeiro, filtros globais, insights e gráficos            |
| `/transacoes`            | Protegida | Tabela de lançamentos com edição inline, filtros, paginação, export CSV |
| `/ajustes/categorias`    | Protegida | CRUD de categorias                                                 |
| `/ajustes/regras`        | Protegida | Regras de classificação fornecedor → categoria (somente leitura)  |
| `/ajustes/recorrentes`   | Protegida | CRUD de lançamentos recorrentes (criar/editar/pausar/excluir)      |
| `/ajustes/configuracoes` | Protegida | Números autorizados no WhatsApp e horário de alertas               |
| `/`                      | —         | Redireciona para `/dashboard` (autenticado) ou `/login` (anônimo) |

Rotas protegidas exigem sessão ativa (`RequireAuth`); qualquer caminho desconhecido
cai no redirect da raiz.

## Autenticação

- `POST /auth/login` (email + senha) retorna `access_token` + `refresh_token`.
- O `access_token` fica somente em memória (nunca em `localStorage`); o `refresh_token`
  é persistido para sobreviver a um F5.
- O client HTTP (`src/api/client.ts`) intercepta `401`, tenta `POST /auth/refresh`
  uma vez e repete a requisição original; se falhar, desloga o usuário.

## Observações importantes

- **Status de transação é sempre calculado pelo backend.** O frontend nunca envia nem
  calcula `status` — apenas exibe o que a API retorna.
- Em modo mock (`VITE_USE_MOCKS=true`), todo o app funciona ponta a ponta sem o backend
  real, com dados determinísticos (mesma seed a cada reload).
