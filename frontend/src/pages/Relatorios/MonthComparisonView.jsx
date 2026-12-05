import { lazy, Suspense, useCallback, useDeferredValue, useState } from 'react'
import { useSearchParams } from 'react-router'
import Button from '../../components/Button/Button.jsx'
import Card from '../../components/Card/Card.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import Input from '../../components/Input/Input.jsx'
import LoadError from '../../components/LoadError/LoadError.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { reportService } from '../../services/index.js'
import { useData } from '../../store/useData.js'
import { useLoad } from '../../store/useLoad.js'
import { addMonths, formatMonth, monthOf, today } from '../../utils/date.js'
import { formatCurrency, formatPercent } from '../../utils/format.js'

import ExportMenu from './ExportMenu.jsx'
import {
  buildComparisonCsv,
  buildComparisonPdf,
  comparisonRange,
  downloadFile,
  reportFileName,
} from './exportReport.js'

const ComparisonChart = lazy(() => import('./ComparisonChart.jsx'))

const MIN_MONTHS = 2
const MAX_MONTHS = 6
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

// Para cada indicador: subir é bom ou ruim (RN: despesa que sobe é ruim)
const INDICATORS = [
  { key: 'income', label: 'Receitas', upIsGood: true, money: true },
  { key: 'expense', label: 'Despesas', upIsGood: false, money: true },
  { key: 'result', label: 'Resultado', upIsGood: true, money: true },
  { key: 'savingsRate', label: 'Taxa de poupança', upIsGood: true, money: false },
]

function Variation({ indicator, change }) {
  if (change === null || change === undefined) return null
  const amount = indicator.money ? change.absolute : change
  if (amount === 0) return <span className="variation">sem variação</span>

  const up = amount > 0
  const good = up === indicator.upIsGood
  const sign = up ? '+' : '−'
  const text = indicator.money
    ? `${sign}${formatCurrency(Math.abs(amount))}`
    : `${sign}${Math.abs(amount).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} p.p.`
  // O percentual é uma parte à parte: em telas estreitas vai para a linha de baixo (#122)
  const percent =
    indicator.money && change.percent !== null
      ? `(${sign}${formatPercent(Math.abs(change.percent), 1)})`
      : null

  return (
    <span className={`variation ${good ? 'text-income' : 'text-expense'}`}>
      <Icon name={up ? 'trendingUp' : 'trendingDown'} size={14} />
      <span className="sr-only">{up ? 'Subiu' : 'Caiu'} </span>
      <span className="variation__part">{text}</span>
      {percent && <span className="variation__part">{percent}</span>}
    </span>
  )
}

const formatValue = (indicator, value) =>
  indicator.money ? formatCurrency(value) : value === null ? '—' : formatPercent(value, 1)

/**
 * Meses da URL, sem repetidos e em ordem, de 2 a 6; sem 2 válidos, o mês passado e o atual.
 * @returns {string} os meses separados por vírgula
 */
function selectedMonths(param, currentMonth) {
  const months = [...new Set((param ?? '').split(',').filter((m) => MONTH.test(m)))].sort()
  if (months.length < MIN_MONTHS) {
    return [monthOf(addMonths(`${currentMonth}-01`, -1)), currentMonth].join(',')
  }
  return months.slice(0, MAX_MONTHS).join(',')
}

/** Indicadores calculados pela API; busca de novo ao mudar os meses ou a cada alteração. */
function useComparison(monthsKey, changes) {
  const load = useCallback(() => reportService.compare(monthsKey.split(',')), [monthsKey])
  return useLoad(load, changes)
}

