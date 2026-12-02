import { Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { useState, type InputHTMLAttributes } from 'react'

interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  id: string
  label: string
  hint?: string
}

export function PasswordField({ id, label, hint, ...inputProps }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="field-group">
      <label htmlFor={id}>{label}</label>
      <div className="input-with-actions">
        <LockKeyhole size={18} aria-hidden="true" />
        <input id={id} type={visible ? 'text' : 'password'} {...inputProps} />
        <button
          className="icon-button input-action"
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
          title={visible ? 'Скрыть пароль' : 'Показать пароль'}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  )
}
