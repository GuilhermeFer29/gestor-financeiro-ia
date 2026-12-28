const PORTFOLIO_URL = 'https://guilhermeport.pro/projetos/gestor-financeiro'

/** Faixa do modo demonstracao: deixa claro que nada ali e real nem fica salvo. */
export function DemoBanner() {
  return (
    <aside
      aria-label="Aviso de demonstração"
      className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-sky-900 px-4 py-2 text-center text-xs text-white"
    >
      <span>Demonstração com dados fictícios. O que você mudar some ao recarregar a página.</span>
      <a href={PORTFOLIO_URL} className="font-medium underline underline-offset-2">
        Voltar ao portfólio
      </a>
    </aside>
  )
}
