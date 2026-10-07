# Nota de segurança — `npm audit` do frontend

`npm audit` reporta 15 vulnerabilidades (2 critical, 6 high, 7 moderate).
Nenhuma foi ignorada por preguiça: cada uma foi verificada. Resumo da análise.

## Conclusão curta

13 das 15 são **dev/build-only** — não entram no bundle que vai para o navegador,
não rodam em produção, e só seriam exploráveis por quem já tivesse acesso à máquina
de desenvolvimento. As 2 que chegam em produção (`react-router`/`react-router-dom`)
**não têm as precondições de exploração neste app**.

Verificado mecanicamente, não por leitura:

```bash
npm ls --omit=dev --all --json   # arvore real de producao
```

Resultado: só `react-router` e `react-router-dom` aparecem na árvore de produção.
`vitest`, `tinypool`, `vite`, `esbuild`, `tailwindcss`, `braces`, `chokidar`,
`micromatch`, `fast-glob`, `postcss-*`, `vite-node`, `@vitest/mocker` são todos
dev-only.

## As 2 de produção, uma a uma

### `react-router` — Open redirect via backslash em `<Link>`/`useNavigate`

**Não se aplica.** A precondição é navegar para uma URL vinda de input do usuário.
Neste app todas as navegações são rotas literais fixas (`/dashboard`, `/lancamentos`,
`/ajustes`, `navigate(-1)`). Não há nenhuma navegação construída a partir de
query string, campo de formulário ou dado de API.

Conferido com:
```bash
grep -rn "navigate(\|<Link" src/ --include=*.tsx --include=*.ts \
  | grep -viE "navigate\(['\"\`]/|to=['\"]/|navigate\(-1\)"
```
(saída vazia = nenhuma navegação não-literal)

### `react-router` — Arbitrary Constructor Injection via `deserializeErrors()` (SSR)

**Não se aplica.** O advisory é específico de hidratação SSR. Este app é SPA pura
servida como estático pelo nginx — não há `hydrateRoot`, `renderToString`,
`StaticRouter` nem `createStaticHandler` em lugar nenhum do código.

## Por que não foi corrigido com `npm audit fix --force`

`6.30.6` já é a última versão da linha 6.x — **não existe patch sem trocar para a v7**,
que é major quebrado (muda API de rotas, `future` flags, etc.). Trocar de major por
duas advisories que comprovadamente não se aplicam troca um risco teórico por um
risco real de quebrar o app.

Mesma lógica para `vitest@5` e `vite@8`: majors quebrados, para corrigir falhas que
só afetam a máquina de dev.

`npm audit fix` (o seguro, sem `--force`) foi executado — não alterou nada, porque
todos os fixes restantes são major.

## Quando revisitar

- Se algum dia este app passar a fazer **SSR**, o advisory de `deserializeErrors()`
  passa a valer de verdade → subir para a v7 na hora.
- Se alguma tela passar a **navegar para URL vinda do usuário** (ex.: `?redirect=`
  depois do login), o open redirect passa a valer → subir para a v7 ou sanitizar a URL.
- Quando a v7 do react-router já estiver madura no projeto, migrar sem pressa.
- `vite`/`vitest`: subir junto da próxima manutenção de dependências, sem urgência.

## Como reproduzir esta análise

```bash
cd frontend
npm audit --json | python3 -m json.tool | less   # detalhe das advisories
npm ls --omit=dev --all                          # o que realmente vai pra producao
```
