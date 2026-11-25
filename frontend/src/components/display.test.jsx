import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Badge from './Badge/Badge.jsx'
import Button from './Button/Button.jsx'
import Card from './Card/Card.jsx'
import EmptyState from './EmptyState/EmptyState.jsx'
import ProgressBar from './ProgressBar/ProgressBar.jsx'
import Skeleton from './Skeleton/Skeleton.jsx'
import Spinner from './Spinner/Spinner.jsx'

describe('Card', () => {
  it('usa o título como nome da seção', () => {
    render(<Card title="Gastos por categoria">conteúdo</Card>)
    expect(screen.getByRole('region', { name: 'Gastos por categoria' })).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 3, name: 'Gastos por categoria' }),
    ).toBeInTheDocument()
  })

  it('funciona sem título e mostra ações', () => {
    render(
      <Card as="div" actions={<button type="button">Ver todas</button>}>
        conteúdo
      </Card>,
    )
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ver todas' })).toBeInTheDocument()
  })
})

describe('Badge', () => {
  it.each(['neutral', 'primary', 'success', 'danger', 'warning', 'info'])(
    'aplica o tom %s',
    (tone) => {
      render(<Badge tone={tone}>Status</Badge>)
      expect(screen.getByText('Status')).toHaveClass(`badge--${tone}`)
    },
  )
})

describe('ProgressBar', () => {
  it('calcula o percentual a partir do valor e do total', () => {
    render(<ProgressBar value={450} max={1000} label="Viagem" />)
    const bar = screen.getByRole('progressbar', { name: 'Viagem' })
    expect(bar).toHaveAttribute('aria-valuenow', '45')
    expect(bar).toHaveAttribute('aria-valuetext', '45%')
    expect(screen.getByText('45%')).toBeInTheDocument()
  })

  it('acima de 100% enche a barra, mostra o valor real e fica no tom de perigo', () => {
    const { container } = render(<ProgressBar value={130} label="Alimentação" />)
    expect(screen.getByText('130%')).toBeInTheDocument()
    expect(container.querySelector('.progress__fill')).toHaveStyle({ width: '100%' })
    expect(container.querySelector('.progress')).toHaveClass('progress--danger')
  })

  it('com total zero mostra 0%', () => {
    render(<ProgressBar value={50} max={0} label="Meta" />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  })
})

describe('EmptyState', () => {
  it('mostra título, descrição e ação', () => {
    render(
      <EmptyState
        title="Nenhuma transação"
        description="Cadastre sua primeira receita ou despesa."
        action={<Button>Nova transação</Button>}
      />,
    )
    expect(screen.getByText('Nenhuma transação')).toBeInTheDocument()
    expect(screen.getByText('Cadastre sua primeira receita ou despesa.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nova transação' })).toBeInTheDocument()
  })
})

describe('Spinner', () => {
  it('anuncia o carregamento', () => {
    render(<Spinner />)
    expect(screen.getByRole('status')).toHaveTextContent('Carregando')
  })

  it('pode ser só decorativo', () => {
    render(<Spinner label="" />)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})

describe('Skeleton', () => {
  it('fica escondido dos leitores de tela', () => {
    const { container } = render(<Skeleton variant="rect" height={120} />)
    const skeleton = container.querySelector('.skeleton')
    expect(skeleton).toHaveAttribute('aria-hidden', 'true')
    expect(skeleton).toHaveStyle({ height: '120px' })
  })

  it('mostra várias linhas de texto', () => {
    const { container } = render(<Skeleton lines={3} />)
    expect(container.querySelectorAll('.skeleton--text')).toHaveLength(3)
  })

  it('círculo usa a mesma largura e altura', () => {
    const { container } = render(<Skeleton variant="circle" width={48} />)
    expect(container.querySelector('.skeleton')).toHaveStyle({ width: '48px', height: '48px' })
  })
})
