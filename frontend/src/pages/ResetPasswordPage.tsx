import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { confirmPasswordReset } from '../api/auth'
import { PasswordField } from '../components/PasswordField'
import { SubmitButton } from '../components/SubmitButton'
import { getErrorMessage } from '../lib/errors'

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [email, setEmail] = useState(searchParams.get('email') ?? '')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [passwordRepeat, setPasswordRepeat] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (password !== passwordRepeat) {
      setError('Пароли не совпадают.')
      return
    }

    setPending(true)
    try {
      await confirmPasswordReset(email.trim(), code, password)
      navigate('/login', { replace: true, state: { message: 'Пароль изменён. Войдите с новым паролем.' } })
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Не удалось изменить пароль.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="auth-form-wrap auth-form-wide">
      <header className="form-heading">
        <span className="eyebrow">Новый пароль</span>
        <h2>Завершите восстановление</h2>
        <p>Код можно использовать только один раз.</p>
      </header>
      {error && <div className="notice error" role="alert">{error}</div>}
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="field-group">
          <label htmlFor="reset-email">Email</label>
          <input id="reset-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </div>
        <div className="field-group">
          <label htmlFor="reset-code">Код из письма</label>
          <input className="code-input" id="reset-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))} placeholder="000000" required />
        </div>
        <PasswordField id="new-password" label="Новый пароль" hint="От 8 до 72 символов" autoComplete="new-password" minLength={8} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} required />
        <PasswordField id="new-password-repeat" label="Повторите новый пароль" autoComplete="new-password" minLength={8} maxLength={72} value={passwordRepeat} onChange={(event) => setPasswordRepeat(event.target.value)} required />
        <SubmitButton type="submit" pending={pending}>Сохранить новый пароль</SubmitButton>
      </form>
      <p className="auth-switch"><Link to="/login">Вернуться ко входу</Link></p>
    </div>
  )
}
