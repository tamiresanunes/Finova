import { lazy, Suspense, useDeferredValue } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useAuth } from '../../auth/useAuth.js'
import Button from '../../components/Button/Button.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import MonthSelector from '../../components/MonthSelector/MonthSelector.jsx'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { useData } from '../../store/useData.js'
import { useTransactionForm } from '../../transactions/useTransactionForm.js'
import { monthOf, today } from '../../utils/date.js'
import InsightsCard from '../../insights/InsightsCard.jsx'
import { PATHS } from '../../routes/paths.js'
import AlertsCard from './AlertsCard.jsx'
import GoalsSummary from './GoalsSummary.jsx'
import RecentTransactions from './RecentTransactions.jsx'
import SummaryCards from './SummaryCards.jsx'
import './DashboardPage.css'

// O Recharts é pesado: os gráficos só são baixados quando o Dashboard abre.
// Enquanto isso, o resto do Dashboard já aparece (sem prender a navegação até o download terminar).
const BalanceChart = lazy(() => import('./BalanceChart.jsx'))
const ExpensesChart = lazy(() => import('./ExpensesChart.jsx'))
const IncomeExpenseChart = lazy(() => import('./IncomeExpenseChart.jsx'))

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/
const monthName = (month) =>
  new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(new Date(`${month}-15T12:00:00`))

/** Visão geral das finanças. O mês escolhido fica na URL (?mes=AAAA-MM) e vale para todos os blocos. */
export default function DashboardPage() {
  const { user } = useAuth()
  const data = useData()
  const { status, transactions, categories, goals } = data
  const [searchParams, setSearchParams] = useSearchParams()
  const { openTransactionForm } = useTransactionForm()
  const firstName = user?.name?.split(' ')[0] ?? ''
  const loading = status === 'loading'
  // Primeiro desenha com skeletons; os gráficos entram numa renderização em segundo plano
  const showCharts = useDeferredValue(true, false)
  const chartSkeleton = <Skeleton variant="rect" height={340} />
  const lazyChart = (chart) =>
    showCharts ? <Suspense fallback={chartSkeleton}>{chart}</Suspense> : chartSkeleton
  const currentDay = today()

  const month = MONTH.test(searchParams.get('mes') ?? '')
    ? searchParams.get('mes')
    : monthOf(today())

  const changeMonth = (value) =>
    setSearchParams(value === monthOf(today()) ? {} : { mes: value }, { replace: true })

  return (
    <>
      <PageHeader
        title={`Olá, ${firstName}`}
        subtitle={`Aqui está o resumo do seu mês de ${monthName(month)}`}
        actions={
          <>
            <MonthSelector value={month} onChange={changeMonth} />
            <Button icon={<Icon name="plus" size={18} />} onClick={() => openTransactionForm()}>
              Nova transação
            </Button>
          </>
        }
      />
      <div className="dashboard">
        <SummaryCards
          transactions={transactions}
          goals={goals}
          month={month}
          today={currentDay}
          loading={loading}
          hideValues={data.settings.hideBalances}
        />
        <div className="dashboard__row dashboard__row--three">
          {lazyChart(
            <IncomeExpenseChart transactions={transactions} month={month} loading={loading} />,
          )}
          {lazyChart(<BalanceChart transactions={transactions} month={month} loading={loading} />)}
          <AlertsCard alerts={data.alerts} loading={loading} />
        </div>
        <div className="dashboard__row">
          <RecentTransactions
            transactions={transactions}
            categories={categories}
            loading={loading}
          />
          <div className="dashboard__column">
            {lazyChart(
              <ExpensesChart
                transactions={transactions}
                categories={categories}
                month={month}
                loading={loading}
              />,
            )}
            <GoalsSummary goals={goals} today={currentDay} loading={loading} />
            <InsightsCard
              month={month}
              today={currentDay}
              limit={2}
              actions={<Link to={PATHS.relatorios}>Ver todos</Link>}
            />
          </div>
        </div>
      </div>
    </>
  )
}
