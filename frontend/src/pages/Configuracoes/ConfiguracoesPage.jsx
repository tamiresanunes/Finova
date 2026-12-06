import { useState } from 'react'
import { Link } from 'react-router'
import Card from '../../components/Card/Card.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'
import Skeleton from '../../components/Skeleton/Skeleton.jsx'
import Switch from '../../components/Switch/Switch.jsx'
import { useToast } from '../../components/Toast/useToast.js'
import { PATHS } from '../../routes/paths.js'
import { settingsService } from '../../services/index.js'
import { useData } from '../../store/useData.js'
import './ConfiguracoesPage.css'

const GROUPS = [
  {
    title: 'Notificações',
    icon: 'bell',
    items: [
      {
        key: 'spendingAlerts',
        label: 'Alertas de gasto alto',
        description: 'Receba quando gastar acima da média ou perto do limite do orçamento',
      },
      {
        key: 'goalReminders',
        label: 'Lembretes de metas',
        description: 'Avisos sobre metas atrasadas ou com prazo próximo',
      },
      {
        key: 'weeklySummary',
        label: 'Resumo semanal',
        description: 'Em breve: receba um resumo por e-mail',
        soon: true,
      },
    ],
  },
  {
    title: 'Aparência',
    icon: 'palette',
    items: [
      { key: 'animations', label: 'Animações', description: 'Ativar animações de transição' },
    ],
  },
  {
    title: 'Privacidade',
    icon: 'shield',
    items: [
      {
        key: 'hideBalances',
        label: 'Ocultar saldos',
        description: 'Esconder saldo, receitas e despesas no Dashboard',
      },
    ],
  },
  {
    title: 'Dados',
    icon: 'database',
    items: [
      {
        key: 'autoBackup',
        label: 'Backup automático',
        description: 'Em breve: fazer backup diário dos dados',
        soon: true,
      },
    ],
  },
]

const cardTitle = (icon, title) => (
  <span className="settings-card__title">
    <Icon name={icon} size={18} />
    {title}
  </span>
)

/**
 * Preferências do usuário. Cada chave é salva na hora e vale em todo o sistema.
 * As marcadas com `soon` ainda não fazem nada: aparecem desligadas e não podem ser mudadas.
 */
export default function ConfiguracoesPage() {
  const { status, settings, mutate } = useData()
  const toast = useToast()
  // Chave sendo salva: mostra o novo valor enquanto a requisição não volta
  const [saving, setSaving] = useState(null)

  async function change(key, value) {
    setSaving({ key, value })
    try {
      await mutate(() => settingsService.update({ [key]: value }))
      toast.success('Preferência salva.')
    } catch {
      toast.error('Não foi possível salvar a preferência. Tente novamente.')
    } finally {
      setSaving(null)
    }
  }

  return (
    <>
      <PageHeader title="Configurações" subtitle="Personalize sua experiência" />

      {status === 'loading' ? (
        <Skeleton variant="rect" height={420} />
      ) : (
        <div className="settings">
          {GROUPS.map((group) => (
            <Card key={group.title} title={cardTitle(group.icon, group.title)} titleAs="h2">
              <div className="settings-card__list">
                {group.items.map((item) => (
                  <Switch
                    key={item.key}
                    label={item.label}
                    description={item.description}
                    checked={
                      item.soon
                        ? false
                        : saving?.key === item.key
                          ? saving.value
                          : settings[item.key]
                    }
                    disabled={item.soon || saving !== null}
                    onChange={(value) => change(item.key, value)}
                  />
                ))}
              </div>
            </Card>
          ))}

          <Card title={cardTitle('tag', 'Categorias')} titleAs="h2">
            <div className="settings-card__link-row">
              <p className="settings-card__text">
                Crie, edite e organize as categorias de receitas e despesas.
              </p>
              <Link to={PATHS.categorias} className="button button--secondary button--sm">
                Gerenciar categorias
              </Link>
            </div>
          </Card>
        </div>
      )}
    </>
  )
}
