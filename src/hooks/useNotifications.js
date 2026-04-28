import { useCallback, useEffect, useRef, useState } from 'react'
import { eventStart } from '../utils/dates'

const STORAGE_KEY = 'convene_scheduled_notifications'

const supportsNotifications = typeof window !== 'undefined' && 'Notification' in window

const loadScheduled = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
  } catch {
    return {}
  }
}

const saveScheduled = (map) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map))
}

/**
 * Schedules and dispatches browser notifications for upcoming RSVP'd events.
 * Persists fired notification ids to localStorage so we don't double-notify
 * after a refresh.
 */
export function useNotifications(rsvps = []) {
  const [permission, setPermission] = useState(
    supportsNotifications ? Notification.permission : 'unsupported',
  )
  const timersRef = useRef([])

  const requestPermission = useCallback(async () => {
    if (!supportsNotifications) return 'unsupported'
    const result = await Notification.requestPermission()
    setPermission(result)
    return result
  }, [])

  useEffect(() => {
    if (!supportsNotifications || permission !== 'granted') return undefined
    timersRef.current.forEach(clearTimeout)
    timersRef.current = []

    const fired = loadScheduled()
    const now = Date.now()

    rsvps
      .filter((entry) => entry.status === 'going' || entry.status === 'maybe')
      .forEach((entry) => {
        const event = entry.event
        const start = eventStart(event)
        if (!start) return
        const notifyMs = start.getTime() - (entry.notifyBeforeMinutes || 60) * 60_000
        const delay = notifyMs - now
        const key = `${event.id}-${entry.notifyBeforeMinutes || 60}`
        if (fired[key] || delay <= 0 || delay > 7 * 24 * 60 * 60_000) return // ignore past or >7 days out

        const timer = setTimeout(() => {
          try {
            new Notification(`${event.coverEmoji || '🎟️'} ${event.title}`, {
              body: `${entry.notifyBeforeMinutes || 60} min until start · ${event.locationName || 'Online event'}`,
              tag: `convene-event-${event.id}`,
              icon: '/favicon.svg',
              renotify: true,
              requireInteraction: false,
            })
          } catch {
            /* ignore notification errors */
          }
          const updated = loadScheduled()
          updated[key] = Date.now()
          saveScheduled(updated)
        }, delay)
        timersRef.current.push(timer)
      })

    return () => {
      timersRef.current.forEach(clearTimeout)
      timersRef.current = []
    }
  }, [rsvps, permission])

  return {
    permission,
    requestPermission,
    supported: supportsNotifications,
  }
}
