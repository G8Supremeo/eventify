import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import EventForm from '../components/EventForm'
import { fetchEventById, updateEvent } from '../store/eventsSlice'

export default function EditEventPage({ addToast }) {
  const { id } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const event = useSelector((state) => state.events.current)
  const meta = useSelector((state) => state.events.currentMeta)
  const status = useSelector((state) => state.events.status)

  useEffect(() => {
    dispatch(fetchEventById(id))
  }, [dispatch, id])

  if (status === 'loading' || !event) return <p className="page-status">Loading event…</p>
  if (!meta.isOwner) return <p className="page-status">You can only edit events you organize.</p>

  const handleSubmit = async (form) => {
    const result = await dispatch(updateEvent({ id: event.id, ...form })).unwrap()
    addToast?.('Event updated.', 'success')
    navigate(`/events/${result.shareId}`)
  }

  return (
    <div className="page page-form">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">Edit event</p>
          <h1>{event.title}</h1>
        </div>
      </header>
      <EventForm
        initial={event}
        onSubmit={handleSubmit}
        submitLabel="Save changes"
        onCancel={() => navigate(`/events/${event.shareId}`)}
      />
    </div>
  )
}
