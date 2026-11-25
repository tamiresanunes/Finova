import { useMemo, useState } from 'react'
import Badge from '../../components/Badge/Badge.jsx'
import Button from '../../components/Button/Button.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'
import Pagination from '../../components/Pagination/Pagination.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import Table from '../../components/Table/Table.jsx'
import { useData } from '../../store/useData.js'
import { useTransactionForm } from '../../transactions/useTransactionForm.js'
import { formatCurrency, formatDate } from '../../utils/format.js'
import './TransacoesPage.css'

const PAGE_SIZE = 20

// RN10.2: da mais recente para a mais antiga; no mesmo dia, a cadastrada por último primeiro
const byDateDesc = (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)

/** RF10: todas as transações numa tabela, 20 por página. Filtros e ordenação entram na FE11. */
export default function TransacoesPage() {
  const { status, transactions, categories, reload } = useData()
  const { openTransactionForm, confirmDeleteTransaction } = useTransactionForm()
  const [page, setPage] = useState(1)

  const sorted = useMemo(() => [...transactions].sort(byDateDesc), [transactions])
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])

  // Se uma exclusão esvaziar a última página, mostra a anterior
  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const rows = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const newButton = (
    <Button icon={<Icon name="plus" size={18} />} onClick={() => openTransactionForm()}>
      Nova transação
    </Button>
  )

  const columns = [
    { key: 'date', header: 'Data', width: '120px', render: (t) => formatDate(t.date) },
    { key: 'description', header: 'Descrição' },
    {
      key: 'category',
      header: 'Categoria',
      render: (t) => {
        const category = categoryById.get(t.categoryId)
        return (
          <span className="transactions__category">
            <span
              className="transactions__category-dot"
              style={{ backgroundColor: category?.color }}
              aria-hidden="true"
            />
            {category?.name ?? '—'}
          </span>
        )
      },
    },
    {
      key: 'type',
      header: 'Tipo',
      render: (t) =>
        t.type === 'ENTRADA' ? (
          <Badge tone="success">Receita</Badge>
        ) : (
          <Badge tone="danger">Despesa</Badge>
        ),
    },
    {
      key: 'amount',
      header: 'Valor',
      align: 'right',
      render: (t) => (
        <span className={t.type === 'ENTRADA' ? 'text-income' : 'text-expense'}>
          {t.type === 'ENTRADA' ? '+' : '−'}
          {formatCurrency(t.amount)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Ações</span>,
      align: 'right',
      width: '96px',
      render: (t) => {
        const name = `${t.description} de ${formatDate(t.date)}`
        return (
          <span className="table__actions">
            <Button
              variant="ghost"
              size="sm"
              icon={<Icon name="pencil" size={16} />}
              aria-label={`Editar ${name}`}
              onClick={() => openTransactionForm(t)}
            />
            <Button
              variant="ghost"
              size="sm"
              className="transactions__delete"
              icon={<Icon name="trash" size={16} />}
              aria-label={`Excluir ${name}`}
              onClick={() => confirmDeleteTransaction(t)}
            />
          </span>
        )
      },
    },
  ]

  let content
  if (status === 'loading') {
    content = (
      <div className="transactions__loading" aria-busy="true" aria-label="Carregando transações">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} height={40} />
        ))}
      </div>
    )
  } else if (status === 'error') {
    content = (
      <EmptyState
        icon="alertCircle"
        title="Não foi possível carregar as transações"
        description="Verifique sua conexão e tente de novo."
        action={
          <Button variant="secondary" onClick={() => reload().catch(() => {})}>
            Tentar novamente
          </Button>
        }
      />
    )
  } else if (sorted.length === 0) {
    content = (
      <EmptyState
        title="Nenhuma transação ainda"
        description="Cadastre sua primeira receita ou despesa para começar a acompanhar seu dinheiro."
        action={newButton}
      />
    )
  } else {
    content = (
      <>
        <Table caption="Transações" columns={columns} data={rows} />
        <Pagination
          page={currentPage}
          pageSize={PAGE_SIZE}
          total={sorted.length}
          onPageChange={setPage}
          itemLabel={['transação', 'transações']}
        />
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Transações"
        subtitle="Gerencie suas receitas e despesas"
        actions={newButton}
      />
      {content}
    </>
  )
}
