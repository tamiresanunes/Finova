import { useAuth } from '../../auth/useAuth.js'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'

const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(new Date())

// Cards, gráficos e listas do Dashboard entram nas FE12 a FE15.
export default function DashboardPage() {
  const { user } = useAuth()
  const firstName = user?.name?.split(' ')[0] ?? ''

  return (
    <PageHeader
      title={`Olá, ${firstName}`}
      subtitle={`Aqui está o resumo do seu mês de ${monthName}`}
    />
  )
}
