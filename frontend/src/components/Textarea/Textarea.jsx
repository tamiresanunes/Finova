import FormField from '../FormField/FormField.jsx'

/** Campo de texto longo com label, dica e erro. */
export default function Textarea({
  label,
  id,
  hint,
  error,
  required,
  hideLabel,
  className,
  rows = 4,
  ...rest
}) {
  return (
    <FormField {...{ label, id, hint, error, required, hideLabel, className }}>
      {(controlProps) => (
        <textarea className="field__control" rows={rows} {...controlProps} {...rest} />
      )}
    </FormField>
  )
}
