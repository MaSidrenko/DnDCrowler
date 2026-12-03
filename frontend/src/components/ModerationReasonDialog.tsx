import { ShieldAlert, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'

interface ModerationReasonDialogProps {
  title: string
  description: string
  actionLabel: string
  busy: boolean
  onCancel: () => void
  onConfirm: (reason: string) => void
}

export function ModerationReasonDialog({ title, description, actionLabel, busy, onCancel, onConfirm }: ModerationReasonDialogProps) {
  const [reason, setReason] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onConfirm(reason.trim())
  }

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onCancel() }}>
      <section className="moderation-dialog" role="dialog" aria-modal="true" aria-labelledby="moderation-dialog-title">
        <header><span><ShieldAlert size={20} /></span><div><h2 id="moderation-dialog-title">{title}</h2><p>{description}</p></div><button className="icon-button" type="button" disabled={busy} onClick={onCancel} aria-label="Закрыть"><X size={18} /></button></header>
        <form onSubmit={submit}>
          <div className="field-group"><label htmlFor="moderation-reason">Причина</label><textarea id="moderation-reason" rows={5} value={reason} onChange={(event) => setReason(event.target.value)} required maxLength={1000} autoFocus placeholder="Кратко опишите основание для действия" /></div>
          <div className="dialog-actions"><button className="secondary-button" type="button" disabled={busy} onClick={onCancel}>Отмена</button><button className="primary-button" type="submit" disabled={busy || !reason.trim()}>{busy ? 'Выполняем...' : actionLabel}</button></div>
        </form>
      </section>
    </div>
  )
}
