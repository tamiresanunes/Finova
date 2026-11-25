import { useState } from 'react'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DateInput,
  EmptyState,
  Icon,
  Input,
  Modal,
  MoneyInput,
  ProgressBar,
  Select,
  Skeleton,
  Spinner,
  Table,
  Textarea,
  useToast,
} from '../../components'
import { formatCurrency, formatDate } from '../../utils/format.js'

// Seção da página /design-system com exemplos dos componentes base (FE03).

const transacoes = [
  { id: 1, data: '2026-11-22', descricao: 'Supermercado', categoria: 'Alimentação', valor: -245.3 },
  { id: 2, data: '2026-11-05', descricao: 'Salário', categoria: 'Salário', valor: 6500 },
  { id: 3, data: '2026-11-10', descricao: 'Aluguel', categoria: 'Moradia', valor: -1800 },
  { id: 4, data: '2026-11-18', descricao: 'Freelance site', categoria: 'Freelance', valor: 1200 },
]

const categorias = [
  { value: 'alimentacao', label: 'Alimentação' },
  { value: 'moradia', label: 'Moradia' },
  { value: 'transporte', label: 'Transporte' },
]

export default function ComponentesDemo() {
  const toast = useToast()
  const [valor, setValor] = useState(null)
  const [modalAberto, setModalAberto] = useState(false)
  const [confirmAberto, setConfirmAberto] = useState(false)
  const [excluindo, setExcluindo] = useState(false)

  const colunas = [
    {
      key: 'data',
      header: 'Data',
      sortable: true,
      defaultDirection: 'desc',
      render: (row) => formatDate(row.data),
    },
    { key: 'descricao', header: 'Descrição', sortable: true },
    { key: 'categoria', header: 'Categoria', sortable: true },
    {
      key: 'valor',
      header: 'Valor',
      sortable: true,
      align: 'right',
      render: (row) => (
        <span className={row.valor < 0 ? 'text-expense' : 'text-income'}>
          {formatCurrency(row.valor, { signDisplay: 'exceptZero' })}
        </span>
      ),
    },
    {
      key: 'acoes',
      header: <span className="sr-only">Ações</span>,
      align: 'right',
      render: (row) => (
        <span className="table__actions">
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Editar ${row.descricao}`}
            icon={<Icon name="pencil" size={16} />}
            onClick={() => setModalAberto(true)}
          />
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Excluir ${row.descricao}`}
            icon={<Icon name="trash" size={16} />}
            onClick={() => setConfirmAberto(true)}
          />
        </span>
      ),
    },
  ]

  function confirmarExclusao() {
    setExcluindo(true)
    setTimeout(() => {
      setExcluindo(false)
      setConfirmAberto(false)
      toast.success('Transação excluída.')
    }, 800)
  }

  return (
    <section className="ds__section" aria-labelledby="ds-componentes">
      <h2 id="ds-componentes" className="text-section-title">
        Componentes
      </h2>

      <Card title="Botões" titleAs="h3">
        <div className="ds__row">
          <Button>Primário</Button>
          <Button variant="secondary">Secundário</Button>
          <Button variant="ghost">Discreto</Button>
          <Button variant="danger">Perigo</Button>
          <Button icon={<Icon name="plus" size={18} />}>Nova transação</Button>
          <Button loading>Salvando</Button>
          <Button disabled>Desabilitado</Button>
          <Button size="sm" variant="secondary">
            Pequeno
          </Button>
        </div>
      </Card>

      <Card title="Campos de formulário" titleAs="h3">
        <div className="ds__form-grid">
          <Input label="Descrição" placeholder="Ex.: Supermercado" required />
          <MoneyInput
            label="Valor"
            value={valor}
            onChange={setValor}
            hint={`Número: ${valor ?? 'null'}`}
          />
          <DateInput label="Data" defaultValue="2026-11-24" />
          <Select
            label="Categoria"
            options={categorias}
            placeholder="Escolha uma categoria"
            defaultValue=""
          />
          <Input label="Com erro" defaultValue="abc" error="Informe um e-mail válido." />
          <Input label="Desabilitado" defaultValue="Não editável" disabled />
          <Textarea label="Observações" hint="Opcional" className="ds__form-full" />
        </div>
      </Card>

      <Card title="Badges e progresso" titleAs="h3">
        <div className="ds__row">
          <Badge>Neutro</Badge>
          <Badge tone="primary">Primário</Badge>
          <Badge tone="success">Em dia</Badge>
          <Badge tone="warning">Próximo do limite</Badge>
          <Badge tone="danger">Atrasada</Badge>
          <Badge tone="info">Informação</Badge>
        </div>
        <ProgressBar value={4500} max={10000} label="Reserva de emergência" showLabel />
        <ProgressBar value={85} label="Alimentação" showLabel tone="warning" />
        <ProgressBar value={120} label="Lazer (estourado)" showLabel />
      </Card>

      <Card title="Tabela" titleAs="h3" padding="none" className="ds__table-card">
        <Table
          columns={colunas}
          data={transacoes}
          caption="Transações de exemplo"
          defaultSort={{ key: 'data', direction: 'desc' }}
        />
      </Card>

      <Card title="Modal, confirmação e mensagens" titleAs="h3">
        <div className="ds__row">
          <Button variant="secondary" onClick={() => setModalAberto(true)}>
            Abrir modal
          </Button>
          <Button variant="danger" onClick={() => setConfirmAberto(true)}>
            Excluir (confirmação)
          </Button>
          <Button variant="ghost" onClick={() => toast.success('Transação salva com sucesso.')}>
            Toast de sucesso
          </Button>
          <Button
            variant="ghost"
            onClick={() => toast.error('Não foi possível salvar.', { title: 'Erro' })}
          >
            Toast de erro
          </Button>
        </div>
      </Card>

      <div className="ds__scales">
        <Card title="Estado vazio" titleAs="h3">
          <EmptyState
            compact
            title="Nenhuma transação ainda"
            description="Cadastre sua primeira receita ou despesa para começar."
            action={<Button icon={<Icon name="plus" size={18} />}>Nova transação</Button>}
          />
        </Card>
        <Card title="Carregando" titleAs="h3">
          <div className="ds__row">
            <Spinner size="sm" />
            <Spinner />
            <Spinner size="lg" />
          </div>
          <div className="ds__skeleton-row">
            <Skeleton variant="circle" width={40} />
            <Skeleton lines={2} />
          </div>
          <Skeleton variant="rect" height={64} />
        </Card>
      </div>

      <Modal
        open={modalAberto}
        onClose={() => setModalAberto(false)}
        title="Editar transação"
        description="Exemplo de formulário dentro de um modal."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalAberto(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                setModalAberto(false)
                toast.success('Transação atualizada.')
              }}
            >
              Salvar
            </Button>
          </>
        }
      >
        <div className="ds__form-grid">
          <Input label="Descrição" defaultValue="Supermercado" />
          <MoneyInput label="Valor" value={245.3} onChange={() => {}} />
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmAberto}
        title="Excluir transação?"
        message={`Supermercado · 22/11/2026 · ${formatCurrency(245.3)}`}
        confirmLabel="Excluir"
        tone="danger"
        loading={excluindo}
        onConfirm={confirmarExclusao}
        onCancel={() => setConfirmAberto(false)}
      />
    </section>
  )
}
