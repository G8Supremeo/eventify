import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { cancelRsvp, submitRsvp } from '../store/rsvpsSlice'

const STATUSES = [
  { id: 'going', label: "I'm in", emoji: '✅' },
  { id: 'maybe', label: 'Maybe', emoji: '🤔' },
  { id: 'not_going', label: "Can't make it", emoji: '✕' },
]

const REMINDERS = [
  { value: 15, label: '15 min before' },
  { value: 30, label: '30 min before' },
  { value: 60, label: '1 hour before' },
  { value: 180, label: '3 hours before' },
  { value: 1440, label: '1 day before' },
]

export default function RsvpPanel({ event, myRsvp, onChange, addToast, onRequireAuth }) {
  const dispatch = useDispatch()
  const [status, setStatus] = useState(myRsvp?.status || 'going')
  const [guestCount, setGuestCount] = useState(myRsvp?.guestCount || 1)
  const [note, setNote] = useState(myRsvp?.note || '')
  const [notifyBefore, setNotifyBefore] = useState(myRsvp?.notifyBeforeMinutes || 60)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    setStatus(myRsvp?.status || 'going')
    setGuestCount(myRsvp?.guestCount || 1)
    setNote(myRsvp?.note || '')
    setNotifyBefore(myRsvp?.notifyBeforeMinutes || 60)
  }, [myRsvp])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!localStorage.getItem('convene_token')) {
      onRequireAuth?.()
      return
    }
    setSubmitting(true)
    try {
      const result = await dispatch(
        submitRsvp({
          eventId: event.id,
          status,
          guestCount: Number(guestCount) || 1,
          note,
          notifyBeforeMinutes: Number(notifyBefore) || 60,
        }),
      ).unwrap()
      onChange?.(result.rsvp)
      addToast?.(
        status === 'going'
          ? "You're in! We'll remind you before it starts."
          : status === 'maybe'
          ? "Saved as 'maybe'. Confirm any time."
          : 'RSVP updated.',
        'success',
      )
    } catch (err) {
      addToast?.(err.message || 'Could not save RSVP', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancel = async () => {
    if (!confirm('Cancel your RSVP?')) return
    try {
      await dispatch(cancelRsvp(event.id)).unwrap()
      onChange?.(null)
      addToast?.('RSVP cancelled.', 'info')
    } catch (err) {
      addToast?.(err.message || 'Could not cancel RSVP', 'error')
    }
  }

  return (
    <form className="rsvp-panel" onSubmit={handleSubmit}>
      <h3>Your response</h3>

      <div className="rsvp-status-row">
        {STATUSES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`rsvp-status${status === s.id ? ' active' : ''}`}
            onClick={() => setStatus(s.id)}
            aria-pressed={status === s.id}
          >
            <span aria-hidden>{s.emoji}</span> {s.label}
          </button>
        ))}
      </div>

      {status !== 'not_going' && (
        <>
          <div className="form-row">
            <label className="form-field">
              <span>Guests (incl. you)</span>
              <input
                type="number"
                min="1"
                max="10"
                value={guestCount}
                onChange={(e) => setGuestCount(e.target.value)}
              />
            </label>
            <label className="form-field">
              <span>Reminder</span>
              <select value={notifyBefore} onChange={(e) => setNotifyBefore(e.target.value)}>
                {REMINDERS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="form-field">
            <span>Message to organizer (optional)</span>
            <textarea
              rows="3"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Anything the organizer should know?"
            />
          </label>
        </>
      )}

      <div className="rsvp-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : myRsvp ? 'Update RSVP' : 'Confirm RSVP'}
        </button>
        {myRsvp && (
          <button type="button" className="btn btn-ghost" onClick={handleCancel}>
            Cancel RSVP
          </button>
        )}
      </div>
    </form>
  )
}
