// As telas acessam os dados só por estes serviços. Na integração (M7) muda só a implementação deles:
// cada um escolhe entre o simulado e a API com selectService (VITE_USE_MOCK).
export { ApiError, USE_MOCK } from './request.js'
export { alertService } from './alertService.js'
export { authService } from './authService.js'
export { billService } from './billService.js'
export { budgetService } from './budgetService.js'
export { categoryService } from './categoryService.js'
export { dashboardService } from './dashboardService.js'
export { goalService } from './goalService.js'
export { insightService } from './insightService.js'
export { reportService } from './reportService.js'
export { DEFAULT_SETTINGS, settingsService } from './settingsService.js'
export { transactionService } from './transactionService.js'
