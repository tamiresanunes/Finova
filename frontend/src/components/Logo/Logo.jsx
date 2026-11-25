import './Logo.css'

/**
 * Marca do Finova: quadrado com "F" e o nome ao lado.
 * @param {{ showName?: boolean }} props `showName={false}` mostra só o símbolo (menu recolhido).
 */
export default function Logo({ showName = true }) {
  return (
    <span className="logo">
      <span className="logo__mark" aria-hidden="true">
        F
      </span>
      <span className={showName ? 'logo__name' : 'sr-only'}>Finova</span>
    </span>
  )
}
