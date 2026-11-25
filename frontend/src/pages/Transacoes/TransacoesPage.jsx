import Button from '../../components/Button/Button.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'
import { useTransactionForm } from '../../transactions/useTransactionForm.js'

// Tabela, filtros e exclusão entram nas FE09 a FE11.
export default function TransacoesPage() {
  const { openTransactionForm } = useTransactionForm()

  return (
    <PageHeader
      title="Transações"
      subtitle="Gerencie suas receitas e despesas"
      actions={
        <Button icon={<Icon name="plus" size={18} />} onClick={() => openTransactionForm()}>
          Nova transação
        </Button>
      }
    />
  )
}
