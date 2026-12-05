import { formatCurrency } from '../../utils/format.js'

/**
 * Totais de todas as transações do filtro e da busca (não só da página), vindos da listagem.
 * @param {{
 *   totals: import('../../services/transactionService.js').TransactionTotals, filtered: boolean,
 * }} props
 */
export default function TransactionTotals({ totals, filtered }) {
  const { income, expense, balance } = totals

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
