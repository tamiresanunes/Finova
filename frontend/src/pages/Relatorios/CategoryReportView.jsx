import { lazy, Suspense, useCallback, useDeferredValue } from 'react'
import { useSearchParams } from 'react-router'
import Button from '../../components/Button/Button.jsx'
import Card from '../../components/Card/Card.jsx'
import DateInput from '../../components/DateInput/DateInput.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import LoadError from '../../components/LoadError/LoadError.jsx'
import Select from '../../components/Select/Select.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import StatCard from '../../components/StatCard/StatCard.jsx'
import Table from '../../components/Table/Table.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import { reportService, transactionService } from '../../services/index.js'
import { useData } from '../../store/useData.js'
import { useLoad } from '../../store/useLoad.js'
import { useTransactionForm } from '../../transactions/useTransactionForm.js'
import { addMonths, today } from '../../utils/date.js'
import { formatCurrency, formatDate, formatPercent } from '../../utils/format.js'
import { PERIODS, periodOf } from '../../utils/period.js'
import ExportMenu from './ExportMenu.jsx'
import {
  buildCategoryCsv,
  buildCategoryPdf,
  downloadFile,
  reportFileName,
  reportTransactions,
} from './exportReport.js'

// O Recharts só é baixado quando a página de relatórios abre
const CategoryBarChart = lazy(() => import('./CategoryBarChart.jsx'))

const DEFAULT_PERIOD = 'ultimos-6-meses'
const MAX_MONTHS = 24 // a API aceita períodos de até 24 meses
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

const PERIOD_OPTIONS = [
  ...PERIODS.map(({ value, label }) => ({ value, label })),
  { value: 'personalizado', label: 'Personalizado' },
]

function CategoryTable({ caption, rows }) {
  const columns = [
    {
      key: 'name',
      header: 'Categoria',
      render: (row) => (
        <span className="report-category">
          <span
            className="report-category__dot"
            style={{ backgroundColor: row.color }}
            aria-hidden="true"
          />
          {row.name}
        </span>
      ),
    },
    { key: 'total', header: 'Total', align: 'right', render: (row) => formatCurrency(row.total) },
    {
      key: 'percent',
      header: '% do total',
      align: 'right',
      render: (row) => formatPercent(row.percent, 1),
    },
    { key: 'count', header: 'Transações', align: 'right' },
  ]
  return <Table caption={caption} columns={columns} data={rows} rowKey="categoryId" />
}

