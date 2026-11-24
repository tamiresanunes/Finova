import { Route, Routes } from 'react-router'
import EmConstrucao from './pages/EmConstrucao.jsx'

// As rotas definitivas (Login, Dashboard, Transações, Metas...) entram na FE04.
export default function App() {
  return (
    <Routes>
      <Route path="*" element={<EmConstrucao />} />
    </Routes>
  )
}
