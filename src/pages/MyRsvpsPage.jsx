import { useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import EventCard from '../components/EventCard'
import { fetchMyRsvps } from '../store/rsvpsSlice'
import { isUpcoming } from '../utils/dates'

export default function MyRsvpsPage() {
  const dispatch = useDispatch()
  const rsvps = useSelector((state) => state.rsvps.mine)

  useEffect(() => {
    dispatch(fetchMyRsvps())
  }, [dispatch])

  const grouped = useMemo(() => {
    const upcoming = rsvps.filter((r) => isUpcoming(r.event))
    const past = rsvps.filter((r) => !isUpcoming(r.event))
    return { upcoming, past }
  }, [rsvps])

  return (
    <div className="page page-rsvps">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">My RSVPs</p>
          <h1>Events you're attending</h1>
          <p className="page-sub">
            We'll send a browser reminder before each event based on your reminder preference.
          </p>
        </div>
      </header>

      {rsvps.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">🎟️</span>
          <h3>No RSVPs yet</h3>
          <p>Browse upcoming events and RSVP to start filling your calendar.</p>
          <Link to="/discover" className="btn btn-primary">Discover events</Link>
        </div>
      ) : (
        <>
          {grouped.upcoming.length > 0 && (
            <section className="event-grid-section">
              <h2>Upcoming</h2>
              <div className="event-grid">
                {grouped.upcoming.map((r) => (
                  <EventCard
                    key={r.rsvpId}
                    event={r.event}
                    footer={
                      <span className={`rsvp-badge rsvp-${r.status}`}>
                        {r.status === 'going' ? '✓ Going' : r.status === 'maybe' ? '🤔 Maybe' : 'Skipping'}
                      </span>
                    }
                  />
                ))}
              </div>
            </section>
          )}

          {grouped.past.length > 0 && (
            <section className="event-grid-section">
              <h2>Past</h2>
              <div className="event-grid">
                {grouped.past.map((r) => (
                  <EventCard key={r.rsvpId} event={r.event} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
