import { Link } from 'react-router'
import { PATHS } from '../../routes/paths.js'

// O formulário de cadastro entra na FE07.
export default function CadastroPage() {
  return (
    <>
      <h1 className="text-section-title">Criar conta</h1>
      <p className="text-body-secondary">
        Já tem conta? <Link to={PATHS.login}>Entrar</Link>
      </p>
    </>
  )
}
