import { ClipboardList, Flag, LayoutDashboard, UsersRound } from 'lucide-react'
import { NavLink } from 'react-router-dom'

export function AdminNav() {
  return (
    <nav className="admin-nav" aria-label="Разделы администрирования">
      <NavLink to="/admin" end><LayoutDashboard size={16} /> Сводка</NavLink>
      <NavLink to="/admin/users"><UsersRound size={16} /> Пользователи</NavLink>
      <NavLink to="/admin/campaigns"><Flag size={16} /> Кампании</NavLink>
      <NavLink to="/admin/actions"><ClipboardList size={16} /> Журнал</NavLink>
    </nav>
  )
}
