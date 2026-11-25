// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8')

function token(name) {
  const match = css.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`))
  if (!match) throw new Error(`Token ${name} não encontrado em tokens.css`)
  return match[1].toUpperCase()
}

// Contraste WCAG 2.x entre duas cores hexadecimais
function luminance(hex) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

describe('paleta (PDF, com o vinho ajustado)', () => {
  it.each([
    ['--color-primary', '#7D2A42'],
    ['--color-primary-dark', '#4F1A2B'],
    ['--color-accent', '#B8797B'],
    ['--color-bg', '#F7F4EF'],
    ['--color-bg-secondary', '#E9E2D9'],
    ['--color-card', '#FFFDF9'],
    ['--color-text', '#292627'],
    ['--color-text-secondary', '#756C69'],
    ['--color-border', '#D8D0CA'],
  ])('%s é %s', (name, hex) => {
    expect(token(name)).toBe(hex)
  })
})

describe('contraste WCAG AA', () => {
  const fundos = ['--color-bg', '--color-card']
  const todosOsFundos = [...fundos, '--color-bg-secondary']

  // Texto normal: mínimo 4,5:1
  it.each([
    ...todosOsFundos.map((bg) => ['--color-text', bg]),
    ...fundos.map((bg) => ['--color-text-secondary', bg]),
    ...todosOsFundos.map((bg) => ['--color-primary', bg]),
    ...todosOsFundos.map((bg) => ['--color-primary-dark', bg]),
    ...todosOsFundos.flatMap((bg) =>
      ['--color-success', '--color-danger', '--color-warning', '--color-info'].map((fg) => [
        fg,
        bg,
      ]),
    ),
    ['--color-success', '--color-success-soft'],
    ['--color-danger', '--color-danger-soft'],
    ['--color-warning', '--color-warning-soft'],
    ['--color-info', '--color-info-soft'],
    ['--color-on-primary', '--color-primary'],
    ['--color-on-primary', '--color-primary-hover'],
    ['--color-primary-dark', '--color-primary-soft'],
  ])('texto %s sobre %s ≥ 4,5:1', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5)
  })

  // Texto grande, ícones e bordas de campos: mínimo 3:1
  it.each([
    ...fundos.map((bg) => ['--color-accent', bg]),
    ...fundos.map((bg) => ['--color-border-strong', bg]),
  ])('elemento %s sobre %s ≥ 3:1', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(3)
  })

  // Combinação proibida documentada em tokens.css: o teste avisa se ela passar a ser permitida
  it('texto secundário sobre areia clara fica abaixo de 4,5:1 (uso proibido)', () => {
    expect(contrast(token('--color-text-secondary'), token('--color-bg-secondary'))).toBeLessThan(
      4.5,
    )
  })
})
