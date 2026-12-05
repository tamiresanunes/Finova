// Regras de cálculo do Finova. Funções puras: recebem os dados (e a data de hoje, quando precisam)
// e não alteram nada. O backend vai usar as mesmas regras.
export { SEVERITY, generateAlerts } from './alerts.js'
export { BILL_STATUS, calcBillStatus, describeBill } from './bills.js'
export { INSIGHT_TYPE, MAX_INSIGHTS, generateInsights } from './insights.js'
export { calcCategoryReport, calcMonthComparison } from './reports.js'
export { BUDGET_STATUS, calcBudgetUsage } from './budget.js'
export {
  GOAL_STATUS,
  calcGoalAccumulated,
  calcGoalExpectedProgress,
  calcGoalProgress,
  calcGoalStatus,
  describeGoal,
} from './goals.js'
export {
  calcBalance,
  calcBalanceEvolution,
  calcExpensesByCategory,
  calcMonthTotals,
} from './transactions.js'
