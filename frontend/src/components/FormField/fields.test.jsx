import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import DateInput from '../DateInput/DateInput.jsx'
import Input from '../Input/Input.jsx'
import MoneyInput from '../MoneyInput/MoneyInput.jsx'
import Select from '../Select/Select.jsx'
import Textarea from '../Textarea/Textarea.jsx'

const NBSP = ' '

describe('Input', () => {
  it('liga o label ao campo', () => {
    render(<Input label="Descrição" />)
    expect(screen.getByLabelText('Descrição')).toHaveAttribute('type', 'text')
  })

  it('mostra a dica ligada ao campo', () => {
    render(<Input label="Descrição" hint="Ex.: Supermercado" />)
    expect(screen.getByLabelText('Descrição')).toHaveAccessibleDescription('Ex.: Supermercado')
  })

  it('mostra o erro, marca o campo como inválido e esconde a dica', () => {
    render(<Input label="Descrição" hint="Dica" error="Campo obrigatório" />)
    const input = screen.getByLabelText('Descrição')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Campo obrigatório')
    expect(screen.queryByText('Dica')).not.toBeInTheDocument()
  })

  it('marca campos obrigatórios', () => {
    render(<Input label="Descrição" required />)
    expect(screen.getByRole('textbox', { name: /Descrição/ })).toBeRequired()
  })
})

describe('DateInput', () => {
  it('usa o campo de data do navegador', () => {
    render(<DateInput label="Data" defaultValue="2026-11-24" />)
    const input = screen.getByLabelText('Data')
    expect(input).toHaveAttribute('type', 'date')
    expect(input).toHaveValue('2026-11-24')
  })
})

describe('Textarea', () => {
  it('liga o label e o erro ao campo', () => {
    render(<Textarea label="Observações" error="Muito longo" />)
    expect(screen.getByLabelText('Observações')).toHaveAccessibleDescription('Muito longo')
  })
})

describe('Select', () => {
  const options = [
    { value: 'alimentacao', label: 'Alimentação' },
    { value: 'moradia', label: 'Moradia' },
  ]

  it('mostra as opções e o placeholder', () => {
    render(<Select label="Categoria" options={options} placeholder="Escolha" defaultValue="" />)
    expect(screen.getByLabelText('Categoria')).toHaveValue('')
    expect(screen.getByRole('option', { name: 'Escolha' })).toBeDisabled()
    expect(screen.getAllByRole('option')).toHaveLength(3)
  })

  it('permite escolher uma opção', async () => {
    const onChange = vi.fn()
    render(
      <Select label="Categoria" options={options} defaultValue="alimentacao" onChange={onChange} />,
    )
    await userEvent.selectOptions(screen.getByLabelText('Categoria'), 'moradia')
    expect(screen.getByLabelText('Categoria')).toHaveValue('moradia')
    expect(onChange).toHaveBeenCalled()
  })
})

describe('MoneyInput', () => {
  function ControlledMoney({ onValue }) {
    const [value, setValue] = useState(null)
    return (
      <MoneyInput
        label="Valor"
        value={value}
        onChange={(v) => {
          setValue(v)
          onValue(v)
        }}
      />
    )
  }

  it('formata em BRL enquanto digita e devolve um número', async () => {
    const onValue = vi.fn()
    render(<ControlledMoney onValue={onValue} />)
    const input = screen.getByLabelText('Valor')

    await userEvent.type(input, '123456')

    expect(input).toHaveValue(`R$${NBSP}1.234,56`)
    expect(onValue).toHaveBeenLastCalledWith(1234.56)
  })

  it('apagar remove o último dígito e limpar devolve null', async () => {
    const onValue = vi.fn()
    render(<ControlledMoney onValue={onValue} />)
    const input = screen.getByLabelText('Valor')

    await userEvent.type(input, '1234')
    await userEvent.type(input, '{Backspace}')
    expect(input).toHaveValue(`R$${NBSP}1,23`)
    expect(onValue).toHaveBeenLastCalledWith(1.23)

    await userEvent.clear(input)
    expect(input).toHaveValue('')
    expect(onValue).toHaveBeenLastCalledWith(null)
  })

  it('ignora letras', async () => {
    const onValue = vi.fn()
    render(<ControlledMoney onValue={onValue} />)
    await userEvent.type(screen.getByLabelText('Valor'), 'abc')
    expect(screen.getByLabelText('Valor')).toHaveValue('')
  })

  it('usa teclado numérico no celular', () => {
    render(<MoneyInput label="Valor" value={null} onChange={() => {}} />)
    expect(screen.getByLabelText('Valor')).toHaveAttribute('inputmode', 'numeric')
  })
})
