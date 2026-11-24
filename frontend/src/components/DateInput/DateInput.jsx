import Input from '../Input/Input.jsx'

/**
 * Campo de data. O valor é sempre uma string "AAAA-MM-DD" (padrão do `<input type="date">`);
 * o navegador mostra no formato do usuário (dd/mm/aaaa no Brasil).
 */
export default function DateInput(props) {
  return <Input type="date" {...props} />
}
