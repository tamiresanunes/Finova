import { Route, Routes } from 'react-router'
import AppLayout from './layouts/AppLayout/AppLayout.jsx'
import AuthLayout from './layouts/AuthLayout/AuthLayout.jsx'
import CadastroPage from './pages/Cadastro/CadastroPage.jsx'
import CategoriasPage from './pages/Categorias/CategoriasPage.jsx'
import ConfiguracoesPage from './pages/Configuracoes/ConfiguracoesPage.jsx'
import ContasPage from './pages/Contas/ContasPage.jsx'
import DashboardPage from './pages/Dashboard/DashboardPage.jsx'
import LoginPage from './pages/Login/LoginPage.jsx'
import MetasPage from './pages/Metas/MetasPage.jsx'
import NotFoundPage from './pages/NotFound/NotFoundPage.jsx'
import RecuperarSenhaPage from './pages/RecuperarSenha/RecuperarSenhaPage.jsx'
import OrcamentoPage from './pages/Orcamento/OrcamentoPage.jsx'
import PerfilPage from './pages/Perfil/PerfilPage.jsx'
import RelatoriosPage from './pages/Relatorios/RelatoriosPage.jsx'
import TransacoesPage from './pages/Transacoes/TransacoesPage.jsx'
import { PATHS } from './routes/paths.js'
import PrivateRoute from './routes/PrivateRoute.jsx'
import PublicOnlyRoute from './routes/PublicOnlyRoute.jsx'
import DataProvider from './store/DataProvider.jsx'
import TransactionFormProvider from './transactions/TransactionFormProvider.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route element={<AuthLayout />}>
          <Route path={PATHS.login} element={<LoginPage />} />
          <Route path={PATHS.cadastro} element={<CadastroPage />} />
          <Route path={PATHS.recuperarSenha} element={<RecuperarSenhaPage />} />
        </Route>
      </Route>

      <Route element={<PrivateRoute />}>
        <Route
          element={
            <DataProvider>
              <TransactionFormProvider>
                <AppLayout />
              </TransactionFormProvider>
            </DataProvider>
          }
        >
          <Route path={PATHS.dashboard} element={<DashboardPage />} />
          <Route path={PATHS.transacoes} element={<TransacoesPage />} />
          <Route path={PATHS.metas} element={<MetasPage />} />
          <Route path={PATHS.orcamento} element={<OrcamentoPage />} />
          <Route path={PATHS.contas} element={<ContasPage />} />
          <Route path={PATHS.relatorios} element={<RelatoriosPage />} />
          <Route path={PATHS.configuracoes} element={<ConfiguracoesPage />} />
          <Route path={PATHS.categorias} element={<CategoriasPage />} />
          <Route path={PATHS.perfil} element={<PerfilPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
