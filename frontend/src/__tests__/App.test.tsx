import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import App from '@/App'

describe('App', () => {
  it('renderiza sem quebrar e redireciona para /login quando não autenticado', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>,
    )

    // Sem usuário/refreshToken no localStorage (jsdom limpo), a rota raiz
    // deve redirecionar para /login, que renderiza o formulário de entrada.
    expect(await screen.findByRole('heading', { name: /gestor financeiro ia/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /entrar/i })).toBeInTheDocument()
  })
})
