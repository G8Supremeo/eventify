import { useEffect, useState } from 'react'
import { CATEGORIES, categoryMeta } from '../utils/categories'
import { geocodeAddress } from '../utils/geocode'
import MapView from './MapView'

const BANNER_COLORS = ['#7c3aed', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#ec4899', '#14b8a6']
const COVER_EMOJIS = ['🎤', '🛠️', '💻', '🎓', '⚡', '👥', '📚', '🤖', '🚀', '🧠', '🎟️', '🌐']

const todayISO = () => {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

const defaultForm = () => ({
  title: '',
  description: '',
  category: 'meetup',
  eventDate: todayISO(),
  eventTime: '18:00',
  durationMinutes: 90,
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  locationName: '',
  address: '',
  latitude: null,
  longitude: null,
  isOnline: false,
  onlineUrl: '',
  capacity: 0,
  recurrence: 'none',
  recurrenceEnd: '',
  bannerColor: '#7c3aed',
  coverEmoji: '🎤',
})

export default function EventForm({ initial, onSubmit, submitLabel = 'Save event', onCancel }) {
  const [form, setForm] = useState(() => ({ ...defaultForm(), ...(initial || {}) }))
  const [geocoding, setGeocoding] = useState(false)
  const [geocodeResults, setGeocodeResults] = useState([])
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (initial) setForm((prev) => ({ ...prev, ...initial }))
  }, [initial])

  const update = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const setMatchingDefaults = (categoryId) => {
    const cat = categoryMeta(categoryId)
    setForm((prev) => ({
      ...prev,
      category: categoryId,
      coverEmoji: prev.coverEmoji && prev.coverEmoji !== '🎤' ? prev.coverEmoji : cat.emoji,
      bannerColor: prev.bannerColor !== '#7c3aed' ? prev.bannerColor : cat.color,
    }))
  }

  const handleGeocode = async () => {
    if (!form.address && !form.locationName) {
      setError('Enter a location name or address first.')
      return
    }
    setError('')
    setGeocoding(true)
    try {
      const query = [form.locationName, form.address].filter(Boolean).join(', ')
      const results = await geocodeAddress(query)
      setGeocodeResults(results)
      if (results.length === 1) {
        const [r] = results
        setForm((prev) => ({
          ...prev,
          latitude: r.latitude,
          longitude: r.longitude,
          address: r.displayName,
        }))
      } else if (results.length === 0) {
        setError('No matching location found. Refine the address.')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setGeocoding(false)
    }
  }

  const pickResult = (result) => {
    setForm((prev) => ({
      ...prev,
      latitude: result.latitude,
      longitude: result.longitude,
      address: result.displayName,
    }))
    setGeocodeResults([])
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.title.trim() || form.title.trim().length < 3) {
      setError('Title must be at least 3 characters.')
      return
    }
    if (form.isOnline && !form.onlineUrl.trim()) {
      setError('Provide a URL for online events.')
      return
    }
    if (!form.isOnline && !form.locationName.trim()) {
      setError('Provide a venue name for in-person events.')
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({
        ...form,
        durationMinutes: Number(form.durationMinutes) || 60,
        capacity: Number(form.capacity) || 0,
        recurrenceEnd: form.recurrenceEnd || null,
      })
    } catch (err) {
      setError(err.message || 'Could not save event')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} className="event-form">
      <section className="event-form-section">
        <h3>Basics</h3>
        <div className="form-row">
          <label className="form-field flex-grow">
            <span>Title</span>
            <input
              type="text"
              value={form.title}
              onChange={update('title')}
              placeholder="e.g. Lagos AI Builders · September Meetup"
              required
            />
          </label>
        </div>

        <div className="form-row">
          <label className="form-field">
            <span>Category</span>
            <select value={form.category} onChange={(e) => setMatchingDefaults(e.target.value)}>
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.emoji} {cat.label}
                </option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>Capacity (0 = unlimited)</span>
            <input type="number" min="0" value={form.capacity} onChange={update('capacity')} />
          </label>
        </div>

        <label className="form-field">
          <span>Description</span>
          <textarea
            rows="5"
            value={form.description}
            onChange={update('description')}
            placeholder="What will attendees learn? Speakers? Agenda? Code of conduct?"
          />
        </label>
      </section>

      <section className="event-form-section">
        <h3>When</h3>
        <div className="form-row">
          <label className="form-field">
            <span>Date</span>
            <input type="date" value={form.eventDate} onChange={update('eventDate')} required />
          </label>
          <label className="form-field">
            <span>Time</span>
            <input type="time" value={form.eventTime} onChange={update('eventTime')} required />
          </label>
          <label className="form-field">
            <span>Duration (min)</span>
            <input
              type="number"
              min="15"
              step="15"
              value={form.durationMinutes}
              onChange={update('durationMinutes')}
            />
          </label>
        </div>

        <div className="form-row">
          <label className="form-field">
            <span>Recurrence</span>
            <select value={form.recurrence} onChange={update('recurrence')}>
              <option value="none">One-off</option>
              <option value="weekly">Weekly</option>
              <option value="biweekly">Every two weeks</option>
              <option value="monthly">Monthly</option>
            </select>
          </label>
          {form.recurrence !== 'none' && (
            <label className="form-field">
              <span>Recurrence ends</span>
              <input type="date" value={form.recurrenceEnd || ''} onChange={update('recurrenceEnd')} />
            </label>
          )}
        </div>
      </section>

      <section className="event-form-section">
        <h3>Where</h3>
        <label className="form-field checkbox-field">
          <input type="checkbox" checked={form.isOnline} onChange={update('isOnline')} />
          <span>This is an online event</span>
        </label>

        {form.isOnline ? (
          <label className="form-field">
            <span>Online URL</span>
            <input
              type="url"
              placeholder="https://zoom.us/j/…"
              value={form.onlineUrl}
              onChange={update('onlineUrl')}
            />
          </label>
        ) : (
          <>
            <label className="form-field">
              <span>Venue name</span>
              <input
                type="text"
                value={form.locationName}
                onChange={update('locationName')}
                placeholder="e.g. CcHub Lagos"
              />
            </label>
            <label className="form-field">
              <span>Address</span>
              <div className="form-row no-gap">
                <input
                  type="text"
                  value={form.address}
                  onChange={update('address')}
                  placeholder="Street, city, country"
                />
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleGeocode}
                  disabled={geocoding}
                >
                  {geocoding ? 'Locating…' : 'Find on map'}
                </button>
              </div>
            </label>

            {geocodeResults.length > 1 && (
              <ul className="geocode-results">
                {geocodeResults.map((result, i) => (
                  <li key={i}>
                    <button type="button" onClick={() => pickResult(result)}>
                      <strong>{result.displayName}</strong>
                      <span className="geocode-coords">
                        {result.latitude.toFixed(4)}, {result.longitude.toFixed(4)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <MapView
              latitude={form.latitude}
              longitude={form.longitude}
              label={form.locationName}
              height={260}
            />
          </>
        )}
      </section>

      <section className="event-form-section">
        <h3>Style</h3>
        <div className="form-row">
          <div className="form-field">
            <span>Banner color</span>
            <div className="color-swatches">
              {BANNER_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Select ${color}`}
                  className={`color-swatch${form.bannerColor === color ? ' selected' : ''}`}
                  style={{ background: color }}
                  onClick={() => setForm((prev) => ({ ...prev, bannerColor: color }))}
                />
              ))}
            </div>
          </div>
          <div className="form-field">
            <span>Cover emoji</span>
            <div className="emoji-swatches">
              {COVER_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  aria-label={`Select ${emoji}`}
                  className={`emoji-swatch${form.coverEmoji === emoji ? ' selected' : ''}`}
                  onClick={() => setForm((prev) => ({ ...prev, coverEmoji: emoji }))}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {error && <p className="form-error">{error}</p>}

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
