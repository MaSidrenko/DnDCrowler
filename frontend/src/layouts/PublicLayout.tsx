import { Outlet } from 'react-router-dom'
import { SiteHeader } from '../components/SiteHeader'

export function PublicLayout() {
  return (
    <div className="site-shell">
      <SiteHeader />
      <div className="site-main"><Outlet /></div>
    </div>
  )
}
