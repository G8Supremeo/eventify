import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'

import './App.css'
import Navbar from './components/Navbar'
import Toast from './components/Toast'
import LandingPage from './pages/LandingPage'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'
import DiscoverPage from './pages/DiscoverPage'
import EventDetailPage from './pages/EventDetailPage'
import CreateEventPage from './pages/CreateEventPage'
import EditEventPage from './pages/EditEventPage'
import MyEventsPage from './pages/MyEventsPage'
import MyRsvpsPage from './pages/MyRsvpsPage'
import CalendarPage from './pages/CalendarPage'
import ProfilePage from './pages/ProfilePage'

import { fetchMe } from './store/authSlice'
import { fetchMyRsvps } from './store/rsvpsSlice'
import { useTheme } from './hooks/useTheme'
import { useToast } from './hooks/useToast'
import { useNotifications } from './hooks/useNotifications'
import { TOKEN_KEY } from './utils/api'

function ProtectedRoute({ children }) {
  const user = useSelector((state) => state.auth.user)
  const hydrated = useSelector((state) => state.auth.hydrated)
  const location = useLocation()
  if (!hydrated) return null
  if (!user) return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />
  return children
}

export default function App() {
  const dispatch = useDispatch()
  const { theme, toggleTheme } = useTheme()
  const { toasts, addToast, removeToast } = useToast()
  const user = useSelector((state) => state.auth.user)
  const hydrated = useSelector((state) => state.auth.hydrated)
  const myRsvps = useSelector((state) => state.rsvps.mine)

  // Hydrate auth on mount
  useEffect(() => {
    if (localStorage.getItem(TOKEN_KEY)) {
      dispatch(fetchMe())
    }
  }, [dispatch])

  // Refresh RSVPs whenever user changes (for notification scheduling)
  useEffect(() => {
    if (user) dispatch(fetchMyRsvps())
  }, [dispatch, user])

  useNotifications(myRsvps)

  if (!hydrated && localStorage.getItem(TOKEN_KEY)) {
    return (
      <div className="app-loading">
        <div className="spinner" />
        <p>Loading Convene…</p>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <Navbar theme={theme} onToggleTheme={toggleTheme} />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<LandingPage isAuthed={!!user} />} />
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage mode="login" />} />
          <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage mode="register" />} />

          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/calendar" element={<ProtectedRoute><CalendarPage /></ProtectedRoute>} />
          <Route path="/my-events" element={<ProtectedRoute><MyEventsPage /></ProtectedRoute>} />
          <Route path="/my-rsvps" element={<ProtectedRoute><MyRsvpsPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage addToast={addToast} /></ProtectedRoute>} />
          <Route path="/events/new" element={<ProtectedRoute><CreateEventPage addToast={addToast} /></ProtectedRoute>} />
          <Route path="/events/:id/edit" element={<ProtectedRoute><EditEventPage addToast={addToast} /></ProtectedRoute>} />

          {/* Public deep link — accepts numeric id or shareId */}
          <Route path="/events/:idOrShareId" element={<EventDetailPage addToast={addToast} />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <Toast toasts={toasts} removeToast={removeToast} />
    </div>
  )
}
