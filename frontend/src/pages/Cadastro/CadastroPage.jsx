import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../auth/useAuth.js'
import Button from '../../components/Button/Button.jsx'
import Input from '../../components/Input/Input.jsx'
import PasswordInput from '../../components/PasswordInput/PasswordInput.jsx'
import { PATHS } from '../../routes/paths.js'
import { authService } from '../../services/index.js'
import { MIN_PASSWORD_LENGTH, focusFirstError, isValidEmail } from '../../utils/validation.js'

const EMPTY = { name: '', email: '', password: '', confirmPassword: '' }

/** RN29.1 a RN29.3: nome, e-mail válido e senha com pelo menos 8 caracteres, confirmada. */
function validate({ name, email, password, confirmPassword }) {
  const errors = {}
  if (!name.trim()) errors.name = 'Informe seu nome.'
  if (!email.trim()) errors.email = 'Informe seu e-mail.'
  else if (!isValidEmail(email)) errors.email = 'Informe um e-mail válido.'
  if (!password) errors.password = 'Crie uma senha.'
  else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`
  }
  if (!confirmPassword) errors.confirmPassword = 'Confirme a senha.'
  else if (confirmPassword !== password) errors.confirmPassword = 'As senhas não são iguais.'
  return errors
}

/** RF29: criar conta. Com sucesso, a pessoa já entra e vai para o Dashboard. */
export default function CadastroPage() {
  const { signIn } = useAuth()
  const [values, setValues] = useState(EMPTY)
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
    const form = event.currentTarget
    const found = validate(values)
    setErrors(found)
    setFormError('')
    if (Object.keys(found).length > 0) return focusFirstError(form, found)

    setLoading(true)
    try {
      const { name, email, password } = values
      signIn(await authService.register({ name, email, password }))
    } catch (error) {
      setLoading(false)
      if (error.fields) {
        setErrors(error.fields)
        focusFirstError(form, error.fields)
      } else {
        // Sem conexão ou tempo esgotado (status 0): a mensagem do cliente HTTP explica o motivo
        setFormError(
          error.status === 0 ? error.message : 'Não foi possível criar sua conta. Tente novamente.',
        )
      }
    }
  }

  return (
    <form className="auth-form" noValidate onSubmit={handleSubmit}>
      <header className="auth-form__header">
        <h1 className="auth-form__title">Crie sua conta</h1>
        <p className="auth-form__subtitle">Comece a organizar suas finanças em minutos</p>
      </header>

      <Input
        label="Nome"
        icon="user"
        placeholder="Seu nome"
        autoComplete="name"
        {...fieldProps('name')}
      />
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
        placeholder={`Mínimo de ${MIN_PASSWORD_LENGTH} caracteres`}
        autoComplete="new-password"
        {...fieldProps('password')}
      />
      <PasswordInput
        label="Confirmar senha"
        placeholder="Digite a senha de novo"
        autoComplete="new-password"
        {...fieldProps('confirmPassword')}
      />

      {formError && (
        <p className="auth-form__error" role="alert">
          {formError}
        </p>
      )}

      <Button type="submit" fullWidth loading={loading}>
        Criar conta
      </Button>

      <p className="auth-form__switch">
        Já tem conta? <Link to={PATHS.login}>Entrar</Link>
      </p>
    </form>
  )
}
