import { useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import EventForm from '../components/EventForm'
import { createEvent } from '../store/eventsSlice'

export default function CreateEventPage({ addToast }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const handleSubmit = async (form) => {
    const result = await dispatch(createEvent(form)).unwrap()
    addToast?.('Event created — share the link to start collecting RSVPs.', 'success')
    navigate(`/events/${result.shareId}`)
  }

  return (
    <div className="page page-form">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">Host an event</p>
          <h1>Create a new event</h1>
          <p className="page-sub">
            Set the basics, pin a venue, and we'll generate a shareable link your community can open
            without an account.
          </p>
        </div>
      </header>

      <EventForm onSubmit={handleSubmit} submitLabel="Publish event" onCancel={() => navigate(-1)} />
    </div>
  )
}
