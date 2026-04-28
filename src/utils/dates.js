import {
  format,
  formatDistanceToNow,
  isAfter,
  isBefore,
  isSameDay,
  parseISO,
  addWeeks,
  addMonths,
  startOfDay,
} from 'date-fns'

export function eventStart(event) {
  if (!event?.eventDate || !event?.eventTime) return null
  const iso = `${event.eventDate}T${event.eventTime}`
  return parseISO(iso)
}

export function eventEnd(event) {
  const start = eventStart(event)
  if (!start) return null
  return new Date(start.getTime() + (event.durationMinutes || 60) * 60_000)
}

export function formatEventDate(event) {
  const start = eventStart(event)
  if (!start) return ''
  return format(start, 'EEE, MMM d · h:mm a')
}

export function formatEventDay(event) {
  const start = eventStart(event)
  if (!start) return ''
  return format(start, 'EEE, MMM d, yyyy')
}

export function formatEventTime(event) {
  const start = eventStart(event)
  if (!start) return ''
  return format(start, 'h:mm a')
}

export function relativeFromNow(event) {
  const start = eventStart(event)
  if (!start) return ''
  const isPast = isBefore(start, new Date())
  return `${isPast ? '' : 'in '}${formatDistanceToNow(start, { addSuffix: isPast })}`
}

export function isUpcoming(event) {
  const end = eventEnd(event)
  if (!end) return false
  return isAfter(end, new Date())
}

export function isToday(event) {
  const start = eventStart(event)
  if (!start) return false
  return isSameDay(start, new Date())
}

export function expandRecurrences(event, horizonMonths = 3) {
  if (!event.recurrence || event.recurrence === 'none') return [event]
  const start = eventStart(event)
  if (!start) return [event]

  const horizon = startOfDay(addMonths(new Date(), horizonMonths))
  const recurrenceEnd = event.recurrenceEnd ? parseISO(event.recurrenceEnd) : null
  const stopAt = recurrenceEnd && isBefore(recurrenceEnd, horizon) ? recurrenceEnd : horizon

  const occurrences = [event]
  let cursor = start
  let safety = 100
  while (safety-- > 0) {
    if (event.recurrence === 'weekly') cursor = addWeeks(cursor, 1)
    else if (event.recurrence === 'biweekly') cursor = addWeeks(cursor, 2)
    else if (event.recurrence === 'monthly') cursor = addMonths(cursor, 1)
    else break
    if (isAfter(cursor, stopAt)) break
    occurrences.push({
      ...event,
      eventDate: format(cursor, 'yyyy-MM-dd'),
      isOccurrence: true,
      originalId: event.id,
    })
  }
  return occurrences
}
