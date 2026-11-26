import { lazy, Suspense } from 'react'
import { useSearchParams } from 'react-router'
import { useAuth } from '../../auth/useAuth.js'
import MonthSelector from '../../components/MonthSelector/MonthSelector.jsx'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { useData } from '../../store/useData.js'
import { monthOf, today } from '../../utils/date.js'
import SummaryCards from './SummaryCards.jsx'
import './DashboardPage.css'

// O Recharts é pesado: os gráficos só são baixados quando o Dashboard abre
const BalanceChart = lazy(() => import('./BalanceChart.jsx'))
const ExpensesChart = lazy(() => import('./ExpensesChart.jsx'))

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/
const monthName = (month) =>
  new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(new Date(`${month}-15T12:00:00`))

/** Visão geral das finanças. O mês escolhido fica na URL (?mes=AAAA-MM) e vale para todos os blocos. */
export default function DashboardPage() {
  const { user } = useAuth()
  const { status, transactions, categories } = useData()
  const [searchParams, setSearchParams] = useSearchParams()
  const firstName = user?.name?.split(' ')[0] ?? ''
  const loading = status === 'loading'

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
        actions={<MonthSelector value={month} onChange={changeMonth} />}
      />
      <div className="dashboard">
        <SummaryCards transactions={transactions} month={month} loading={loading} />
        <div className="dashboard__charts">
          <Suspense fallback={<Skeleton variant="rect" height={340} />}>
            <BalanceChart transactions={transactions} month={month} loading={loading} />
          </Suspense>
          <Suspense fallback={<Skeleton variant="rect" height={340} />}>
            <ExpensesChart
              transactions={transactions}
              categories={categories}
              month={month}
              loading={loading}
            />
          </Suspense>
        </div>
      </div>
    </>
  )
}
