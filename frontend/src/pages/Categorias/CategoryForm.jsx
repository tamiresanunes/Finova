import { useRef, useState } from 'react'
import Button from '../../components/Button/Button.jsx'
import Input from '../../components/Input/Input.jsx'
import Modal from '../../components/Modal/Modal.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import TypeToggle from '../../components/TypeToggle/TypeToggle.jsx'
import { categoryService } from '../../services/index.js'
import { useData } from '../../store/useData.js'
import { focusFirstError } from '../../utils/validation.js'

/** Cores que o usuário pode escolher, todas da paleta do Finova. */
const CATEGORY_COLORS = [
  { value: '#4f46e5', label: 'Índigo' },
  { value: '#0ea5e9', label: 'Azul' },
  { value: '#14b8a6', label: 'Verde-água' },
  { value: '#10b981', label: 'Verde' },
  { value: '#f59e0b', label: 'Amarelo' },
  { value: '#d97706', label: 'Laranja' },
  { value: '#ec4899', label: 'Rosa' },
  { value: '#8b5cf6', label: 'Roxo' },
  { value: '#64748b', label: 'Cinza' },
]

const TYPES = [
  { value: 'SAIDA', label: 'Despesa', tone: 'danger' },
  { value: 'ENTRADA', label: 'Receita', tone: 'success' },
]

/**
 * Modal para criar ou editar uma categoria do usuário. O tipo não muda depois de criada.
 * @param {{ category: object | null, onClose: () => void }} props `category` null = nova
 */
export default function CategoryForm({ category, onClose }) {
  const { mutate } = useData()
  const toast = useToast()
  const nameRef = useRef(null)
  const isNew = !category

  const [values, setValues] = useState(() => ({
    name: category?.name ?? '',
    type: category?.type ?? 'SAIDA',
    color: category?.color ?? CATEGORY_COLORS[0].value,
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    if (!values.name.trim()) {
      const found = { name: 'Informe o nome.' }
      setErrors(found)
      return focusFirstError(form, found)
    }

    setSaving(true)
    try {
      const input = { ...values, name: values.name.trim() }
      await mutate(() =>
        isNew ? categoryService.create(input) : categoryService.update(category.id, input),
      )
      toast.success(isNew ? 'Categoria criada.' : 'Categoria atualizada.')
      onClose()
    } catch (error) {
      setSaving(false)
      if (error.fields) {
        setErrors(error.fields)
        focusFirstError(form, error.fields)
      } else {
        toast.error('Não foi possível salvar a categoria. Tente novamente.')
      }
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? 'Nova categoria' : 'Editar categoria'}
      size="sm"
      initialFocusRef={nameRef}
    >
      <form className="category-form" noValidate onSubmit={handleSubmit}>
        <TypeToggle
          legend="Tipo"
          name="type"
          options={TYPES}
          value={values.type}
          disabled={!isNew}
          onChange={(type) => update('type', type)}
        />
        <Input
          ref={nameRef}
          name="name"
          label="Nome"
          placeholder="Ex.: Pets, Academia, Presentes"
          maxLength={40}
          value={values.name}
          error={errors.name}
          onChange={(event) => update('name', event.target.value)}
        />
        <fieldset className="color-picker">
          <legend>Cor</legend>
          <div className="color-picker__options">
            {CATEGORY_COLORS.map((color) => (
              <label key={color.value} className="color-picker__option" title={color.label}>
                <input
                  type="radio"
                  name="color"
                  value={color.value}
                  checked={values.color === color.value}
                  aria-label={color.label}
                  onChange={() => update('color', color.value)}
                />
                <span style={{ backgroundColor: color.value }} aria-hidden="true" />
              </label>
            ))}
          </div>
        </fieldset>
        <div className="category-form__actions">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving}>
            {isNew ? 'Criar categoria' : 'Salvar alterações'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
