import { useSearchParams } from 'react-router'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'
import SegmentedControl from '../../components/SegmentedControl/SegmentedControl.jsx'
import InsightsCard from '../../insights/InsightsCard.jsx'
import { monthOf, today } from '../../utils/date.js'
import CategoryReportView from './CategoryReportView.jsx'
import MonthComparisonView from './MonthComparisonView.jsx'
import './RelatoriosPage.css'

const TABS = [
  { value: 'categorias', label: 'Por categoria' },
  { value: 'comparar', label: 'Comparar meses' },
]

/** Relatórios: por categoria (RF17 e RF19) e comparação entre meses (RF18). A aba fica na URL. */
export default function RelatoriosPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('aba') === 'comparar' ? 'comparar' : 'categorias'

  return (
    <>
      <PageHeader title="Relatórios" subtitle="Análise detalhada das suas finanças" />

      <div className="report-insights">
        <InsightsCard title="Insights do mês" month={monthOf(today())} today={today()} />
      </div>

      <SegmentedControl
        className="report-tabs"
        label="Tipo de relatório"
        options={TABS}
        value={tab}
        onChange={(value) =>
          setSearchParams(value === 'comparar' ? { aba: 'comparar' } : {}, { replace: true })
        }
      />

      {tab === 'comparar' ? <MonthComparisonView /> : <CategoryReportView />}
    </>
  )
}
