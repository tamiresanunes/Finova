import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from './App.jsx'

describe('App', () => {
  it('renderiza a página inicial provisória', () => {
    render(
      <MemoryRouter initialEntries={['/qualquer-rota']}>
        <App />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: 'Finova' })).toBeInTheDocument()
  })
})
