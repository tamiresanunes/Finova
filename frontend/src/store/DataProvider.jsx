import { useCallback, useEffect, useMemo, useReducer } from 'react'
import { resetMockData } from '../mocks/db.js'
import {
  alertService,
  billService,
  categoryService,
  goalService,
  settingsService,
  transactionService,
  DEFAULT_SETTINGS,
} from '../services/index.js'
import { NOT_INTEGRATED } from '../services/request.js'
import { DataContext } from './DataContext.js'

const initialState = {
  status: 'loading',
  error: null,
  categories: [],
  transactions: [],
  goals: [],
  bills: [],
  alerts: [],
  settings: DEFAULT_SETTINGS,
  // Conta as alterações feitas por `mutate`: quem busca dados direto da API (ex.: os blocos do
  // Dashboard) busca de novo quando o número muda (RN01.3)
  changes: 0,
}

/**
 * Transição da M7: com a API ligada, o que ainda não foi integrado responde NOT_INTEGRATED e entra
 * vazio, para o resto funcionar. Outros erros seguem.
 */
const orEmpty = (promise, empty) =>
  promise.catch((error) => {
    if (error?.code === NOT_INTEGRATED) return empty
    throw error
  })

function reducer(state, action) {
  switch (action.type) {
    case 'loaded':
      return { ...state, ...action.data, status: 'ready', error: null }
    case 'failed':
      // Se os dados já tinham carregado, continuam na tela; quem chamou mostra o erro
      return state.status === 'ready' ? state : { ...state, status: 'error', error: action.error }
    case 'changed':
      return { ...state, changes: state.changes + 1 }
    default:
      throw new Error(`Ação desconhecida: ${action.type}`)
  }
}

/**
 * Estado global com os dados do usuário logado (RN01.3 e RN09.1):
 * qualquer alteração feita por `mutate` aparece na hora em todas as telas.
 */
export default function DataProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState)

  const reload = useCallback(async () => {
    try {
      const [categories, transactions, goals, bills, alerts, settings] = await Promise.all([
        categoryService.list(),
        transactionService.list({ pageSize: 0 }),
        goalService.list(),
        billService.list(),
        alertService.list(), // alertas ativos, sem os dispensados e os desligados
        orEmpty(settingsService.get(), DEFAULT_SETTINGS),
      ])
      dispatch({
        type: 'loaded',
        data: {
          categories,
          transactions: transactions.items,
          goals,
          bills,
          alerts,
          settings,
        },
      })
    } catch (error) {
      dispatch({ type: 'failed', error })
      throw error
    }
  }, [])

  useEffect(() => {
    reload().catch(() => {})
  }, [reload])

  const mutate = useCallback(
    async (operation) => {
      const result = await operation()
      dispatch({ type: 'changed' })
      await reload().catch(() => {})
      return result
    },
    [reload],
  )

  const resetData = useCallback(
    () =>
      mutate(async () => {
        resetMockData()
      }),
    [mutate],
  )

  const value = useMemo(
    () => ({ ...state, reload, mutate, resetData }),
    [state, reload, mutate, resetData],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}
