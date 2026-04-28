import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import db from './db.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 4300
const JWT_SECRET = process.env.JWT_SECRET || 'convene-dev-secret-change-me'

app.use(cors({ origin: (origin, cb) => cb(null, true), credentials: true }))
app.use(express.json({ limit: '1mb' }))

app.get('/', (_req, res) => {
  res.status(200).json({
    service: 'Suprimify Convene API',
    version: '1.0.0',
    status: 'running',
    endpoints: ['/api/health', '/api/auth/*', '/api/events/*', '/api/rsvps/*'],
  })
})

app.get('/api/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }))

// ── helpers ──
const userPublic = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  avatarColor: u.avatar_color || '#7c3aed',
  bio: u.bio || '',
  createdAt: u.created_at,
})

const eventRow = (row) => {
  if (!row) return null
  return {
    id: row.id,
    shareId: row.share_id,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    ownerAvatarColor: row.owner_avatar_color,
    title: row.title,
    description: row.description,
    category: row.category,
    eventDate: row.event_date,
    eventTime: row.event_time,
    durationMinutes: row.duration_minutes,
    timezone: row.timezone,
    locationName: row.location_name,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    isOnline: !!row.is_online,
    onlineUrl: row.online_url,
    capacity: row.capacity,
    recurrence: row.recurrence,
    recurrenceEnd: row.recurrence_end,
    bannerColor: row.banner_color,
    coverEmoji: row.cover_emoji,
    status: row.status,
    rsvpCount: row.rsvp_count ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

const makeToken = (userId) => jwt.sign({ userId }, JWT_SECRET, { expiresIn: '14d' })

const makeShareId = () => crypto.randomBytes(6).toString('base64url')

const auth = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(401).json({ error: 'Unauthorized' })
  try {
    const payload = jwt.verify(token, JWT_SECRET)
    req.userId = payload.userId
    return next()
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' })
  }
}

const optionalAuth = (req, _res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return next()
  try {
    const payload = jwt.verify(token, JWT_SECRET)
    req.userId = payload.userId
  } catch {
    /* ignore */
  }
  return next()
}

// ── Auth ──
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body || {}
  if (!name || !email || !password) return res.status(400).json({ error: 'All fields are required' })
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' })
  if (!/\S+@\S+\.\S+/.test(email)) return res.status(400).json({ error: 'Invalid email address' })
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.trim().toLowerCase())
  if (existing) return res.status(409).json({ error: 'An account with this email already exists' })
  const hash = bcrypt.hashSync(password, 10)
  const colors = ['#7c3aed', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#ec4899', '#14b8a6']
  const color = colors[Math.floor(Math.random() * colors.length)]
  const result = db
    .prepare('INSERT INTO users (name, email, password_hash, avatar_color) VALUES (?, ?, ?, ?)')
    .run(name.trim(), email.trim().toLowerCase(), hash, color)
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid)
  return res.json({ token: makeToken(user.id), user: userPublic(user) })
})

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {}
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' })
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase())
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' })
  }
  return res.json({ token: makeToken(user.id), user: userPublic(user) })
})

app.get('/api/me', auth, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId)
  if (!user) return res.status(404).json({ error: 'User not found' })
  return res.json({ user: userPublic(user) })
})

app.put('/api/me', auth, (req, res) => {
  const { name, avatarColor, bio } = req.body || {}
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId)
  if (!user) return res.status(404).json({ error: 'User not found' })
  const newName = (name ?? user.name).trim()
  if (!newName) return res.status(400).json({ error: 'Name cannot be empty' })
  db.prepare('UPDATE users SET name = ?, avatar_color = ?, bio = ? WHERE id = ?').run(
    newName,
    avatarColor || user.avatar_color,
    bio ?? user.bio,
    req.userId,
  )
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId)
  return res.json({ user: userPublic(updated) })
})

