import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/useAuth.js'
import Button from '../../components/Button/Button.jsx'
import Card from '../../components/Card/Card.jsx'
import Input from '../../components/Input/Input.jsx'
import LoadError from '../../components/LoadError/LoadError.jsx'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'
import PasswordInput from '../../components/PasswordInput/PasswordInput.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import { authService } from '../../services/index.js'
import { formatMonth } from '../../utils/date.js'
import { formatPhone } from '../../utils/format.js'
import { MIN_PASSWORD_LENGTH, focusFirstError, isValidEmail } from '../../utils/validation.js'
import './PerfilPage.css'

const initialsOf = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')

function validate({ name, email, phone }) {
  const errors = {}
  if (!name.trim()) errors.name = 'Informe seu nome.'
  if (!isValidEmail(email)) errors.email = 'Informe um e-mail válido.'
  const digits = phone.replace(/\D/g, '').length
  if (phone && digits !== 10 && digits !== 11) {
    errors.phone = 'Informe o telefone com DDD, como (11) 99999-0000.'
  }
  return errors
}

function ProfileForm({ profile, onSaved }) {
  const toast = useToast()
  const [values, setValues] = useState({
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    city: profile.city,
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return focusFirstError(form, found)

    setSaving(true)
    try {
      onSaved(await authService.updateProfile(values))
      toast.success('Perfil atualizado.')
    } catch (error) {
      if (error.fields) {
        setErrors(error.fields)
        focusFirstError(form, error.fields)
      } else {
        toast.error('Não foi possível salvar o perfil. Tente novamente.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="profile-form" noValidate onSubmit={handleSubmit}>
      <Input
        name="name"
        label="Nome"
        autoComplete="name"
        value={values.name}
        error={errors.name}
        onChange={(event) => update('name', event.target.value)}
      />
      <Input
        name="email"
        type="email"
        label="E-mail"
        autoComplete="email"
        value={values.email}
        error={errors.email}
        onChange={(event) => update('email', event.target.value)}
      />
      <Input
        name="phone"
        type="tel"
        label="Telefone"
        hint="Opcional"
        autoComplete="tel"
        placeholder="(11) 99999-0000"
        value={values.phone}
        error={errors.phone}
        onChange={(event) => update('phone', formatPhone(event.target.value))}
      />
      <Input
        name="city"
        label="Cidade"
        hint="Opcional"
        autoComplete="address-level2"
        placeholder="Ex.: São Paulo, SP"
        value={values.city}
        error={errors.city}
        onChange={(event) => update('city', event.target.value)}
      />
      <div className="profile-form__actions">
        <Button type="submit" loading={saving}>
          Salvar alterações
        </Button>
      </div>
    </form>
  )
}

const NO_PASSWORDS = { currentPassword: '', newPassword: '', confirmPassword: '' }

function validatePasswords({ currentPassword, newPassword, confirmPassword }) {
  const errors = {}
  if (!currentPassword) errors.currentPassword = 'Informe sua senha atual.'
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    errors.newPassword = `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`
  }
  if (confirmPassword !== newPassword) errors.confirmPassword = 'As senhas não são iguais.'
  return errors
}

/** Troca a senha conferindo a atual; a nova vale a partir do próximo login. */
function PasswordForm() {
  const toast = useToast()
  const [values, setValues] = useState(NO_PASSWORDS)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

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
    const found = validatePasswords(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return focusFirstError(form, found)

    setSaving(true)
    try {
      await authService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      })
      setValues(NO_PASSWORDS)
      toast.success('Senha alterada.')
    } catch (error) {
      if (error.fields) {
        setErrors(error.fields)
        focusFirstError(form, error.fields)
      } else {
        toast.error('Não foi possível trocar a senha. Tente novamente.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="profile-form" noValidate onSubmit={handleSubmit}>
      <PasswordInput
        label="Senha atual"
        autoComplete="current-password"
        {...fieldProps('currentPassword')}
      />
      <span className="profile-form__spacer" aria-hidden="true" />
      <PasswordInput
        label="Nova senha"
        placeholder={`Mínimo de ${MIN_PASSWORD_LENGTH} caracteres`}
        autoComplete="new-password"
        {...fieldProps('newPassword')}
      />
      <PasswordInput
        label="Confirmar nova senha"
        autoComplete="new-password"
        {...fieldProps('confirmPassword')}
      />
      <div className="profile-form__actions">
        <Button type="submit" variant="secondary" loading={saving}>
          Trocar senha
        </Button>
      </div>
    </form>
  )
}

/** Dados pessoais do usuário. Salvar atualiza o nome mostrado no resto do sistema. */
export default function PerfilPage() {
  const { updateUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let active = true
    authService
      .me()
      .then((user) => active && setProfile(user))
      .catch(() => active && setLoadError(true))
    return () => {
      active = false
    }
  }, [version])

  function handleSaved(user) {
    setProfile(user)
    updateUser(user)
  }

  let content
  if (loadError) {
    content = (
      <LoadError
        title="Não foi possível carregar o perfil"
        onRetry={() => {
          setLoadError(false)
          setVersion((v) => v + 1)
        }}
      />
    )
  } else if (!profile) {
    content = <Skeleton variant="rect" height={360} />
  } else {
    content = (
      <div className="profile">
        <Card className="profile-card">
          <div className="profile-card__header">
            <span className="profile-card__avatar" aria-hidden="true">
              {initialsOf(profile.name)}
            </span>
            <div>
              <h2 className="profile-card__name">{profile.name}</h2>
              {profile.createdAt && (
                <p className="profile-card__since">
                  Membro desde {formatMonth(profile.createdAt.slice(0, 7))}
                </p>
              )}
            </div>
          </div>
          <ProfileForm profile={profile} onSaved={handleSaved} />
        </Card>
        <Card className="profile-card" title="Senha" titleAs="h2">
          <PasswordForm />
        </Card>
      </div>
    )
  }

  return (
    <>
      <PageHeader title="Perfil" subtitle="Gerencie suas informações pessoais" />
      {content}
    </>
  )
}
