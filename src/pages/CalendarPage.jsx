import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { fetchMyRsvps } from '../store/rsvpsSlice'
import { fetchMyEvents } from '../store/eventsSlice'
import { categoryMeta } from '../utils/categories'
import { eventStart, expandRecurrences, formatEventTime } from '../utils/dates'

export default function CalendarPage() {
  const dispatch = useDispatch()
  const myRsvps = useSelector((state) => state.rsvps.mine)
  const myEvents = useSelector((state) => state.events.mine)
  const [cursor, setCursor] = useState(new Date())
  const [showHosting, setShowHosting] = useState(true)

  useEffect(() => {
    dispatch(fetchMyRsvps())
    dispatch(fetchMyEvents())
  }, [dispatch])

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 })
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 })
    return eachDayOfInterval({ start, end })
  }, [cursor])

  const eventsByDay = useMemo(() => {
    const map = new Map()
    const add = (event, source) => {
      const occurrences = expandRecurrences(event, 6)
      for (const occ of occurrences) {
        const key = occ.eventDate
        if (!map.has(key)) map.set(key, [])
        map.get(key).push({ ...occ, source })
      }
    }

    myRsvps.forEach((r) => add(r.event, 'rsvp'))
    if (showHosting) myEvents.forEach((e) => add(e, 'host'))

    return map
  }, [myRsvps, myEvents, showHosting])

  const monthLabel = format(cursor, 'MMMM yyyy')

  return (
    <div className="page page-calendar">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">Calendar</p>
          <h1>{monthLabel}</h1>
          <p className="page-sub">All events you're hosting and attending — including recurring series.</p>
        </div>
        <div className="calendar-controls">
          <label className="checkbox-field">
            <input type="checkbox" checked={showHosting} onChange={(e) => setShowHosting(e.target.checked)} />
            <span>Show events I host</span>
          </label>
          <div className="calendar-nav">
            <button className="btn btn-ghost btn-sm" onClick={() => setCursor(subMonths(cursor, 1))}>
              ← Prev
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setCursor(new Date())}>
              Today
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setCursor(addMonths(cursor, 1))}>
              Next →
            </button>
          </div>
        </div>
      </header>

      <div className="calendar-grid">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <div key={d} className="calendar-weekday">{d}</div>
        ))}
        {days.map((day) => {
          const dayKey = format(day, 'yyyy-MM-dd')
          const dayEvents = eventsByDay.get(dayKey) || []
          const inMonth = isSameMonth(day, cursor)
          const isToday = isSameDay(day, new Date())
          return (
            <div
              key={dayKey}
              className={`calendar-day${inMonth ? '' : ' out-of-month'}${isToday ? ' today' : ''}`}
            >
              <span className="calendar-day-number">{format(day, 'd')}</span>
              <div className="calendar-events">
                {dayEvents.slice(0, 3).map((event, i) => {
                  const cat = categoryMeta(event.category)
                  return (
                    <Link
                      key={`${event.id}-${i}`}
                      to={`/events/${event.shareId}`}
                      className="calendar-event"
                      style={{ background: `${cat.color}25`, borderColor: cat.color }}
                      title={`${event.title} · ${formatEventTime(event)}`}
                    >
                      <span className="calendar-event-emoji">{event.coverEmoji || cat.emoji}</span>
                      <span className="calendar-event-title">{event.title}</span>
                    </Link>
                  )
                })}
                {dayEvents.length > 3 && (
                  <span className="calendar-more">+{dayEvents.length - 3} more</span>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <section className="calendar-legend">
        <span><span className="legend-dot" style={{ background: '#7c3aed' }} /> Hosting</span>
        <span><span className="legend-dot" style={{ background: '#10b981' }} /> Attending (RSVP)</span>
        <span>↻ Recurring events expanded over the next 6 months</span>
      </section>
    </div>
  )
}
