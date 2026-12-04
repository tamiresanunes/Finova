import * as billService from '../services/billService.js'
import { validateBill, validateBillFilters, validatePayment } from '../validators/billValidator.js'

/** GET /api/bills?type=&status= → 200 [contas] */
export async function list(req, res) {
  res.json(await billService.listBills(req.userId, validateBillFilters(req.query)))
}

/** GET /api/bills/summary → 200 { toPayPending, toReceivePending, overdue } */
export async function summary(req, res) {
  res.json(await billService.getBillsSummary(req.userId))
}

/** POST /api/bills → 201 conta */
export async function create(req, res) {
  res.status(201).json(await billService.createBill(req.userId, validateBill(req.body)))
}

/** PUT /api/bills/:id → 200 conta */
export async function update(req, res) {
  res.json(await billService.updateBill(req.userId, req.params.id, validateBill(req.body)))
}

/** DELETE /api/bills/:id → 204 */
export async function remove(req, res) {
  await billService.deleteBill(req.userId, req.params.id)
  res.status(204).end()
}

/** POST /api/bills/:id/pay → 201 { bill, transaction, nextBill } */
export async function pay(req, res) {
  const payment = validatePayment(req.body)
  res.status(201).json(await billService.payBill(req.userId, req.params.id, payment))
}
