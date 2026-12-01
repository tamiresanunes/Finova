import { useState } from 'react'
import Badge from '../../components/Badge/Badge.jsx'
import Button from '../../components/Button/Button.jsx'
import Card from '../../components/Card/Card.jsx'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import { categoryService } from '../../services/index.js'
import { useData } from '../../store/useData.js'
import CategoryForm from './CategoryForm.jsx'
import './CategoriasPage.css'

const GROUPS = [
  { title: 'Receitas', filter: (c) => c.type === 'ENTRADA' },
  { title: 'Despesas', filter: (c) => c.type === 'SAIDA' },
  { title: 'Do sistema', filter: (c) => c.isSystem },
]

function CategoryRow({ category, onEdit, onDelete }) {
  return (
    <li className="category-row">
      <span
        className="category-row__dot"
        style={{ backgroundColor: category.color }}
        aria-hidden="true"
      />
      <span className="category-row__name">{category.name}</span>
      {category.isSystem ? (
        <Badge tone="info">Usada pelas metas</Badge>
      ) : category.isDefault ? (
        <Badge>Padrão</Badge>
      ) : (
        <span className="category-row__actions">
          <Button
            variant="ghost"
            size="sm"
            icon={<Icon name="pencil" size={16} />}
            aria-label={`Editar categoria ${category.name}`}
            onClick={onEdit}
          />
          <Button
            variant="ghost"
            size="sm"
            className="category-row__delete"
            icon={<Icon name="trash" size={16} />}
            aria-label={`Excluir categoria ${category.name}`}
            onClick={onDelete}
          />
        </span>
      )}
    </li>
  )
}

/**
 * Categorias de receitas e despesas. As padrão e "Metas/Reserva" não podem ser alteradas;
 * as criadas pelo usuário aparecem na hora nos formulários e filtros.
 */
export default function CategoriasPage() {
  const { status, categories, mutate } = useData()
  const toast = useToast()
  // undefined = fechado; null = nova categoria; objeto = edição
  const [editing, setEditing] = useState(undefined)
  const [deleting, setDeleting] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [removing, setRemoving] = useState(false)

  function askDelete(category) {
    setDeleteError('')
    setDeleting(category)
  }

  async function confirmDelete() {
    setRemoving(true)
    try {
      await mutate(() => categoryService.remove(deleting.id))
      toast.success('Categoria excluída.')
      setDeleting(null)
    } catch (error) {
      // Em uso por transações, contas ou orçamento: a mensagem diz quantos itens
      setDeleteError(
        error.status === 409
          ? `${error.message} Mude esses itens para outra categoria antes de excluir.`
          : 'Não foi possível excluir a categoria. Tente novamente.',
      )
    } finally {
      setRemoving(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Categorias"
        subtitle="Organize suas receitas e despesas do seu jeito"
        actions={
          <Button icon={<Icon name="plus" size={18} />} onClick={() => setEditing(null)}>
            Nova categoria
          </Button>
        }
      />

      {status === 'loading' ? (
        <Skeleton variant="rect" height={320} />
      ) : (
        <div className="categories-grid">
          {GROUPS.map((group) => {
            const items = categories
              .filter(group.filter)
              .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
            if (items.length === 0) return null
            return (
              <Card key={group.title} title={group.title} titleAs="h2">
                <ul className="category-list">
                  {items.map((category) => (
                    <CategoryRow
                      key={category.id}
                      category={category}
                      onEdit={() => setEditing(category)}
                      onDelete={() => askDelete(category)}
                    />
                  ))}
                </ul>
              </Card>
            )
          })}
        </div>
      )}

      {editing !== undefined && (
        <CategoryForm
          key={editing?.id ?? 'nova'}
          category={editing}
          onClose={() => setEditing(undefined)}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Excluir categoria?"
        message={
          deleting ? `"${deleting.name}" deixará de aparecer nos formulários e filtros.` : ''
        }
        confirmLabel="Excluir"
        tone="danger"
        loading={removing}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      >
        {deleteError && (
          <p className="category-delete-error" role="alert">
            {deleteError}
          </p>
        )}
      </ConfirmDialog>
    </>
  )
}
