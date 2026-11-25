import './Logo.css'

/**
 * Marca do Finova: quadrado com "F" e o nome ao lado.
 * @param {{ showName?: boolean, inverse?: boolean }} props
 *   `showName={false}` mostra só o símbolo (menu recolhido); `inverse` é para fundos na cor principal.
 */
export default function Logo({ showName = true, inverse = false }) {
  return (
    <span className={`logo ${inverse ? 'logo--inverse' : ''}`.trim()}>
      <span className="logo__mark" aria-hidden="true">
        F
      </span>
      <span className={showName ? 'logo__name' : 'sr-only'}>Finova</span>
    </span>
  )
}
