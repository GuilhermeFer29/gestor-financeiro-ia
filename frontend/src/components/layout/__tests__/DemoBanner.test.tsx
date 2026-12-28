import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DemoBanner } from '@/components/layout/DemoBanner'

describe('DemoBanner', () => {
  it('avisa que os dados são fictícios e leva de volta ao portfólio', () => {
    render(<DemoBanner />)

    expect(screen.getByText(/dados fictícios/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /voltar ao portfólio/i })).toHaveAttribute(
      'href',
      'https://guilhermeport.pro/projetos/gestor-financeiro',
    )
  })
})
