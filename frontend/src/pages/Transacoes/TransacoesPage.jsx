import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import Badge from '../../components/Badge/Badge.jsx'
import Button from '../../components/Button/Button.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import LoadError from '../../components/LoadError/LoadError.jsx'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'
import Pagination from '../../components/Pagination/Pagination.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import Table from '../../components/Table/Table.jsx'
import { useData } from '../../store/useData.js'
import { useTransactionForm } from '../../transactions/useTransactionForm.js'
import { today } from '../../utils/date.js'
import { formatCurrency, formatDate } from '../../utils/format.js'
import TransactionFilters from './TransactionFilters.jsx'
import TransactionTotals from './TransactionTotals.jsx'
import { filtersToParams, hasActiveFilters, readFilters } from './filterTransactions.js'
import { useTransactionPage } from './useTransactionPage.js'
import './TransacoesPage.css'

const PAGE_SIZE = 20

/**
 * RF10 a RF13: transações numa tabela com filtros, busca, ordenação e 20 por página.
 * Os filtros ficam na URL (?de=...&ate=...), então continuam ao recarregar.
 */
export default function TransacoesPage() {
  const { status, transactions, categories } = useData()
  const { openTransactionForm, confirmDeleteTransaction } = useTransactionForm()
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = readFilters(searchParams)
  // Muda a cada "Limpar filtros", para a barra de filtros recomeçar (inclusive o texto da busca)
  const [clearCount, setClearCount] = useState(0)

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  // A página atual vem do servidor; `transactions` muda depois de criar, editar ou excluir
  const list = useTransactionPage(searchParams.toString(), PAGE_SIZE, {
    enabled: status === 'ready',
    refreshKey: transactions,
  })
  const result = list.page

  // Se uma exclusão esvaziar a última página, mostra a anterior
  const pageCount = Math.max(1, Math.ceil((result?.total ?? 0) / PAGE_SIZE))
  const lastPageGone = result && result.items.length === 0 && filters.page > pageCount
  useEffect(() => {
    if (lastPageGone) {
      setSearchParams(filtersToParams({ ...readFilters(searchParams), page: pageCount }), {
        replace: true,
      })
    }
  }, [lastPageGone, pageCount, searchParams, setSearchParams])

  // Mudar filtro ou ordem volta para a página 1
  const updateFilters = (changes) =>
    setSearchParams(filtersToParams({ ...filters, page: 1, ...changes }), { replace: true })
  const clearFilters = () => {
    setClearCount((count) => count + 1)
    setSearchParams(
      filtersToParams({ ...readFilters(new URLSearchParams()), sort: filters.sort }),
      { replace: true },
    )
  }

  const newButton = (
    <Button icon={<Icon name="plus" size={18} />} onClick={() => openTransactionForm()}>
      Nova transação
    </Button>
  )

  const columns = [
    {
      key: 'date',
      header: 'Data',
      width: '120px',
      sortable: true,
      defaultDirection: 'desc',
      render: (t) => formatDate(t.date),
    },
    { key: 'description', header: 'Descrição' },
    {
      key: 'category',
      header: 'Categoria',
      sortable: true,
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
      sortable: true,
      defaultDirection: 'desc',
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
  if (status === 'loading' || (!result && list.status === 'loading')) {
    content = (
      <div
        className="transactions__loading"
        role="status"
        aria-busy="true"
        aria-label="Carregando transações"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} height={40} />
        ))}
      </div>
    )
  } else if (transactions.length === 0) {
    content = (
      <EmptyState
        title="Nenhuma transação ainda"
        description="Cadastre sua primeira receita ou despesa para começar a acompanhar seu dinheiro."
        action={newButton}
      />
    )
  } else if (list.status === 'error') {
    content = <LoadError title="Não foi possível carregar as transações" onRetry={list.retry} />
  } else if (result.total === 0) {
    content = (
      <EmptyState
        icon="search"
        title="Nenhuma transação encontrada"
        description="Nenhuma transação combina com os filtros e a busca escolhidos."
        action={
          <Button variant="secondary" onClick={clearFilters}>
            Limpar filtros
          </Button>
        }
      />
    )
  } else {
    content = (
      <>
        <div aria-busy={list.status === 'loading'}>
          <Table
            caption="Transações"
            columns={columns}
            data={result.items}
            sort={filters.sort}
            onSortChange={(sort) => updateFilters({ sort })}
          />
        </div>
        <Pagination
          page={Math.min(filters.page, pageCount)}
          pageSize={PAGE_SIZE}
          total={result.total}
          onPageChange={(page) =>
            setSearchParams(filtersToParams({ ...filters, page }), { replace: true })
          }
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
      {status === 'ready' && transactions.length > 0 && result && (
        <TransactionTotals totals={result.totals} filtered={hasActiveFilters(filters)} />
      )}
      {status === 'ready' && transactions.length > 0 && (
        <TransactionFilters
          key={clearCount}
          filters={filters}
          categories={categories}
          today={today()}
          onChange={updateFilters}
          onClear={clearFilters}
        />
      )}
      {content}
    </>
  )
}
