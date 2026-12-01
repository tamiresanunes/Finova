import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/useAuth.js'
import Button from '../../components/Button/Button.jsx'
import Card from '../../components/Card/Card.jsx'
import Input from '../../components/Input/Input.jsx'
import LoadError from '../../components/LoadError/LoadError.jsx'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import { authService } from '../../services/index.js'
import { formatMonth } from '../../utils/date.js'
import { formatPhone } from '../../utils/format.js'
import { focusFirstError, isValidEmail } from '../../utils/validation.js'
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
    )
  }

  return (
    <>
      <PageHeader title="Perfil" subtitle="Gerencie suas informações pessoais" />
      {content}
    </>
  )
}
