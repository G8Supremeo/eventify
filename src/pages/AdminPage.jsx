import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { apiFetch } from '../utils/api'
import { CATEGORIES } from '../utils/categories'
import { formatEventDate } from '../utils/dates'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'users', label: 'Users' },
  { id: 'events', label: 'Events' },
  { id: 'audit', label: 'Audit log' },
]

const VALID_TABS = TABS.map((t) => t.id)

function Stat({ label, value, hint }) {
  return (
    <div className="admin-stat">
      <span className="admin-stat-value">{value}</span>
      <span className="admin-stat-label">{label}</span>
      {hint ? <span className="admin-stat-hint">{hint}</span> : null}
    </div>
  )
}

export default function AdminPage({ addToast }) {
  const me = useSelector((state) => state.auth.user)
  const { tab: tabParam } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const portal = location.pathname.startsWith('/portal/')
  const tab = VALID_TABS.includes(tabParam) ? tabParam : 'overview'
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [events, setEvents] = useState([])
  const [audit, setAudit] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)

  const loadStats = useCallback(async () => {
    try {
      const data = await apiFetch('/admin/stats')
      setStats(data)
    } catch (err) {
      addToast?.(err.message, 'error')
    }
  }, [addToast])

  const loadUsers = useCallback(async (q = '') => {
    setLoading(true)
    try {
      const data = await apiFetch(`/admin/users${q ? `?search=${encodeURIComponent(q)}` : ''}`)
      setUsers(data.users)
    } catch (err) {
      addToast?.(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [addToast])

  const loadEvents = useCallback(async (q = '') => {
    setLoading(true)
    try {
      const data = await apiFetch(`/admin/events${q ? `?search=${encodeURIComponent(q)}` : ''}`)
      setEvents(data.events)
    } catch (err) {
      addToast?.(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [addToast])

  const loadAudit = useCallback(async () => {
    setLoading(true)
    try {
      const data = await apiFetch('/admin/audit')
      setAudit(data.entries)
    } catch (err) {
      addToast?.(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [addToast])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  useEffect(() => {
    if (portal && tabParam && !VALID_TABS.includes(tabParam)) {
      navigate('/portal/overview', { replace: true })
    }
  }, [portal, tabParam, navigate])

  useEffect(() => {
    if (tab === 'users') loadUsers(search)
    if (tab === 'events') loadEvents(search)
    if (tab === 'audit') loadAudit()
  }, [tab, loadUsers, loadEvents, loadAudit]) // intentional — search via button

  const onSearch = (e) => {
    e.preventDefault()
    if (tab === 'users') loadUsers(search)
    if (tab === 'events') loadEvents(search)
  }

  const setRole = async (user, role) => {
    try {
      const data = await apiFetch(`/admin/users/${user.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      })
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, ...data.user } : u)))
      addToast?.(`${user.name} is now ${role === 'admin' ? 'an administrator' : 'a regular user'}.`, 'success')
      loadStats()
    } catch (err) {
      addToast?.(err.message, 'error')
    }
  }

  const setSuspended = async (user, suspended) => {
    try {
      const data = await apiFetch(`/admin/users/${user.id}/suspend`, {
        method: 'PATCH',
        body: JSON.stringify({ suspended }),
      })
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, ...data.user } : u)))
      addToast?.(suspended ? `${user.name} suspended.` : `${user.name} reinstated.`, 'success')
      loadStats()
    } catch (err) {
      addToast?.(err.message, 'error')
    }
  }

  const deleteUser = async (user) => {
    if (!window.confirm(`Permanently delete ${user.name} (${user.email}) and all their events / RSVPs?`)) return
    try {
      await apiFetch(`/admin/users/${user.id}`, { method: 'DELETE' })
      setUsers((prev) => prev.filter((u) => u.id !== user.id))
      addToast?.(`${user.name} deleted.`, 'success')
      loadStats()
    } catch (err) {
      addToast?.(err.message, 'error')
    }
  }

  const toggleFeature = async (event) => {
    try {
      const data = await apiFetch(`/admin/events/${event.id}/feature`, {
        method: 'PATCH',
        body: JSON.stringify({ featured: !event.featured }),
      })
      setEvents((prev) => prev.map((e) => (e.id === event.id ? { ...e, ...data.event } : e)))
      addToast?.(data.event.featured ? 'Event featured platform-wide.' : 'Event unfeatured.', 'success')
      loadStats()
    } catch (err) {
      addToast?.(err.message, 'error')
    }
  }

  const adminDeleteEvent = async (event) => {
    if (!window.confirm(`Delete "${event.title}"? This will also remove all RSVPs.`)) return
    try {
      await apiFetch(`/events/${event.id}`, { method: 'DELETE' })
      setEvents((prev) => prev.filter((e) => e.id !== event.id))
      addToast?.('Event removed.', 'success')
      loadStats()
    } catch (err) {
      addToast?.(err.message, 'error')
    }
  }

  const categoryLookup = useMemo(
    () => Object.fromEntries(CATEGORIES.map((c) => [c.id, c])),
    [],
  )

  return (
    <div className={`page admin-page${portal ? ' admin-page--portal' : ''}`}>
      {!portal && (
        <header className="admin-header">
          <div>
            <span className="admin-eyebrow">Platform owner</span>
            <h1>Admin console</h1>
            <p>
              Welcome, <strong>{me?.name}</strong>. You have full moderation access to Suprimify Convene.
            </p>
          </div>
          <div className="admin-role-badge">
            <span className="role-dot" /> Administrator
          </div>
        </header>
      )}

      {!portal && (
        <nav className="admin-tabs" aria-label="Section tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`admin-tab${tab === t.id ? ' active' : ''}`}
              onClick={() => {
                setSearch('')
                navigate(`/portal/${t.id}`)
              }}
            >
              {t.label}
            </button>
          ))}
        </nav>
      )}

      {tab === 'overview' && (
        <section className="admin-section">
          {stats ? (
            <>
              <div className="admin-stats-grid">
                <Stat label="Total users" value={stats.totalUsers} hint={`+${stats.newUsersThisWeek} this week`} />
                <Stat label="Administrators" value={stats.admins} />
                <Stat label="Suspended" value={stats.suspended} />
                <Stat label="Total events" value={stats.totalEvents} hint={`+${stats.newEventsThisWeek} this week`} />
                <Stat label="Upcoming events" value={stats.upcomingEvents} />
                <Stat label="Featured events" value={stats.featuredEvents} />
                <Stat label="Confirmed RSVPs" value={stats.totalRsvps} />
              </div>
              <div className="admin-card">
                <h3>Events by category</h3>
                {stats.byCategory.length ? (
                  <ul className="admin-bars">
                    {stats.byCategory.map((row) => {
                      const meta = categoryLookup[row.category] || { label: row.category, color: '#7c3aed', emoji: '•' }
                      const max = Math.max(...stats.byCategory.map((r) => r.count))
                      return (
                        <li key={row.category}>
                          <span className="admin-bar-label">
                            <span className="admin-bar-emoji" style={{ background: `${meta.color}22`, color: meta.color }}>
                              {meta.emoji}
                            </span>
                            {meta.label}
                          </span>
                          <span className="admin-bar-track">
                            <span
                              className="admin-bar-fill"
                              style={{ width: `${(row.count / max) * 100}%`, background: meta.color }}
                            />
                          </span>
                          <span className="admin-bar-count">{row.count}</span>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <p className="muted">No events on the platform yet.</p>
                )}
              </div>
            </>
          ) : (
            <p className="muted">Loading platform stats…</p>
          )}
        </section>
      )}

      {tab === 'users' && (
        <section className="admin-section">
          <form className="admin-search" onSubmit={onSearch}>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email"
            />
            <button type="submit" className="btn-secondary">Search</button>
            <button type="button" className="btn-ghost" onClick={() => { setSearch(''); loadUsers('') }}>Reset</button>
          </form>
          {loading ? <p className="muted">Loading users…</p> : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Events</th>
                    <th>RSVPs</th>
                    <th>Joined</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className={u.suspended ? 'row-suspended' : ''}>
                      <td>
                        <div className="admin-user-cell">
                          <span
                            className="avatar-circle small"
                            style={{ background: `linear-gradient(135deg, ${u.avatarColor}, ${u.avatarColor}cc)` }}
                          >
                            {u.name?.[0]?.toUpperCase()}
                          </span>
                          <span>{u.name}{u.id === me?.id ? <em className="muted"> (you)</em> : null}</span>
                        </div>
                      </td>
                      <td>{u.email}</td>
                      <td>
                        <span className={`role-pill role-${u.role}`}>{u.role}</span>
                      </td>
                      <td>{u.eventsCount}</td>
                      <td>{u.rsvpCount}</td>
                      <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td>
                        {u.suspended ? <span className="status-pill suspended">Suspended</span> : <span className="status-pill active">Active</span>}
                      </td>
                      <td className="admin-actions">
                        {u.role === 'admin' ? (
                          <button className="btn-ghost" onClick={() => setRole(u, 'user')} disabled={u.id === me?.id}>
                            Demote
                          </button>
                        ) : (
                          <button className="btn-ghost" onClick={() => setRole(u, 'admin')}>
                            Promote
                          </button>
                        )}
                        {u.suspended ? (
                          <button className="btn-ghost" onClick={() => setSuspended(u, false)}>Reinstate</button>
                        ) : (
                          <button className="btn-ghost" onClick={() => setSuspended(u, true)} disabled={u.id === me?.id}>
                            Suspend
                          </button>
                        )}
                        <button className="btn-danger-ghost" onClick={() => deleteUser(u)} disabled={u.id === me?.id}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr><td colSpan="8" className="muted center">No users match.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'events' && (
        <section className="admin-section">
          <form className="admin-search" onSubmit={onSearch}>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by event title or organizer"
            />
            <button type="submit" className="btn-secondary">Search</button>
            <button type="button" className="btn-ghost" onClick={() => { setSearch(''); loadEvents('') }}>Reset</button>
          </form>
          {loading ? <p className="muted">Loading events…</p> : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Organizer</th>
                    <th>Date</th>
                    <th>Category</th>
                    <th>RSVPs</th>
                    <th>Featured</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((e) => {
                    const cat = categoryLookup[e.category] || { label: e.category, emoji: '•', color: '#7c3aed' }
                    return (
                      <tr key={e.id} className={e.featured ? 'row-featured' : ''}>
                        <td>
                          <div className="admin-event-cell">
                            <span className="event-emoji" style={{ background: e.bannerColor }}>{e.coverEmoji}</span>
                            <Link to={`/events/${e.shareId || e.id}`} className="link">
                              {e.title}
                            </Link>
                          </div>
                        </td>
                        <td>{e.ownerName} <small className="muted">{e.ownerEmail}</small></td>
                        <td>{formatEventDate(e.eventDate)} · {e.eventTime}</td>
                        <td>
                          <span className="cat-pill" style={{ background: `${cat.color}22`, color: cat.color }}>
                            {cat.emoji} {cat.label}
                          </span>
                        </td>
                        <td>{e.rsvpCount}</td>
                        <td>{e.featured ? '⭐' : '—'}</td>
                        <td className="admin-actions">
                          <button className="btn-ghost" onClick={() => toggleFeature(e)}>
                            {e.featured ? 'Unfeature' : 'Feature'}
                          </button>
                          <Link to={`/events/${e.id}/edit`} className="btn-ghost">Edit</Link>
                          <button className="btn-danger-ghost" onClick={() => adminDeleteEvent(e)}>Remove</button>
                        </td>
                      </tr>
                    )
                  })}
                  {events.length === 0 && (
                    <tr><td colSpan="7" className="muted center">No events match.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'audit' && (
        <section className="admin-section">
          <p className="muted">Last 200 platform actions. All admin operations are recorded here for accountability.</p>
          {loading ? <p className="muted">Loading audit log…</p> : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Target</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {audit.map((row) => (
                    <tr key={row.id}>
                      <td>{new Date(row.createdAt).toLocaleString()}</td>
                      <td>{row.actorName || '—'} {row.actorEmail ? <small className="muted">{row.actorEmail}</small> : null}</td>
                      <td><code className="audit-action">{row.action}</code></td>
                      <td>{row.targetType} #{row.targetId}</td>
                      <td className="audit-details">{row.details}</td>
                    </tr>
                  ))}
                  {audit.length === 0 && (
                    <tr><td colSpan="5" className="muted center">No actions logged yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