/** RF18: compara os mesmos indicadores (RN18.1) em 2 a 6 meses, que ficam na URL. */
export default function MonthComparisonView() {
  const { changes } = useData()
  const [searchParams, setSearchParams] = useSearchParams()
  const showChart = useDeferredValue(true, false)
  const currentMonth = monthOf(today())
  const [toAdd, setToAdd] = useState('')
  const [addError, setAddError] = useState('')

  const monthsKey = selectedMonths(searchParams.get('meses'), currentMonth)
  const selected = monthsKey.split(',')

  const loaded = useComparison(monthsKey, changes)
  const rows = loaded.data ?? null

  const setMonths = (list) =>
    setSearchParams({ aba: 'comparar', meses: [...list].sort().join(',') }, { replace: true })

  function addMonth(event) {
    event.preventDefault()
    if (!MONTH.test(toAdd)) return setAddError('Escolha um mês.')
    if (selected.includes(toAdd)) return setAddError('Este mês já está na comparação.')
    setAddError('')
    setMonths([...selected, toAdd])
    setToAdd('')
  }

  // Exporta a tabela comparativa dos meses que estão na tela
  async function exportComparison(format) {
    const { from, to } = comparisonRange(rows.map((row) => row.month))
    if (format === 'csv') {
      downloadFile(
        buildComparisonCsv(rows),
        reportFileName(from, to, 'csv'),
        'text/csv;charset=utf-8',
      )
    } else {
      const doc = await buildComparisonPdf(rows)
      doc.save(reportFileName(from, to, 'pdf'))
    }
  }

  let content
  if (loaded.status === 'error') {
    content = <LoadError title="Não foi possível carregar a comparação" onRetry={loaded.retry} />
  } else if (!rows) {
    content = <Skeleton variant="rect" height={320} />
  }

  return (
    <div className="report">
      <Card
        title="Meses comparados"
        titleAs="h2"
        actions={<ExportMenu disabled={!rows} onExport={exportComparison} />}
      >
        <ul className="month-chips" aria-label="Meses comparados">
          {selected.map((month) => (
            <li key={month} className="month-chips__item">
              <span className="month-chips__name">{formatMonth(month)}</span>
              <button
                type="button"
                className="month-chips__remove"
                disabled={selected.length <= MIN_MONTHS}
                aria-label={`Tirar ${formatMonth(month)} da comparação`}
                onClick={() => setMonths(selected.filter((m) => m !== month))}
              >
                <Icon name="close" size={14} />
              </button>
            </li>
          ))}
        </ul>
        {selected.length < MAX_MONTHS ? (
          <form className="month-add" noValidate onSubmit={addMonth}>
            <Input
              label="Adicionar mês"
              type="month"
              value={toAdd}
              error={addError}
              onChange={(event) => {
                setToAdd(event.target.value)
                setAddError('')
              }}
            />
            <Button type="submit" variant="secondary" icon={<Icon name="plus" size={16} />}>
              Adicionar
            </Button>
          </form>
        ) : (
          <p className="report__note">Você já está comparando o máximo de {MAX_MONTHS} meses.</p>
        )}
      </Card>

      {content ?? (
        <>
          <Card title="Receitas e despesas por mês" titleAs="h2">
            {showChart ? (
              <Suspense fallback={<Skeleton variant="rect" height={280} />}>
                <ComparisonChart rows={rows} />
              </Suspense>
            ) : (
              <Skeleton variant="rect" height={280} />
            )}
          </Card>

          <Card title="Comparativo" titleAs="h2">
            <div className="table-wrapper">
              <table className="table comparison-table">
                <caption className="sr-only">
                  Indicadores de cada mês, com a variação em relação ao mês anterior da seleção
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="table__th table__cell--left">
                      Indicador
                    </th>
                    {rows.map((row) => (
                      <th key={row.month} scope="col" className="table__th table__cell--right">
                        {formatMonth(row.month)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {INDICATORS.map((indicator) => (
                    <tr key={indicator.key} className="table__row">
                      <th scope="row" className="table__td comparison-table__label">
                        {indicator.label}
                      </th>
                      {rows.map((row) => (
                        <td
                          key={row.month}
                          className="table__td table__cell--right"
                          data-label={formatMonth(row.month)}
                        >
                          <span className="comparison-table__cell">
                            <span className="comparison-table__value">
                              {formatValue(indicator, row[indicator.key])}
                            </span>
                            <Variation
                              indicator={indicator}
                              change={row.variation?.[indicator.key]}
                            />
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="report__note">
              A variação compara cada mês com o anterior da seleção. Aportes e resgates de metas não
              entram nos valores.
            </p>
          </Card>

          <Card title="Maiores despesas de cada mês" titleAs="h2">
            <div className="top-categories">
              {rows.map((row) => (
                <section
                  key={row.month}
                  aria-label={`Maiores despesas de ${formatMonth(row.month)}`}
                >
                  <h3 className="top-categories__month">{formatMonth(row.month)}</h3>
                  {row.topCategories.length === 0 ? (
                    <p className="report__note">Sem despesas neste mês.</p>
                  ) : (
                    <ol className="top-categories__list">
                      {row.topCategories.map((category) => (
                        <li key={category.categoryId}>
                          <span className="report-category">
                            <span
                              className="report-category__dot"
                              style={{ backgroundColor: category.color }}
                              aria-hidden="true"
                            />
                            {category.name}
                          </span>
                          <span>{formatCurrency(category.total)}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
