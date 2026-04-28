import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchEventRsvps } from '../store/rsvpsSlice'

const STATUS_META = {
  going: { label: 'Going', color: '#10b981', emoji: '✅' },
  maybe: { label: 'Maybe', color: '#f59e0b', emoji: '🤔' },
  not_going: { label: "Can't make it", color: '#94a3b8', emoji: '✕' },
}

export default function AttendeeList({ eventId }) {
  const dispatch = useDispatch()
  const rsvps = useSelector((state) => state.rsvps.byEvent[eventId] || [])

  useEffect(() => {
    dispatch(fetchEventRsvps(eventId))
  }, [dispatch, eventId])

  if (!rsvps.length) {
    return (
      <div className="attendees-empty">
        <p>No one has RSVP'd yet. Share the link to start filling seats.</p>
      </div>
    )
  }

  const grouped = rsvps.reduce((acc, rsvp) => {
    if (!acc[rsvp.status]) acc[rsvp.status] = []
    acc[rsvp.status].push(rsvp)
    return acc
  }, {})

  return (
    <div className="attendee-list">
      {['going', 'maybe', 'not_going'].map((status) => {
        const list = grouped[status] || []
        if (!list.length) return null
        const meta = STATUS_META[status]
        return (
          <div key={status} className="attendee-group">
            <h4>
              <span className="attendee-status-dot" style={{ background: meta.color }} />
              {meta.label}
              <span className="attendee-count">({list.length})</span>
            </h4>
            <ul className="attendees">
              {list.map((rsvp) => (
                <li key={rsvp.id} className="attendee-row">
                  <div
                    className="avatar-circle"
                    style={{ background: `linear-gradient(135deg, ${rsvp.userAvatarColor}, ${rsvp.userAvatarColor}cc)` }}
                  >
                    {rsvp.userName?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="attendee-meta">
                    <strong>{rsvp.userName}</strong>
                    <span className="attendee-detail">
                      {rsvp.guestCount > 1 && `+${rsvp.guestCount - 1} guest · `}
                      {new Date(rsvp.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                    {rsvp.note && <small className="attendee-note">"{rsvp.note}"</small>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
