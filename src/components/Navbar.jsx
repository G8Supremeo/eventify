import { useEffect, useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { logout } from '../store/authSlice'

export default function Navbar({ theme, onToggleTheme }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const ref = useRef(null)
  const user = useSelector((state) => state.auth.user)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setUserMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleLogout = () => {
    dispatch(logout())
    setUserMenuOpen(false)
    navigate('/')
  }

  const close = () => setMenuOpen(false)

  return (
    <header className="navbar">
      <NavLink to={user ? '/dashboard' : '/'} className="brand" onClick={close}>
        <div className="brand-mark">S</div>
        <div className="brand-copy">
          <span className="brand-eyebrow">Suprimify</span>
          <span className="brand-name">Convene</span>
        </div>
      </NavLink>

      <button
        className="nav-toggle"
        onClick={() => setMenuOpen((v) => !v)}
        aria-label="Toggle menu"
        aria-expanded={menuOpen}
      >
        {menuOpen ? '✕' : '☰'}
      </button>

      <nav className={`nav-links${menuOpen ? ' open' : ''}`}>
        <NavLink to="/discover" onClick={close} className="nav-link">
          Discover
        </NavLink>
        {user && (
          <>
            <NavLink to="/dashboard" onClick={close} className="nav-link">
              Dashboard
            </NavLink>
            <NavLink to="/calendar" onClick={close} className="nav-link">
              Calendar
            </NavLink>
            <NavLink to="/events/new" onClick={close} className="nav-link nav-cta">
              + New event
            </NavLink>
          </>
        )}

        <button
          type="button"
          className="theme-toggle"
          onClick={onToggleTheme}
          aria-label="Toggle theme"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? '☀' : '☾'}
        </button>

        {user ? (
          <div className="nav-user" ref={ref}>
            <button
              type="button"
              className="avatar-button"
              onClick={() => setUserMenuOpen((v) => !v)}
              aria-label="Open user menu"
            >
              <span
                className="avatar-circle"
                style={{ background: `linear-gradient(135deg, ${user.avatarColor}, ${user.avatarColor}cc)` }}
              >
                {user.name?.[0]?.toUpperCase() || 'U'}
              </span>
            </button>
            {userMenuOpen && (
              <div className="user-menu">
                <div className="user-menu-header">
                  <span
                    className="avatar-circle"
                    style={{ background: `linear-gradient(135deg, ${user.avatarColor}, ${user.avatarColor}cc)` }}
                  >
                    {user.name?.[0]?.toUpperCase() || 'U'}
                  </span>
                  <div>
                    <strong>
                      {user.name}
                      {user.role === 'admin' && <span className="role-badge-inline">ADMIN</span>}
                    </strong>
                    <small>{user.email}</small>
                  </div>
                </div>
                {user.role === 'admin' && (
                  <button
                    className="user-menu-admin"
                    onClick={() => { setUserMenuOpen(false); close(); navigate('/portal/overview') }}
                  >
                    Operator portal
                  </button>
                )}
                <button onClick={() => { setUserMenuOpen(false); close(); navigate('/profile') }}>
                  Profile
                </button>
                <button onClick={() => { setUserMenuOpen(false); close(); navigate('/my-events') }}>
                  My events
                </button>
                <button onClick={() => { setUserMenuOpen(false); close(); navigate('/my-rsvps') }}>
                  My RSVPs
                </button>
                <button className="user-menu-logout" onClick={handleLogout}>
                  Sign out
                </button>
              </div>
            )}
          </div>
        ) : (
          <NavLink to="/login" onClick={close} className="nav-link">
            Sign in
          </NavLink>
        )}
      </nav>
    </header>
  )
}
