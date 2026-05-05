import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { logout } from '../store/authSlice'
import './AdminPortal.css'

const NAV = [
  { to: '/portal/overview', tab: 'overview', label: 'Overview', icon: '📊' },
  { to: '/portal/users', tab: 'users', label: 'Users', icon: '👥' },
  { to: '/portal/events', tab: 'events', label: 'Events', icon: '📅' },
  { to: '/portal/audit', tab: 'audit', label: 'Audit log', icon: '📜' },
]

export default function AdminPortalLayout({ theme, onToggleTheme }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector((s) => s.auth.user)

  const handleLogout = () => {
    dispatch(logout())
    navigate('/portal/signin', { replace: true })
  }

  return (
    <div className="admin-portal-root">
      <div className="admin-portal-layout">
        <aside className="admin-portal-sidebar">
          <div className="admin-portal-sidebar-brand">
            <div className="portal-mark">S</div>
            <span className="portal-eyebrow">Suprimify</span>
            <strong>Operator portal</strong>
            <small>Convene platform administration</small>
          </div>
          <nav className="admin-portal-nav" aria-label="Operator navigation">
            {NAV.map((item) => (
              <NavLink
                key={item.tab}
                to={item.to}
                className={({ isActive }) => (isActive ? 'active' : '')}
              >
                <span className="nav-icon" aria-hidden>
                  {item.icon}
                </span>
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="admin-portal-sidebar-footer">
            <Link to="/">← Public Convene site</Link>
            <button type="button" onClick={onToggleTheme} title="Toggle theme">
              {theme === 'dark' ? '☀ Light UI' : '☾ Dark UI'}
            </button>
            <button type="button" onClick={handleLogout}>
              Sign out
            </button>
          </div>
        </aside>
        <div className="admin-portal-main">
          <header className="admin-portal-topbar">
            <div>
              <h1>Platform administration</h1>
              <span className="topbar-meta">
                Signed in as <strong>{user?.name}</strong> · {user?.email}
              </span>
            </div>
          </header>
          <div className="admin-portal-content">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  )
}
