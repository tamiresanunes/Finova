import ComponentesDemo from './ComponentesDemo.jsx'
import './DesignSystem.css'

// Página de referência do design system. Só existe em desenvolvimento (rota /design-system).

const palette = [
  { token: '--color-primary', name: 'Primária', color: 'Vinho ameixa', hex: '#6B3F45' },
  {
    token: '--color-primary-dark',
    name: 'Primária escura',
    color: 'Bordô profundo',
    hex: '#452A2F',
  },
  { token: '--color-accent', name: 'Destaque', color: 'Rosé queimado', hex: '#B8797B' },
  { token: '--color-bg', name: 'Fundo', color: 'Marfim', hex: '#F7F4EF' },
  { token: '--color-bg-secondary', name: 'Fundo secundário', color: 'Areia clara', hex: '#E9E2D9' },
  { token: '--color-card', name: 'Cards', color: 'Branco quente', hex: '#FFFDF9' },
  { token: '--color-text', name: 'Texto principal', color: 'Grafite quente', hex: '#292627' },
  { token: '--color-text-secondary', name: 'Texto secundário', color: 'Taupe', hex: '#756C69' },
  { token: '--color-border', name: 'Borda', color: 'Bege acinzentado', hex: '#D8D0CA' },
]

const semantic = [
  {
    token: '--color-success',
    soft: '--color-success-soft',
    name: 'Sucesso',
    use: 'Receitas, em dia',
  },
  { token: '--color-danger', soft: '--color-danger-soft', name: 'Erro', use: 'Despesas, crítico' },
  {
    token: '--color-warning',
    soft: '--color-warning-soft',
    name: 'Aviso',
    use: 'Atenção, perto do limite',
  },
  { token: '--color-info', soft: '--color-info-soft', name: 'Informação', use: 'Insights, dicas' },
]

const typography = [
  {
    className: 'text-display',
    name: 'Display / valor principal',
    spec: 'Newsreader 40 px · 500',
    sample: 'R$ 12.480,90',
  },
  {
    className: 'text-page-title',
    name: 'Título de página',
    spec: 'Newsreader 32 px · 500',
    sample: 'Visão geral',
  },
  {
    className: 'text-section-title',
    name: 'Título de seção',
    spec: 'Newsreader 24 px · 500',
    sample: 'Últimas transações',
  },
  {
    className: 'text-subtitle',
    name: 'Subtítulo',
    spec: 'Plus Jakarta Sans 18 px · 600',
    sample: 'Resumo de novembro',
  },
  {
    className: 'text-card-title',
    name: 'Título de card',
    spec: 'Plus Jakarta Sans 16 px · 600',
    sample: 'Gastos por categoria',
  },
  {
    className: 'text-body',
    name: 'Texto principal',
    spec: 'Plus Jakarta Sans 14 px · 400',
    sample: 'Acompanhe receitas e despesas em um só lugar.',
  },
  {
    className: 'text-body-secondary',
    name: 'Texto secundário',
    spec: 'Plus Jakarta Sans 13 px · 400',
    sample: '24/11/2026 · Alimentação',
  },
  {
    className: 'text-label',
    name: 'Label',
    spec: 'Plus Jakarta Sans 12 px · 600',
    sample: 'Valor da transação',
  },
  {
    className: 'text-button',
    name: 'Botão',
    spec: 'Plus Jakarta Sans 14 px · 600',
    sample: 'Nova transação',
  },
  {
    className: 'text-table',
    name: 'Tabela',
    spec: 'Plus Jakarta Sans 14 px · 400',
    sample: 'Supermercado · R$ 245,30',
  },
  {
    className: 'text-table-header',
    name: 'Cabeçalho de tabela',
    spec: 'Plus Jakarta Sans 12 px · 600',
    sample: 'Descrição',
  },
  {
    className: 'text-value',
    name: 'Valor em destaque',
    spec: 'Plus Jakarta Sans 20 px · 700',
    sample: 'R$ 8.200,00',
  },
  {
    className: 'text-caption',
    name: 'Caption',
    spec: 'Plus Jakarta Sans 11 px · 400',
    sample: 'Atualizado há 2 minutos',
  },
]

const spaces = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16]
const radii = ['sm', 'md', 'lg', 'xl', 'full']
const shadows = ['sm', 'md', 'lg']

export default function DesignSystem() {
  return (
    <main className="ds">
      <header className="ds__header">
        <h1 className="text-page-title">Design system</h1>
        <p className="text-body-secondary">
          Cores, tipografia e escalas do Finova. Tokens em <code>src/styles/tokens.css</code>.
        </p>
      </header>

      <section className="ds__section" aria-labelledby="ds-cores">
        <h2 id="ds-cores" className="text-section-title">
          Paleta
        </h2>
        <div className="ds__grid">
          {palette.map((c) => (
            <figure key={c.token} className="ds__swatch">
              <div className="ds__swatch-color" style={{ background: `var(${c.token})` }} />
              <figcaption>
                <p className="text-card-title">{c.name}</p>
                <p className="text-body-secondary">
                  {c.color} · {c.hex}
                </p>
                <code className="text-caption">{c.token}</code>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="ds__section" aria-labelledby="ds-semanticas">
        <h2 id="ds-semanticas" className="text-section-title">
          Cores semânticas
        </h2>
        <div className="ds__grid">
          {semantic.map((s) => (
            <div
              key={s.token}
              className="ds__semantic"
              style={{ background: `var(${s.soft})`, color: `var(${s.token})` }}
            >
              <p className="text-card-title">{s.name}</p>
              <p className="text-body">{s.use}</p>
              <code className="text-caption">{s.token}</code>
            </div>
          ))}
        </div>
      </section>

      <section className="ds__section" aria-labelledby="ds-tipografia">
        <h2 id="ds-tipografia" className="text-section-title">
          Tipografia
        </h2>
        <div className="ds__card">
          {typography.map((t) => (
            <div key={t.className} className="ds__type-row">
              <div className="ds__type-meta">
                <p className="text-label">{t.name}</p>
                <p className="text-caption">
                  {t.spec} · <code>.{t.className}</code>
                </p>
              </div>
              <p className={t.className}>{t.sample}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="ds__section" aria-labelledby="ds-escalas">
        <h2 id="ds-escalas" className="text-section-title">
          Escalas
        </h2>
        <div className="ds__scales">
          <div className="ds__card">
            <h3 className="text-card-title">Espaçamento</h3>
            {spaces.map((s) => (
              <div key={s} className="ds__space-row">
                <code className="text-caption">--space-{s}</code>
                <span className="ds__space-bar" style={{ width: `var(--space-${s})` }} />
              </div>
            ))}
          </div>
          <div className="ds__card">
            <h3 className="text-card-title">Bordas arredondadas</h3>
            <div className="ds__row">
              {radii.map((r) => (
                <div key={r} className="ds__radius" style={{ borderRadius: `var(--radius-${r})` }}>
                  <code className="text-caption">{r}</code>
                </div>
              ))}
            </div>
            <h3 className="text-card-title">Sombras</h3>
            <div className="ds__row">
              {shadows.map((s) => (
                <div key={s} className="ds__shadow" style={{ boxShadow: `var(--shadow-${s})` }}>
                  <code className="text-caption">{s}</code>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <ComponentesDemo />
    </main>
  )
}
