import FormField from '../FormField/FormField.jsx'

/**
 * Campo de texto com label, dica e erro.
 * Aceita todas as props de `<input>` (type, value, onChange, placeholder...).
 */
export default function Input({ label, id, hint, error, required, hideLabel, className, ...rest }) {
  return (
    <FormField {...{ label, id, hint, error, required, hideLabel, className }}>
      {(controlProps) => (
        <input type="text" className="field__control" {...controlProps} {...rest} />
      )}
    </FormField>
  )
}
