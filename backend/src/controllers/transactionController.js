import * as transactionService from '../services/transactionService.js'
import {
  validateTransaction,
  validateTransactionQuery,
} from '../validators/transactionValidator.js'

/** GET /api/transactions?filtros → 200 { data, meta } */
export async function list(req, res) {
  const query = validateTransactionQuery(req.query)
  res.json(await transactionService.listTransactions(req.userId, query))
}

/** POST /api/transactions → 201 transação */
export async function create(req, res) {
  const data = validateTransaction(req.body)
  res.status(201).json(await transactionService.createTransaction(req.userId, data))
}

/** GET /api/transactions/:id → 200 transação */
export async function show(req, res) {
  res.json(await transactionService.getTransaction(req.userId, req.params.id))
}

/** PUT /api/transactions/:id → 200 transação */
export async function update(req, res) {
  const data = validateTransaction(req.body)
  res.json(await transactionService.updateTransaction(req.userId, req.params.id, data))
}

/** DELETE /api/transactions/:id → 204 */
export async function remove(req, res) {
  await transactionService.deleteTransaction(req.userId, req.params.id)
  res.status(204).end()
}
