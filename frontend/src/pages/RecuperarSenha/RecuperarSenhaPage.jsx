import { useState } from 'react'
import { Link } from 'react-router'
import Button from '../../components/Button/Button.jsx'
import Input from '../../components/Input/Input.jsx'
import { PATHS } from '../../routes/paths.js'
import { authService } from '../../services/index.js'
import { isValidEmail } from '../../utils/validation.js'

/** "Esqueceu a senha?": pede o e-mail e confirma o envio do link para criar uma nova senha. */
export default function RecuperarSenhaPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sentTo, setSentTo] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const input = event.currentTarget.elements.namedItem('email')
    const message = !email.trim()
      ? 'Informe seu e-mail.'
      : !isValidEmail(email)
        ? 'Informe um e-mail válido.'
        : ''
    setError(message)
    setFormError('')
    if (message) return input.focus()

    setLoading(true)
    try {
      await authService.requestPasswordReset({ email: email.trim() })
      setSentTo(email.trim())
    } catch {
      setFormError('Não foi possível enviar o link. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  if (sentTo) {
    return (
      <div className="auth-form">
        <header className="auth-form__header">
          <h1 className="auth-form__title">Verifique seu e-mail</h1>
          <p className="auth-form__subtitle" role="status">
            Se existir uma conta com <strong>{sentTo}</strong>, você vai receber um link para criar
            uma nova senha.
          </p>
        </header>
        <Link to={PATHS.login} className="button button--primary button--full">
          Voltar para o login
        </Link>
      </div>
    )
  }

  return (
    <form className="auth-form" noValidate onSubmit={handleSubmit}>
      <header className="auth-form__header">
        <h1 className="auth-form__title">Esqueceu a senha?</h1>
        <p className="auth-form__subtitle">
          Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha.
        </p>
      </header>

      <Input
        label="E-mail"
        name="email"
        type="email"
        icon="mail"
        placeholder="voce@email.com"
        autoComplete="email"
        value={email}
        error={error}
        onChange={(event) => {
          setEmail(event.target.value)
          setError('')
        }}
      />

      {formError && (
        <p className="auth-form__error" role="alert">
          {formError}
        </p>
      )}

      <Button type="submit" fullWidth loading={loading}>
        Enviar link
      </Button>

      <p className="auth-form__switch">
        Lembrou a senha? <Link to={PATHS.login}>Entrar</Link>
      </p>
    </form>
  )
}
