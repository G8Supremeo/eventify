import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import {
  clearCurrent,
  deleteEvent,
  fetchEventById,
  setCurrentRsvp,
} from '../store/eventsSlice'
import { categoryMeta } from '../utils/categories'
import {
  eventEnd,
  eventStart,
  formatEventDate,
  formatEventDay,
  formatEventTime,
  isUpcoming,
  relativeFromNow,
} from '../utils/dates'
import MapView from '../components/MapView'
import RsvpPanel from '../components/RsvpPanel'
import AttendeeList from '../components/AttendeeList'

export default function EventDetailPage({ addToast }) {
  const { idOrShareId } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const event = useSelector((state) => state.events.current)
  const meta = useSelector((state) => state.events.currentMeta)
  const status = useSelector((state) => state.events.status)
  const error = useSelector((state) => state.events.error)
  const isAuthed = Boolean(useSelector((state) => state.auth.user))
  const [copied, setCopied] = useState(false)
  const [showAttendees, setShowAttendees] = useState(false)

  useEffect(() => {
    dispatch(fetchEventById(idOrShareId))
    return () => dispatch(clearCurrent())
  }, [dispatch, idOrShareId])

  const cat = useMemo(() => (event ? categoryMeta(event.category) : null), [event])
  const start = useMemo(() => (event ? eventStart(event) : null), [event])
  const end = useMemo(() => (event ? eventEnd(event) : null), [event])

  const handleShare = async () => {
    const url = `${window.location.origin}/events/${event.shareId}`
    try {
      if (navigator.share) {
        await navigator.share({ title: event.title, text: event.description, url })
      } else {
        await navigator.clipboard.writeText(url)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
        addToast?.('Link copied to clipboard', 'success')
      }
    } catch {
      /* user cancelled share */
    }
  }

  const handleDelete = async () => {
    if (!confirm(`Delete "${event.title}"? This cannot be undone.`)) return
    try {
      await dispatch(deleteEvent(event.id)).unwrap()
      addToast?.('Event deleted.', 'info')
      navigate('/my-events')
    } catch (err) {
      addToast?.(err.message || 'Could not delete event', 'error')
    }
  }

  const downloadIcs = () => {
    if (!start || !end) return
    const fmt = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Suprimify Convene//EN',
      'BEGIN:VEVENT',
      `UID:convene-${event.id}@suprimify`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${event.title}`,
      `DESCRIPTION:${(event.description || '').replace(/\n/g, '\\n')}`,
      `LOCATION:${event.isOnline ? event.onlineUrl : `${event.locationName}, ${event.address}`}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n')
    const blob = new Blob([ics], { type: 'text/calendar' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${event.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.ics`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  if (status === 'loading') {
    return <p className="page-status">Loading event…</p>
  }
  if (error || !event) {
    return (
      <div className="empty-state">
        <span className="empty-icon">🔍</span>
        <h3>Event not found</h3>
        <p>{error || 'This event may have been removed by the organizer.'}</p>
        <Link to="/discover" className="btn btn-primary">Browse other events</Link>
      </div>
    )
  }

  const upcoming = isUpcoming(event)

  return (
    <div className="page page-event-detail">
      <div
        className="event-banner"
        style={{ background: `linear-gradient(135deg, ${event.bannerColor}, ${event.bannerColor}88)` }}
      >
        <div className="event-banner-overlay">
          <span className="event-banner-emoji">{event.coverEmoji || cat.emoji}</span>
          <div>
            <span className="event-banner-pill">
              <span aria-hidden>{cat.emoji}</span> {cat.label}
            </span>
            {!upcoming && <span className="event-past-pill" style={{ marginLeft: 8 }}>Past event</span>}
            {event.recurrence !== 'none' && (
              <span className="event-recurring-pill" style={{ marginLeft: 8 }}>↻ {event.recurrence}</span>
            )}
            <h1>{event.title}</h1>
            <p>
              <strong>{formatEventDate(event)}</strong> · {relativeFromNow(event)}
            </p>
          </div>
        </div>
      </div>

      <div className="event-detail-grid">
        <main className="event-detail-main">
          <section className="event-info-row">
            <div className="info-block">
              <span className="info-label">When</span>
              <strong>{formatEventDay(event)}</strong>
              <span>{formatEventTime(event)} · {event.durationMinutes} min</span>
            </div>
            <div className="info-block">
              <span className="info-label">Where</span>
              <strong>{event.isOnline ? 'Online' : event.locationName || 'TBA'}</strong>
              <span>{event.isOnline ? event.onlineUrl : event.address}</span>
            </div>
            <div className="info-block">
              <span className="info-label">Hosted by</span>
              <strong>
                <span
                  className="avatar-dot"
                  style={{ background: event.ownerAvatarColor || event.bannerColor, marginRight: 8 }}
                  aria-hidden
                />
                {event.ownerName}
              </strong>
              <span>{event.rsvpCount} going{event.capacity > 0 ? ` / ${event.capacity}` : ''}</span>
            </div>
          </section>

          {event.description && (
            <section className="event-description">
              <h3>About this event</h3>
              <p>{event.description}</p>
            </section>
          )}

          {!event.isOnline && event.latitude != null && (
            <section className="event-map-section">
              <h3>Venue</h3>
              <MapView
                latitude={event.latitude}
                longitude={event.longitude}
                label={event.locationName}
                height={360}
              />
            </section>
          )}

          {event.isOnline && (
            <section className="event-online-section">
              <h3>Joining online</h3>
              <p>
                The link will be visible after you RSVP.{' '}
                {meta.myRsvp && meta.myRsvp.status === 'going' && (
                  <>
                    Your link: <a href={event.onlineUrl} target="_blank" rel="noreferrer">{event.onlineUrl}</a>
                  </>
                )}
              </p>
            </section>
          )}

          {meta.isOwner && (
            <section className="organizer-tools">
              <header>
                <h3>Organizer tools</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowAttendees((v) => !v)}>
                  {showAttendees ? 'Hide attendees' : `Show attendees (${event.rsvpCount})`}
                </button>
              </header>
              {showAttendees && <AttendeeList eventId={event.id} />}
              <div className="organizer-actions">
                <Link to={`/events/${event.id}/edit`} className="btn btn-ghost">Edit event</Link>
                <button className="btn btn-danger-ghost" onClick={handleDelete}>Delete</button>
              </div>
            </section>
          )}
        </main>

        <aside className="event-detail-aside">
          <div className="aside-card">
            <div className="aside-row">
              <button className="btn btn-primary btn-full" onClick={handleShare}>
                {copied ? '✓ Link copied' : '🔗 Share event'}
              </button>
            </div>
            <div className="aside-row">
              <button className="btn btn-ghost btn-full" onClick={downloadIcs}>
                📅 Add to calendar
              </button>
            </div>
            <p className="aside-share-hint">
              Anyone with the link can view this event and RSVP.
            </p>
          </div>

          {upcoming ? (
            isAuthed ? (
              <div className="aside-card">
                <RsvpPanel
                  event={event}
                  myRsvp={meta.myRsvp}
                  onChange={(r) => dispatch(setCurrentRsvp(r))}
                  addToast={addToast}
                  onRequireAuth={() => navigate(`/login?redirect=/events/${event.shareId}`)}
                />
              </div>
            ) : (
              <div className="aside-card aside-cta">
                <h3>Want to attend?</h3>
                <p>Sign in or create an account to RSVP and get reminders.</p>
                <Link
                  to={`/login?redirect=/events/${event.shareId}`}
                  className="btn btn-primary btn-full"
                >
                  Sign in to RSVP
                </Link>
                <Link
                  to={`/register?redirect=/events/${event.shareId}`}
                  className="btn btn-ghost btn-full"
                >
                  Create account
                </Link>
              </div>
            )
          ) : (
            <div className="aside-card">
              <p className="aside-share-hint">This event has already taken place.</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
