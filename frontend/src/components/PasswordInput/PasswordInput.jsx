import { useState } from 'react'
import Button from '../Button/Button.jsx'
import Icon from '../Icon/Icon.jsx'
import Input from '../Input/Input.jsx'

/** Campo de senha com cadeado e botão para mostrar ou esconder o que foi digitado. */
export default function PasswordInput(props) {
  const [visible, setVisible] = useState(false)

  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      icon="lock"
      action={
        <Button
          variant="ghost"
          size="sm"
          icon={<Icon name={visible ? 'eyeOff' : 'eye'} size={16} />}
          aria-label="Mostrar senha"
          aria-pressed={visible}
          onClick={() => setVisible((value) => !value)}
        />
      }
    />
  )
}
