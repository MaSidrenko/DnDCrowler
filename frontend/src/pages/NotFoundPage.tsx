import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Brand } from '../components/Brand'

export function NotFoundPage() {
  return (
    <main className="not-found-page">
      <Brand />
      <span className="not-found-code">404</span>
      <h1>Такой страницы нет</h1>
      <p>Возможно, адрес изменился или ссылка была скопирована не полностью.</p>
      <Link className="primary-button inline-button" to="/"><ArrowLeft size={18} /> На главную</Link>
    </main>
  )
}