app.put('/api/me/password', auth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {}
  if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Both passwords are required' })
  if (newPassword.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' })
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId)
  if (!bcrypt.compareSync(currentPassword, user.password_hash)) {
    return res.status(401).json({ error: 'Current password is incorrect' })
  }
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(newPassword, 10), req.userId)
  return res.json({ message: 'Password updated successfully' })
})

// ── Events ──
const EVENT_SELECT = `
  SELECT e.*, u.name AS owner_name, u.avatar_color AS owner_avatar_color,
         (SELECT COUNT(*) FROM rsvps WHERE event_id = e.id AND status = 'going') AS rsvp_count
  FROM events e
  JOIN users u ON u.id = e.owner_id
`

app.get('/api/events', optionalAuth, (req, res) => {
  const { category, search, when } = req.query
  const params = []
  let where = "WHERE e.status = 'published'"
  if (category && category !== 'all') {
    where += ' AND e.category = ?'
    params.push(category)
  }
  if (search) {
    where += ' AND (e.title LIKE ? OR e.description LIKE ? OR e.location_name LIKE ?)'
    const like = `%${search}%`
    params.push(like, like, like)
  }
  if (when === 'upcoming') {
    where += ' AND e.event_date >= date(\'now\')'
  } else if (when === 'past') {
    where += ' AND e.event_date < date(\'now\')'
  }
  const rows = db
    .prepare(`${EVENT_SELECT} ${where} ORDER BY e.event_date ASC, e.event_time ASC LIMIT 200`)
    .all(...params)
  return res.json({ events: rows.map(eventRow) })
})

app.get('/api/events/mine', auth, (req, res) => {
  const rows = db
    .prepare(`${EVENT_SELECT} WHERE e.owner_id = ? ORDER BY e.event_date DESC, e.event_time DESC`)
    .all(req.userId)
  return res.json({ events: rows.map(eventRow) })
})

app.get('/api/events/share/:shareId', optionalAuth, (req, res) => {
  const row = db.prepare(`${EVENT_SELECT} WHERE e.share_id = ?`).get(req.params.shareId)
  if (!row) return res.status(404).json({ error: 'Event not found' })
  let myRsvp = null
  if (req.userId) {
    myRsvp = db
      .prepare('SELECT id, status, guest_count AS guestCount, note, notify_before_minutes AS notifyBeforeMinutes FROM rsvps WHERE event_id = ? AND user_id = ?')
      .get(row.id, req.userId) || null
  }
  return res.json({ event: eventRow(row), myRsvp, isOwner: req.userId === row.owner_id })
})

app.get('/api/events/:id', optionalAuth, (req, res) => {
  const row = db.prepare(`${EVENT_SELECT} WHERE e.id = ?`).get(req.params.id)
  if (!row) return res.status(404).json({ error: 'Event not found' })
  let myRsvp = null
  if (req.userId) {
    myRsvp = db
      .prepare('SELECT id, status, guest_count AS guestCount, note, notify_before_minutes AS notifyBeforeMinutes FROM rsvps WHERE event_id = ? AND user_id = ?')
      .get(row.id, req.userId) || null
  }
  return res.json({ event: eventRow(row), myRsvp, isOwner: req.userId === row.owner_id })
})

const validateEvent = (body) => {
  const errs = []
  if (!body.title || body.title.trim().length < 3) errs.push('Title must be at least 3 characters')
  if (!body.eventDate) errs.push('Event date is required')
  if (!body.eventTime) errs.push('Event time is required')
  if (body.recurrence && !['none', 'weekly', 'biweekly', 'monthly'].includes(body.recurrence)) {
    errs.push('Invalid recurrence value')
  }
  if (body.isOnline && !body.onlineUrl) errs.push('Online URL is required for online events')
  if (!body.isOnline && !body.locationName) errs.push('Location name is required for in-person events')
  return errs
}

