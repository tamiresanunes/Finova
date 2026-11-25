import { Link } from 'react-router'
import { PATHS } from '../../routes/paths.js'

// O formulário de login entra na FE07.
export default function LoginPage() {
  return (
    <>
      <h1 className="text-section-title">Entrar</h1>
      <p className="text-body-secondary">
        Ainda não tem conta? <Link to={PATHS.cadastro}>Criar conta</Link>
      </p>
    </>
  )
}
