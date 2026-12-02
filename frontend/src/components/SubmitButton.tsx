import { LoaderCircle } from 'lucide-react'
import type { ButtonHTMLAttributes, PropsWithChildren } from 'react'

interface SubmitButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  pending?: boolean
}

export function SubmitButton({ pending, children, disabled, ...props }: PropsWithChildren<SubmitButtonProps>) {
  return (
    <button className="primary-button" disabled={pending || disabled} {...props}>
      {pending && <LoaderCircle className="spin" size={18} aria-hidden="true" />}
      {children}
    </button>
  )
}