app.post('/api/events', auth, (req, res) => {
  const errs = validateEvent(req.body)
  if (errs.length) return res.status(400).json({ error: errs.join('; ') })
  const {
    title, description = '', category = 'meetup', eventDate, eventTime,
    durationMinutes = 60, timezone = 'UTC', locationName = '', address = '',
    latitude = null, longitude = null, isOnline = false, onlineUrl = '',
    capacity = 0, recurrence = 'none', recurrenceEnd = null,
    bannerColor = '#7c3aed', coverEmoji = '🎤',
  } = req.body
  const shareId = makeShareId()
  const result = db.prepare(`
    INSERT INTO events
      (share_id, owner_id, title, description, category, event_date, event_time, duration_minutes,
       timezone, location_name, address, latitude, longitude, is_online, online_url, capacity,
       recurrence, recurrence_end, banner_color, cover_emoji)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    shareId, req.userId, title.trim(), description, category, eventDate, eventTime, Number(durationMinutes),
    timezone, locationName, address, latitude, longitude, isOnline ? 1 : 0, onlineUrl,
    Number(capacity), recurrence, recurrenceEnd, bannerColor, coverEmoji,
  )
  const row = db.prepare(`${EVENT_SELECT} WHERE e.id = ?`).get(result.lastInsertRowid)
  return res.status(201).json({ event: eventRow(row) })
})

app.put('/api/events/:id', auth, (req, res) => {
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id)
  if (!event) return res.status(404).json({ error: 'Event not found' })
  if (event.owner_id !== req.userId) return res.status(403).json({ error: 'You can only edit your own events' })
  const errs = validateEvent({ ...event, ...req.body, isOnline: req.body.isOnline ?? !!event.is_online })
  if (errs.length) return res.status(400).json({ error: errs.join('; ') })
  const merged = {
    title: req.body.title ?? event.title,
    description: req.body.description ?? event.description,
    category: req.body.category ?? event.category,
    event_date: req.body.eventDate ?? event.event_date,
    event_time: req.body.eventTime ?? event.event_time,
    duration_minutes: req.body.durationMinutes ?? event.duration_minutes,
    timezone: req.body.timezone ?? event.timezone,
    location_name: req.body.locationName ?? event.location_name,
    address: req.body.address ?? event.address,
    latitude: req.body.latitude ?? event.latitude,
    longitude: req.body.longitude ?? event.longitude,
    is_online: (req.body.isOnline ?? !!event.is_online) ? 1 : 0,
    online_url: req.body.onlineUrl ?? event.online_url,
    capacity: req.body.capacity ?? event.capacity,
    recurrence: req.body.recurrence ?? event.recurrence,
    recurrence_end: req.body.recurrenceEnd ?? event.recurrence_end,
    banner_color: req.body.bannerColor ?? event.banner_color,
    cover_emoji: req.body.coverEmoji ?? event.cover_emoji,
    status: req.body.status ?? event.status,
  }
  db.prepare(`
    UPDATE events SET title = ?, description = ?, category = ?, event_date = ?, event_time = ?,
      duration_minutes = ?, timezone = ?, location_name = ?, address = ?, latitude = ?, longitude = ?,
      is_online = ?, online_url = ?, capacity = ?, recurrence = ?, recurrence_end = ?,
      banner_color = ?, cover_emoji = ?, status = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    merged.title, merged.description, merged.category, merged.event_date, merged.event_time,
    merged.duration_minutes, merged.timezone, merged.location_name, merged.address, merged.latitude, merged.longitude,
    merged.is_online, merged.online_url, merged.capacity, merged.recurrence, merged.recurrence_end,
    merged.banner_color, merged.cover_emoji, merged.status, req.params.id,
  )
  const row = db.prepare(`${EVENT_SELECT} WHERE e.id = ?`).get(req.params.id)
  return res.json({ event: eventRow(row) })
})

app.delete('/api/events/:id', auth, (req, res) => {
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id)
  if (!event) return res.status(404).json({ error: 'Event not found' })
  if (event.owner_id !== req.userId) return res.status(403).json({ error: 'You can only delete your own events' })
  db.prepare('DELETE FROM events WHERE id = ?').run(req.params.id)
  return res.json({ deleted: true })
})

