import { MailCheck } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { confirmEmail, resendEmailCode } from '../api/auth'
import { SubmitButton } from '../components/SubmitButton'
import { getErrorMessage } from '../lib/errors'

const RESEND_DELAY_SECONDS = 60

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [email, setEmail] = useState(searchParams.get('email') ?? '')
  const [code, setCode] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [pending, setPending] = useState(false)
  const [resending, setResending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setInterval(() => setCooldown((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  async function handleConfirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      await confirmEmail(email.trim(), code)
      navigate('/login', { replace: true, state: { message: 'Email подтверждён. Теперь можно войти.' } })
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Код неверный, использован или истёк.'))
    } finally {
      setPending(false)
    }
  }

  async function handleResend() {
    setError(null)
    setNotice(null)
    setResending(true)
    try {
      await resendEmailCode(email.trim())
      setNotice('Новый код отправлен на указанный email.')
      setCooldown(RESEND_DELAY_SECONDS)
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Не удалось отправить новый код.'))
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="auth-form-wrap">
      <header className="form-heading icon-heading">
        <span className="heading-icon"><MailCheck size={24} /></span>
        <h2>Подтвердите email</h2>
        <p>Введите шестизначный код из письма. Он привязан к адресу аккаунта.</p>
      </header>
      {notice && <div className="notice success" role="status">{notice}</div>}
      {error && <div className="notice error" role="alert">{error}</div>}
      <form className="auth-form" onSubmit={handleConfirm}>
        <div className="field-group">
          <label htmlFor="verify-email">Email</label>
          <input id="verify-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </div>
        <div className="field-group">
          <label htmlFor="verify-code">Код подтверждения</label>
          <input className="code-input" id="verify-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))} placeholder="000000" required />
        </div>
        <SubmitButton type="submit" pending={pending}>Подтвердить email</SubmitButton>
      </form>
      <button className="text-button" type="button" onClick={() => void handleResend()} disabled={resending || cooldown > 0 || !email}>
        {cooldown > 0 ? `Отправить повторно через ${cooldown} сек.` : 'Отправить код повторно'}
      </button>
      <p className="auth-switch"><Link to="/login">Вернуться ко входу</Link></p>
    </div>
  )
}
