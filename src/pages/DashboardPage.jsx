import { useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import EventCard from '../components/EventCard'
import { fetchEvents, fetchMyEvents } from '../store/eventsSlice'
import { fetchMyRsvps } from '../store/rsvpsSlice'
import { isUpcoming } from '../utils/dates'

export default function DashboardPage() {
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)
  const myEvents = useSelector((state) => state.events.mine)
  const allEvents = useSelector((state) => state.events.list)
  const myRsvps = useSelector((state) => state.rsvps.mine)

  useEffect(() => {
    dispatch(fetchMyEvents())
    dispatch(fetchEvents({ when: 'upcoming' }))
    dispatch(fetchMyRsvps())
  }, [dispatch])

  const upcomingHosting = useMemo(
    () => myEvents.filter((e) => isUpcoming(e)).slice(0, 6),
    [myEvents],
  )
  const upcomingAttending = useMemo(
    () => myRsvps.filter((r) => isUpcoming(r.event)).slice(0, 6),
    [myRsvps],
  )

  const stats = useMemo(() => {
    const totalAttendees = myEvents.reduce((sum, e) => sum + (e.rsvpCount || 0), 0)
    return {
      hosting: myEvents.length,
      upcoming: upcomingHosting.length,
      attending: upcomingAttending.length,
      totalAttendees,
    }
  }, [myEvents, upcomingHosting, upcomingAttending])

  return (
    <div className="page page-dashboard">
      <header className="dashboard-hero">
        <div>
          <p className="page-eyebrow">Dashboard</p>
          <h1>Welcome back, {user?.name?.split(' ')[0] || 'organizer'} 👋</h1>
          <p className="page-sub">
            Plan your next AI gathering, see who's coming, and never miss an event you've RSVP'd to.
          </p>
        </div>
        <Link to="/events/new" className="btn btn-primary btn-lg">
          + New event
        </Link>
      </header>

      <section className="stat-grid">
        <div className="stat-card">
          <span className="stat-icon" style={{ background: 'linear-gradient(135deg, #7c3aed, #06b6d4)' }}>🎤</span>
          <span className="stat-value">{stats.hosting}</span>
          <span className="stat-label">Events hosting</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon" style={{ background: 'linear-gradient(135deg, #10b981, #14b8a6)' }}>📅</span>
          <span className="stat-value">{stats.upcoming}</span>
          <span className="stat-label">Upcoming as host</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon" style={{ background: 'linear-gradient(135deg, #f59e0b, #ef4444)' }}>🎟️</span>
          <span className="stat-value">{stats.attending}</span>
          <span className="stat-label">Attending</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon" style={{ background: 'linear-gradient(135deg, #ec4899, #7c3aed)' }}>👥</span>
          <span className="stat-value">{stats.totalAttendees}</span>
          <span className="stat-label">Total RSVPs</span>
        </div>
      </section>

      <section className="dashboard-section">
        <header className="dashboard-section-header">
          <h2>Hosting next</h2>
          <Link to="/my-events" className="link">Manage all →</Link>
        </header>
        {upcomingHosting.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">🪄</span>
            <h3>No upcoming events yet</h3>
            <p>Create your first event and share the link with your community.</p>
            <Link to="/events/new" className="btn btn-primary">Create event</Link>
          </div>
        ) : (
          <div className="event-grid">
            {upcomingHosting.map((event) => <EventCard key={event.id} event={event} />)}
          </div>
        )}
      </section>

      <section className="dashboard-section">
        <header className="dashboard-section-header">
          <h2>Attending next</h2>
          <Link to="/my-rsvps" className="link">All RSVPs →</Link>
        </header>
        {upcomingAttending.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">🎟️</span>
            <h3>No upcoming RSVPs</h3>
            <p>Browse the discover feed and RSVP to events near you.</p>
            <Link to="/discover" className="btn btn-ghost">Discover events</Link>
          </div>
        ) : (
          <div className="event-grid">
            {upcomingAttending.map((r) => <EventCard key={r.rsvpId} event={r.event} />)}
          </div>
        )}
      </section>

      {allEvents.length > 0 && (
        <section className="dashboard-section">
          <header className="dashboard-section-header">
            <h2>Discover others</h2>
            <Link to="/discover" className="link">Browse all →</Link>
          </header>
          <div className="event-grid">
            {allEvents.slice(0, 3).map((event) => <EventCard key={event.id} event={event} />)}
          </div>
        </section>
      )}
    </div>
  )
}
