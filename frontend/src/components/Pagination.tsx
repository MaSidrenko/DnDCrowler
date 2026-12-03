import { ChevronLeft, ChevronRight } from 'lucide-react'

interface PaginationProps {
  page: number
  totalPages: number
  totalElements: number
  onChange: (page: number) => void
}

export function Pagination({ page, totalPages, totalElements, onChange }: PaginationProps) {
  if (totalPages <= 1) return <p className="pagination-summary">Всего записей: {totalElements}</p>
  return (
    <div className="pagination" aria-label="Пагинация">
      <span>Страница {page + 1} из {totalPages} · записей {totalElements}</span>
      <div>
        <button className="icon-button" type="button" disabled={page === 0} onClick={() => onChange(page - 1)} aria-label="Предыдущая страница"><ChevronLeft size={18} /></button>
        <button className="icon-button" type="button" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)} aria-label="Следующая страница"><ChevronRight size={18} /></button>
      </div>
    </div>
  )
}
