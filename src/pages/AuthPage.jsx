import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { clearAuthError, loginUser, registerUser } from '../store/authSlice'
import { REMEMBERED_EMAIL_KEY } from '../utils/api'

const passwordStrength = (pw) => {
  if (!pw) return { level: 0, label: '' }
  let score = 0
  if (pw.length >= 6) score++
  if (pw.length >= 10) score++
  if (/[A-Z]/.test(pw)) score++
  if (/\d/.test(pw)) score++
  if (/[^a-zA-Z0-9]/.test(pw)) score++
  if (score <= 2) return { level: 1, label: 'Weak' }
  if (score <= 3) return { level: 2, label: 'OK' }
  return { level: 3, label: 'Strong' }
}

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const authError = useSelector((s) => s.auth.error)
  const status = useSelector((s) => s.auth.status)

  const [form, setForm] = useState({
    name: '',
    email: localStorage.getItem(REMEMBERED_EMAIL_KEY) || '',
    password: '',
  })
  const [remember, setRemember] = useState(Boolean(localStorage.getItem(REMEMBERED_EMAIL_KEY)))
  const [localError, setLocalError] = useState('')
  const strength = passwordStrength(form.password)

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setLocalError('')
    dispatch(clearAuthError())
    try {
      const action = isRegister ? registerUser(form) : loginUser({ email: form.email, password: form.password })
      const result = await dispatch(action).unwrap()
      if (result) {
        if (remember) localStorage.setItem(REMEMBERED_EMAIL_KEY, form.email.trim().toLowerCase())
        else localStorage.removeItem(REMEMBERED_EMAIL_KEY)
        const redirect = new URLSearchParams(location.search).get('redirect')
        navigate(redirect || '/dashboard')
      }
    } catch (err) {
      setLocalError(err)
    }
  }

  const error = localError || authError
  const submitting = status === 'loading'

  return (
    <div className="auth-page">
      <aside className="auth-hero">
        <div className="auth-hero-content">
          <div className="auth-hero-mark">S</div>
          <h2>Suprimify Convene</h2>
          <p>Where local AI communities plan, share, and gather.</p>
          <ul className="auth-bullets">
            <li><span aria-hidden>🔗</span> Shareable RSVP links — no login needed to attend</li>
            <li><span aria-hidden>🗺️</span> Map-pinned venues for in-person meetups</li>
            <li><span aria-hidden>🔔</span> Browser reminders before kick-off</li>
            <li><span aria-hidden>↻</span> Recurring weekly / biweekly / monthly series</li>
          </ul>
        </div>
      </aside>

      <main className="auth-main">
        <section className="auth-card">
          <h1>{isRegister ? 'Create your account' : 'Welcome back'}</h1>
          <p className="auth-sub">
            {isRegister
              ? 'Start hosting local AI meetups in two minutes.'
              : 'Sign in to manage events and RSVPs.'}
          </p>

          <form onSubmit={submit}>
            {isRegister && (
              <label className="form-field">
                <span>Full name</span>
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={form.name}
                  onChange={update('name')}
                  placeholder="Ada Lovelace"
                />
              </label>
            )}

            <label className="form-field">
              <span>Email</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={update('email')}
                placeholder="you@example.com"
              />
            </label>

            <label className="form-field">
              <span>Password</span>
              <input
                type="password"
                required
                minLength={6}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                value={form.password}
                onChange={update('password')}
                placeholder={isRegister ? 'Min 6 characters' : '••••••••'}
              />
              {isRegister && form.password && (
                <div className="strength-meter">
                  <div className={`strength-bar level-${strength.level}`} />
                  <span>{strength.label}</span>
                </div>
              )}
            </label>

            <label className="remember-row">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              <span>Remember my email</span>
            </label>

            {error && <p className="form-error">{error}</p>}

            <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={submitting}>
              {submitting ? '…' : isRegister ? 'Create account' : 'Sign in'}
            </button>
          </form>

          <p className="auth-switch">
            {isRegister ? 'Already have an account? ' : 'New to Convene? '}
            <Link to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Sign in' : 'Create account'}
            </Link>
          </p>
          {!isRegister && (
            <p className="auth-operator-link">
              <Link to="/portal/signin">Platform administrator? Sign in via the operator portal →</Link>
            </p>
          )}
        </section>
      </main>
    </div>
  )
}
