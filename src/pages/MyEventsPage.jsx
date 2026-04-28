import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import EventCard from '../components/EventCard'
import { fetchMyEvents } from '../store/eventsSlice'
import { isUpcoming } from '../utils/dates'

export default function MyEventsPage() {
  const dispatch = useDispatch()
  const events = useSelector((state) => state.events.mine)
  const [tab, setTab] = useState('upcoming')

  useEffect(() => {
    dispatch(fetchMyEvents())
  }, [dispatch])

  const filtered = useMemo(() => {
    if (tab === 'upcoming') return events.filter((e) => isUpcoming(e))
    if (tab === 'past') return events.filter((e) => !isUpcoming(e))
    return events
  }, [events, tab])

  return (
    <div className="page page-my-events">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">My events</p>
          <h1>Events you're hosting</h1>
        </div>
        <Link to="/events/new" className="btn btn-primary">+ New event</Link>
      </header>

      <div className="filter-when">
        <button className={`filter-tab${tab === 'upcoming' ? ' active' : ''}`} onClick={() => setTab('upcoming')}>
          Upcoming ({events.filter((e) => isUpcoming(e)).length})
        </button>
        <button className={`filter-tab${tab === 'past' ? ' active' : ''}`} onClick={() => setTab('past')}>
          Past ({events.filter((e) => !isUpcoming(e)).length})
        </button>
        <button className={`filter-tab${tab === 'all' ? ' active' : ''}`} onClick={() => setTab('all')}>
          All
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">🎤</span>
          <h3>No events yet</h3>
          <p>You haven't created any events for this view.</p>
          <Link to="/events/new" className="btn btn-primary">Create your first event</Link>
        </div>
      ) : (
        <div className="event-grid">
          {filtered.map((event) => <EventCard key={event.id} event={event} />)}
        </div>
      )}
    </div>
  )
}
