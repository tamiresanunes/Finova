import { Link } from 'react-router'
import '../../components/Button/Button.css'
import Logo from '../../components/Logo/Logo.jsx'
import { PATHS } from '../../routes/paths.js'
import './NotFoundPage.css'

export default function NotFoundPage() {
  return (
    <main className="not-found">
      <Logo />
      <p className="not-found__code" aria-hidden="true">
        404
      </p>
      <h1 className="text-section-title">Página não encontrada</h1>
      <p className="text-body-secondary">O endereço que você abriu não existe ou foi movido.</p>
      <Link to={PATHS.dashboard} className="button button--primary button--md">
        Voltar para o Dashboard
      </Link>
    </main>
  )
}
