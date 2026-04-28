import { Link } from 'react-router-dom'
import { categoryMeta } from '../utils/categories'
import { eventStart, formatEventDate, isUpcoming, relativeFromNow } from '../utils/dates'

export default function EventCard({ event, footer = null }) {
  const cat = categoryMeta(event.category)
  const upcoming = isUpcoming(event)
  const start = eventStart(event)
  const dateLabel = start ? formatEventDate(event) : ''

  return (
    <Link to={`/events/${event.shareId}`} className="event-card">
      <div
        className="event-card-banner"
        style={{
          background: `linear-gradient(135deg, ${event.bannerColor}, ${event.bannerColor}88)`,
        }}
      >
        <span className="event-emoji">{event.coverEmoji || cat.emoji}</span>
        <span className="event-category-pill">
          <span aria-hidden>{cat.emoji}</span> {cat.label}
        </span>
        {!upcoming && <span className="event-past-pill">Past event</span>}
        {event.recurrence && event.recurrence !== 'none' && (
          <span className="event-recurring-pill">↻ {event.recurrence}</span>
        )}
      </div>

      <div className="event-card-body">
        <h3 className="event-title">{event.title}</h3>
        <p className="event-meta">
          <span className="event-meta-icon">📅</span>
          {dateLabel} · <span className="event-meta-relative">{relativeFromNow(event)}</span>
        </p>
        <p className="event-meta">
          <span className="event-meta-icon">{event.isOnline ? '💻' : '📍'}</span>
          {event.isOnline ? 'Online event' : event.locationName || 'Location TBA'}
        </p>
        {event.description && (
          <p className="event-description-snippet">
            {event.description.length > 120
              ? `${event.description.slice(0, 120)}…`
              : event.description}
          </p>
        )}

        <div className="event-card-footer">
          <div className="event-attendees">
            <span className="event-meta-icon">👥</span>
            <strong>{event.rsvpCount}</strong>
            {event.capacity > 0 && <span> / {event.capacity}</span>} going
          </div>
          <div className="event-host">
            <span
              className="avatar-dot"
              style={{ background: event.ownerAvatarColor || event.bannerColor }}
              aria-hidden
            />
            {event.ownerName}
          </div>
        </div>

        {footer}
      </div>
    </Link>
  )
}
