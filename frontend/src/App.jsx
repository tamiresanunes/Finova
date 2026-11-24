import { Route, Routes } from 'react-router'
import DesignSystem from './pages/DesignSystem/DesignSystem.jsx'
import EmConstrucao from './pages/EmConstrucao.jsx'

// As rotas definitivas (Login, Dashboard, Transações, Metas...) entram na FE04.
export default function App() {
  return (
    <Routes>
      {import.meta.env.DEV && <Route path="/design-system" element={<DesignSystem />} />}
      <Route path="*" element={<EmConstrucao />} />
    </Routes>
  )
}