/** RF17 e RF19: receitas e despesas por categoria no período escolhido (fica na URL). */
export default function CategoryReportView() {
  const { categories, changes } = useData()
  const toast = useToast()
  const { openTransactionForm } = useTransactionForm()
  const [searchParams, setSearchParams] = useSearchParams()
  const showChart = useDeferredValue(true, false)
  const currentDay = today()

  const defaultRange = PERIODS.find((p) => p.value === DEFAULT_PERIOD).range(currentDay)
  const paramFrom = searchParams.get('de')
  const paramTo = searchParams.get('ate')
  const from = ISO_DATE.test(paramFrom ?? '') ? paramFrom : defaultRange.from
  const to = ISO_DATE.test(paramTo ?? '') ? paramTo : defaultRange.to
  const period = periodOf(from, to, currentDay)
  let rangeError
  if (from > to) rangeError = 'A data final precisa ser igual ou depois da inicial.'
  else if (to >= addMonths(from, MAX_MONTHS)) {
    rangeError = `Escolha um período de até ${MAX_MONTHS} meses.`
  }

  // `personalizado=1` mantém os campos de data abertos mesmo se as datas baterem com um atalho
  const setRange = (range, custom = false) =>
    setSearchParams(
      { de: range.from, ate: range.to, ...(custom && { personalizado: '1' }) },
      { replace: true },
    )

  function changePeriod(value) {
    const preset = PERIODS.find((p) => p.value === value)
    if (preset) setRange(preset.range(currentDay))
    else setRange({ from, to }, true) // mantém as datas atuais e mostra os campos
  }

  const showCustom = period === 'personalizado' || searchParams.has('personalizado')
  // As somas vêm da API; busca de novo ao trocar o período ou a cada alteração
  const load = useCallback(
    () => (rangeError ? Promise.resolve(null) : reportService.categories({ from, to })),
    [from, to, rangeError],
  )
  const loaded = useLoad(load, changes)
  // Enquanto busca de novo, continua mostrando o mesmo período
  const report = loaded.data?.from === from && loaded.data?.to === to ? loaded.data : null
  const hasData = report && (report.expenses.length > 0 || report.incomes.length > 0)

  // RN20.2: exporta o período e os totais da tela, com a lista de todas as transações dele
  async function exportReport(format) {
    let period
    try {
      // pageSize 0: todas as páginas, não só a primeira
      period = await transactionService.list({ from, to, pageSize: 0 })
    } catch {
      toast.error('Não foi possível exportar o relatório. Tente novamente.')
      return
    }
    const rows = reportTransactions(period.items, categories, from, to)
    if (format === 'csv') {
      downloadFile(
        buildCategoryCsv(rows),
        reportFileName(from, to, 'csv'),
        'text/csv;charset=utf-8',
      )
    } else {
      const doc = await buildCategoryPdf({ from, to, report, transactions: rows })
      doc.save(reportFileName(from, to, 'pdf'))
    }
  }

  let content
  if (rangeError) {
    content = null
  } else if (loaded.status === 'error') {
    content = <LoadError title="Não foi possível carregar o relatório" onRetry={loaded.retry} />
  } else if (!report) {
    content = <Skeleton variant="rect" height={320} />
  } else if (!hasData) {
    content = (
      <EmptyState
        icon="reports"
        title="Nenhuma transação neste período"
        description="Escolha outro período ou cadastre transações para ver o relatório."
        action={
          <Button variant="secondary" onClick={() => openTransactionForm()}>
            Nova transação
          </Button>
        }
      />
    )
  } else {
    const { totals, expenses, incomes } = report
    content = (
      <div className="report">
        <div className="report__stats">
          <StatCard label="Receitas" icon="trendingUp" tone="success">
            <p className="text-value text-income">{formatCurrency(totals.income)}</p>
          </StatCard>
          <StatCard label="Despesas" icon="trendingDown" tone="danger">
            <p className="text-value text-expense">{formatCurrency(totals.expense)}</p>
          </StatCard>
          <StatCard label="Resultado" icon="budget" tone={totals.result < 0 ? 'danger' : 'primary'}>
            <p className={`text-value ${totals.result < 0 ? 'text-expense' : 'text-income'}`}>
              {formatCurrency(totals.result)}
            </p>
            <p className="stat-card__note">Receitas − despesas</p>
          </StatCard>
        </div>

        {expenses.length > 0 && (
          <Card title="Despesas por categoria" titleAs="h2">
            {showChart ? (
              <Suspense fallback={<Skeleton variant="rect" height={240} />}>
                <CategoryBarChart rows={expenses} />
              </Suspense>
            ) : (
              <Skeleton variant="rect" height={240} />
            )}
            <CategoryTable caption="Despesas por categoria" rows={expenses} />
          </Card>
        )}

        {incomes.length > 0 && (
          <Card title="Receitas por categoria" titleAs="h2">
            <CategoryTable caption="Receitas por categoria" rows={incomes} />
          </Card>
        )}

        <p className="report__note">
          Aportes e resgates de metas não entram no relatório, porque são dinheiro guardado, e não
          gasto ou ganho.
        </p>
      </div>
    )
  }

  return (
    <>
      <section className="report-period" aria-label="Período do relatório">
        <Select
          label="Período"
          options={PERIOD_OPTIONS}
          value={showCustom ? 'personalizado' : period}
          onChange={(event) => changePeriod(event.target.value)}
        />
        {showCustom && (
          <>
            <DateInput
              label="De"
              value={from}
              onChange={(event) =>
                event.target.value && setRange({ from: event.target.value, to }, true)
              }
            />
            <DateInput
              label="Até"
              value={to}
              error={rangeError}
              onChange={(event) =>
                event.target.value && setRange({ from, to: event.target.value }, true)
              }
            />
          </>
        )}
        <p className="report-period__summary">
          {formatDate(from)} a {formatDate(to)}
        </p>
        <div className="report-period__export">
          <ExportMenu disabled={!hasData} onExport={exportReport} />
        </div>
      </section>

      {content}
    </>
  )
}
