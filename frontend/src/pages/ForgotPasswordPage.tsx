import { KeyRound, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { requestPasswordReset } from '../api/auth'
import { SubmitButton } from '../components/SubmitButton'
import { getErrorMessage } from '../lib/errors'

export function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      await requestPasswordReset(email.trim())
      navigate(`/reset-password?email=${encodeURIComponent(email.trim())}`, { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Не удалось запросить восстановление пароля.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="auth-form-wrap">
      <header className="form-heading icon-heading">
        <span className="heading-icon"><KeyRound size={24} /></span>
        <h2>Восстановление пароля</h2>
        <p>Отправим короткий код, если аккаунт с таким email существует.</p>
      </header>
      {error && <div className="notice error" role="alert">{error}</div>}
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="field-group">
          <label htmlFor="reset-request-email">Email</label>
          <div className="input-with-actions">
            <Mail size={18} aria-hidden="true" />
            <input id="reset-request-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </div>
        </div>
        <SubmitButton type="submit" pending={pending}>Получить код</SubmitButton>
      </form>
      <p className="auth-switch"><Link to="/login">Вернуться ко входу</Link></p>
    </div>
  )
}
