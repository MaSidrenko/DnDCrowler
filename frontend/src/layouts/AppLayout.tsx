import { Outlet } from 'react-router-dom'
import { SiteHeader } from '../components/SiteHeader'

export function AppLayout() {
  return (
    <div className="site-shell">
      <SiteHeader />
      <div className="site-main">
        <Outlet />
      </div>
    </div>
  )
}
