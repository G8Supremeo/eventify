import { useEffect, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import EventCard from '../components/EventCard'
import { fetchEvents, setFilters } from '../store/eventsSlice'
import { CATEGORIES } from '../utils/categories'

export default function DiscoverPage() {
  const dispatch = useDispatch()
  const { list, status, filters } = useSelector((state) => state.events)

  useEffect(() => {
    dispatch(fetchEvents(filters))
  }, [dispatch, filters])

  const grouped = useMemo(() => {
    return list.reduce(
      (acc, event) => {
        const date = event.eventDate
        const today = new Date().toISOString().slice(0, 10)
        if (date >= today) acc.upcoming.push(event)
        else acc.past.push(event)
        return acc
      },
      { upcoming: [], past: [] },
    )
  }, [list])

  const setFilter = (patch) => dispatch(setFilters(patch))

  return (
    <div className="page page-discover">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">Discover</p>
          <h1>Find your next AI meetup</h1>
          <p className="page-sub">Browse upcoming events from organizers across the Suprimify Convene community.</p>
        </div>
      </header>

      <section className="filter-bar">
        <input
          type="search"
          className="filter-search"
          placeholder="Search by title, topic, or venue…"
          value={filters.search}
          onChange={(e) => setFilter({ search: e.target.value })}
        />

        <div className="filter-pills">
          <button
            type="button"
            className={`filter-pill${filters.category === 'all' ? ' active' : ''}`}
            onClick={() => setFilter({ category: 'all' })}
          >
            All
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`filter-pill${filters.category === cat.id ? ' active' : ''}`}
              onClick={() => setFilter({ category: cat.id })}
              style={
                filters.category === cat.id
                  ? { background: cat.color, borderColor: cat.color, color: '#fff' }
                  : undefined
              }
            >
              <span aria-hidden>{cat.emoji}</span> {cat.label}
            </button>
          ))}
        </div>

        <div className="filter-when">
          <button
            type="button"
            className={`filter-tab${filters.when === 'upcoming' ? ' active' : ''}`}
            onClick={() => setFilter({ when: 'upcoming' })}
          >
            Upcoming
          </button>
          <button
            type="button"
            className={`filter-tab${filters.when === 'past' ? ' active' : ''}`}
            onClick={() => setFilter({ when: 'past' })}
          >
            Past
          </button>
          <button
            type="button"
            className={`filter-tab${filters.when === '' ? ' active' : ''}`}
            onClick={() => setFilter({ when: '' })}
          >
            All time
          </button>
        </div>
      </section>

      {status === 'loading' && <p className="page-status">Loading events…</p>}

      {status === 'succeeded' && list.length === 0 && (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden>📭</span>
          <h3>No events match your filters</h3>
          <p>Try clearing the search box or pick a different category.</p>
        </div>
      )}

      {filters.when === 'upcoming' || filters.when === '' ? (
        grouped.upcoming.length > 0 && (
          <section className="event-grid-section">
            <h2>Upcoming</h2>
            <div className="event-grid">
              {grouped.upcoming.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          </section>
        )
      ) : null}

      {(filters.when === 'past' || filters.when === '') && grouped.past.length > 0 && (
        <section className="event-grid-section">
          <h2>Past</h2>
          <div className="event-grid">
            {grouped.past.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
