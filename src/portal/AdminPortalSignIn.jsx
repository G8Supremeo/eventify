import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { clearAuthError, loginUser, logout } from '../store/authSlice'
import { REMEMBERED_EMAIL_KEY } from '../utils/api'
import './AdminPortal.css'

export default function AdminPortalSignIn({ addToast }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const user = useSelector((s) => s.auth.user)
  const hydrated = useSelector((s) => s.auth.hydrated)
  const authError = useSelector((s) => s.auth.error)
  const status = useSelector((s) => s.auth.status)

  const [email, setEmail] = useState(() => localStorage.getItem(REMEMBERED_EMAIL_KEY) || '')
  const [password, setPassword] = useState('')
  const [localError, setLocalError] = useState('')

  const redirectTarget = searchParams.get('redirect') || '/portal/overview'

  useEffect(() => {
    if (!hydrated) return
    if (user?.role === 'admin') {
      navigate(redirectTarget.startsWith('/portal') ? redirectTarget : '/portal/overview', { replace: true })
    }
  }, [hydrated, user, navigate, redirectTarget])

  const submit = async (e) => {
    e.preventDefault()
    setLocalError('')
    dispatch(clearAuthError())
    try {
      const result = await dispatch(loginUser({ email, password })).unwrap()
      if (result.role !== 'admin') {
        dispatch(logout())
        setLocalError('This portal is only for platform administrators. Use the public site to sign in as an organizer.')
        addToast?.('Administrator role required for the operator portal.', 'error')
        return
      }
      navigate(redirectTarget.startsWith('/portal') ? redirectTarget : '/portal/overview', { replace: true })
    } catch (err) {
      setLocalError(typeof err === 'string' ? err : 'Sign-in failed')
    }
  }

  const error = localError || authError
  const busy = status === 'loading'

  if (!hydrated) {
    return (
      <div className="admin-portal-root">
        <div className="admin-portal-signin-page">
          <p style={{ color: '#94a3b8' }}>Loading…</p>
        </div>
      </div>
    )
  }

  if (user?.role === 'admin') {
    return (
      <div className="admin-portal-root">
        <div className="admin-portal-signin-page">
          <p style={{ color: '#94a3b8' }}>Redirecting…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-portal-root">
      <div className="admin-portal-signin-page">
        <div className="admin-portal-signin-card">
          <div className="portal-mark">S</div>
          <span className="portal-eyebrow">Suprimify Convene</span>
          <h1>Operator portal</h1>
          <p className="portal-sub">
            Dedicated sign-in for platform administrators. Organizers and attendees should use the{' '}
            <Link to="/login">public sign-in</Link>.
          </p>

          {error ? <p className="portal-error">{error}</p> : null}

          <form onSubmit={submit}>
            <label className="form-field">
              <span>Email</span>
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@yourdomain.com"
              />
            </label>
            <label className="form-field" style={{ marginTop: '1rem', display: 'block' }}>
              <span>Password</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </label>
            <button type="submit" className="portal-submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Enter operator portal'}
            </button>
          </form>

          <div className="portal-footer-links">
            <Link to="/">← Back to Convene home</Link>
            <Link to="/login">Public organizer sign-in</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
