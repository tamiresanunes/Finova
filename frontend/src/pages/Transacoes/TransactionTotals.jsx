import { sumMoney } from '../../utils/finance/money.js'
import { formatCurrency } from '../../utils/format.js'

/**
 * Totais das transações que estão na lista (já com filtros e busca aplicados).
 * @param {{ transactions: object[], filtered: boolean }} props
 */
export default function TransactionTotals({ transactions, filtered }) {
  const amounts = (type) => transactions.filter((t) => t.type === type).map((t) => t.amount)
  const income = sumMoney(amounts('ENTRADA'))
  const expense = sumMoney(amounts('SAIDA'))
  const balance = sumMoney([income, -expense])

  return (
    <section
      className="transaction-totals"
      aria-label={filtered ? 'Totais das transações filtradas' : 'Totais das transações'}
    >
      <div className="transaction-totals__card">
        <h2>Total de receitas</h2>
        <p className="text-value text-income">{formatCurrency(income)}</p>
      </div>
      <div className="transaction-totals__card">
        <h2>Total de despesas</h2>
        <p className="text-value text-expense">{formatCurrency(expense)}</p>
      </div>
      <div className="transaction-totals__card">
        <h2>Saldo</h2>
        <p className={`text-value ${balance < 0 ? 'text-expense' : 'text-income'}`}>
          {formatCurrency(balance)}
        </p>
      </div>
      {filtered && <p className="transaction-totals__note">Considerando os filtros aplicados</p>}
    </section>
  )
}
