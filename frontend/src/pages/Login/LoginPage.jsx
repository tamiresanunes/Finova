import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../auth/useAuth.js'
import Button from '../../components/Button/Button.jsx'
import Input from '../../components/Input/Input.jsx'
import PasswordInput from '../../components/PasswordInput/PasswordInput.jsx'
import { PATHS } from '../../routes/paths.js'
import { authService } from '../../services/index.js'
import { focusFirstError, isValidEmail } from '../../utils/validation.js'

function validate({ email, password }) {
  const errors = {}
  if (!email.trim()) errors.email = 'Informe seu e-mail.'
  else if (!isValidEmail(email)) errors.email = 'Informe um e-mail válido.'
  if (!password) errors.password = 'Informe sua senha.'
  return errors
}

/** RF30: entrar com e-mail e senha. Depois do login, a rota leva ao Dashboard. */
export default function LoginPage() {
  const { signIn, sessionExpired } = useAuth()
  const [values, setValues] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)

  const fieldProps = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => {
      setValues((current) => ({ ...current, [name]: event.target.value }))
      setErrors((current) => ({ ...current, [name]: undefined }))
    },
  })

  async function handleSubmit(event) {
    event.preventDefault()
    const found = validate(values)
    setErrors(found)
    setFormError('')
    if (Object.keys(found).length > 0) return focusFirstError(event.currentTarget, found)

    setLoading(true)
    try {
      signIn(await authService.login(values))
    } catch (error) {
      setLoading(false)
      if (error.fields) return setErrors(error.fields)
      // RN30.1: no 401 a mensagem é genérica, sem dizer se o erro foi no e-mail ou na senha.
      // Sem conexão ou tempo esgotado (status 0): a mensagem do cliente HTTP explica o motivo.
      setFormError(
        [0, 401].includes(error.status)
          ? error.message
          : 'Não foi possível entrar. Tente novamente.',
      )
    }
  }

  return (
    <form className="auth-form" noValidate onSubmit={handleSubmit}>
      <header className="auth-form__header">
        <h1 className="auth-form__title">Bem-vindo de volta</h1>
        <p className="auth-form__subtitle">Entre para acessar suas finanças</p>
      </header>

      <Input
        label="E-mail"
        type="email"
        icon="mail"
        placeholder="voce@email.com"
        autoComplete="email"
        {...fieldProps('email')}
      />
      <PasswordInput
        label="Senha"
        placeholder="Sua senha"
        autoComplete="current-password"
        labelAction={<Link to={PATHS.recuperarSenha}>Esqueceu a senha?</Link>}
        {...fieldProps('password')}
      />

      {sessionExpired && !formError && (
        <p className="auth-form__error" role="status">
          Sua sessão expirou. Entre novamente.
        </p>
      )}
      {formError && (
        <p className="auth-form__error" role="alert">
          {formError}
        </p>
      )}

      <Button type="submit" fullWidth loading={loading}>
        Entrar
      </Button>

      <p className="auth-form__switch">
        Não tem conta? <Link to={PATHS.cadastro}>Criar conta</Link>
      </p>
    </form>
  )
}