// ── RSVPs ──
app.post('/api/events/:id/rsvp', auth, (req, res) => {
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id)
  if (!event) return res.status(404).json({ error: 'Event not found' })
  const { status = 'going', guestCount = 1, note = '', notifyBeforeMinutes = 60 } = req.body || {}
  if (!['going', 'maybe', 'not_going'].includes(status)) {
    return res.status(400).json({ error: 'Invalid RSVP status' })
  }
  if (status === 'going' && event.capacity > 0) {
    const goingCount = db
      .prepare('SELECT COUNT(*) AS c FROM rsvps WHERE event_id = ? AND status = ? AND user_id != ?')
      .get(event.id, 'going', req.userId).c
    if (goingCount >= event.capacity) {
      return res.status(409).json({ error: 'This event is full' })
    }
  }
  db.prepare(`
    INSERT INTO rsvps (event_id, user_id, status, guest_count, note, notify_before_minutes)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(event_id, user_id) DO UPDATE SET
      status = excluded.status,
      guest_count = excluded.guest_count,
      note = excluded.note,
      notify_before_minutes = excluded.notify_before_minutes
  `).run(event.id, req.userId, status, Number(guestCount), note, Number(notifyBeforeMinutes))
  const rsvp = db
    .prepare('SELECT id, status, guest_count AS guestCount, note, notify_before_minutes AS notifyBeforeMinutes FROM rsvps WHERE event_id = ? AND user_id = ?')
    .get(event.id, req.userId)
  return res.json({ rsvp })
})

app.delete('/api/events/:id/rsvp', auth, (req, res) => {
  db.prepare('DELETE FROM rsvps WHERE event_id = ? AND user_id = ?').run(req.params.id, req.userId)
  return res.json({ deleted: true })
})

app.get('/api/events/:id/rsvps', auth, (req, res) => {
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id)
  if (!event) return res.status(404).json({ error: 'Event not found' })
  if (event.owner_id !== req.userId) {
    return res.status(403).json({ error: 'Only the event organizer can view the attendee list' })
  }
  const rsvps = db.prepare(`
    SELECT r.id, r.status, r.guest_count AS guestCount, r.note, r.created_at AS createdAt,
           u.id AS userId, u.name AS userName, u.email AS userEmail, u.avatar_color AS userAvatarColor
    FROM rsvps r JOIN users u ON u.id = r.user_id
    WHERE r.event_id = ?
    ORDER BY r.created_at DESC
  `).all(event.id)
  return res.json({ rsvps })
})

app.get('/api/me/rsvps', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT r.id AS rsvpId, r.status, r.guest_count AS guestCount, r.notify_before_minutes AS notifyBeforeMinutes,
           e.*, u.name AS owner_name, u.avatar_color AS owner_avatar_color,
           (SELECT COUNT(*) FROM rsvps WHERE event_id = e.id AND status = 'going') AS rsvp_count
    FROM rsvps r
    JOIN events e ON e.id = r.event_id
    JOIN users u ON u.id = e.owner_id
    WHERE r.user_id = ? AND r.status IN ('going', 'maybe')
    ORDER BY e.event_date ASC, e.event_time ASC
  `).all(req.userId)
  return res.json({
    rsvps: rows.map((row) => ({
      rsvpId: row.rsvpId,
      status: row.status,
      guestCount: row.guestCount,
      notifyBeforeMinutes: row.notifyBeforeMinutes,
      event: eventRow(row),
    })),
  })
})

// ── 404 + error handlers ──
app.use((req, res) => res.status(404).json({ error: `No route for ${req.method} ${req.path}` }))

app.use((err, _req, res, _next) => {
  // eslint-disable-next-line no-console
  console.error('[Convene API]', err)
  res.status(500).json({ error: 'Internal server error' })
})

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Suprimify Convene API running on http://localhost:${PORT}`)
})
