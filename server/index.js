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
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean)

app.use(cors({ origin: (origin, cb) => cb(null, true), credentials: true }))
app.use(express.json({ limit: '1mb' }))

app.get('/', (_req, res) => {
  res.status(200).json({
    service: 'Suprimify Convene API',
    version: '1.1.0',
    status: 'running',
    endpoints: ['/api/health', '/api/auth/*', '/api/events/*', '/api/rsvps/*', '/api/admin/*'],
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
  role: u.role || 'user',
  suspended: !!u.suspended,
  createdAt: u.created_at,
})

const eventRow = (row) => {
  if (!row) return null
  return {
    id: row.id,
    shareId: row.share_id,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    ownerEmail: row.owner_email,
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
    featured: !!row.featured,
    rsvpCount: row.rsvp_count ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

const makeToken = (userId) => jwt.sign({ userId }, JWT_SECRET, { expiresIn: '14d' })

const makeShareId = () => crypto.randomBytes(6).toString('base64url')

const writeAudit = (actorId, action, targetType, targetId, details = '') => {
  try {
    db.prepare(
      'INSERT INTO audit_log (actor_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
    ).run(actorId, action, targetType, targetId, details)
  } catch {
    /* non-fatal */
  }
}

const auth = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(401).json({ error: 'Unauthorized' })
  try {
    const payload = jwt.verify(token, JWT_SECRET)
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.userId)
    if (!user) return res.status(401).json({ error: 'Account not found' })
    if (user.suspended) return res.status(403).json({ error: 'Your account is suspended. Contact the administrator.' })
    req.userId = user.id
    req.user = user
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
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.userId)
    if (user && !user.suspended) {
      req.userId = user.id
      req.user = user
    }
  } catch {
    /* ignore */
  }
  return next()
}

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator access required' })
  }
  return next()
}

const isAdmin = (user) => user && user.role === 'admin'

// ── Auth ──
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body || {}
  if (!name || !email || !password) return res.status(400).json({ error: 'All fields are required' })
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' })
  if (!/\S+@\S+\.\S+/.test(email)) return res.status(400).json({ error: 'Invalid email address' })
  const cleanEmail = email.trim().toLowerCase()
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail)
  if (existing) return res.status(409).json({ error: 'An account with this email already exists' })
  const hash = bcrypt.hashSync(password, 10)
  const colors = ['#7c3aed', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#ec4899', '#14b8a6']
  const color = colors[Math.floor(Math.random() * colors.length)]

  // Decide initial role:
  // - If this email is in ADMIN_EMAILS env list → admin
  // - If no users exist yet (this will be #1) → admin (platform owner)
  // - Otherwise → user
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c
  const role = ADMIN_EMAILS.includes(cleanEmail) || userCount === 0 ? 'admin' : 'user'

  const result = db
    .prepare('INSERT INTO users (name, email, password_hash, avatar_color, role) VALUES (?, ?, ?, ?, ?)')
    .run(name.trim(), cleanEmail, hash, color, role)
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid)
  writeAudit(user.id, 'user.register', 'user', user.id, `role=${role}`)
  return res.json({ token: makeToken(user.id), user: userPublic(user) })
})

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {}
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' })
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase())
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' })
  }
  if (user.suspended) {
    return res.status(403).json({ error: 'Your account is suspended. Contact the administrator.' })
  }
  writeAudit(user.id, 'user.login', 'user', user.id)
  return res.json({ token: makeToken(user.id), user: userPublic(user) })
})

app.get('/api/me', auth, (req, res) => res.json({ user: userPublic(req.user) }))

app.put('/api/me', auth, (req, res) => {
  const { name, avatarColor, bio } = req.body || {}
  const newName = (name ?? req.user.name).trim()
  if (!newName) return res.status(400).json({ error: 'Name cannot be empty' })
  db.prepare('UPDATE users SET name = ?, avatar_color = ?, bio = ? WHERE id = ?').run(
    newName,
    avatarColor || req.user.avatar_color,
    bio ?? req.user.bio,
    req.userId,
  )
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId)
  return res.json({ user: userPublic(updated) })
})

app.put('/api/me/password', auth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {}
  if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Both passwords are required' })
  if (newPassword.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' })
  if (!bcrypt.compareSync(currentPassword, req.user.password_hash)) {
    return res.status(401).json({ error: 'Current password is incorrect' })
  }
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(newPassword, 10), req.userId)
  return res.json({ message: 'Password updated successfully' })
})

// ── Events ──
const EVENT_SELECT = `
  SELECT e.*, u.name AS owner_name, u.email AS owner_email, u.avatar_color AS owner_avatar_color,
         (SELECT COUNT(*) FROM rsvps WHERE event_id = e.id AND status = 'going') AS rsvp_count
  FROM events e
  JOIN users u ON u.id = e.owner_id
`

app.get('/api/events', optionalAuth, (req, res) => {
  const { category, search, when, featured } = req.query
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
  if (featured === '1') {
    where += ' AND e.featured = 1'
  }
  const rows = db
    .prepare(`${EVENT_SELECT} ${where} ORDER BY e.featured DESC, e.event_date ASC, e.event_time ASC LIMIT 200`)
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
  return res.json({ event: eventRow(row), myRsvp, isOwner: req.userId === row.owner_id, isAdmin: isAdmin(req.user) })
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
  return res.json({ event: eventRow(row), myRsvp, isOwner: req.userId === row.owner_id, isAdmin: isAdmin(req.user) })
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
  writeAudit(req.userId, 'event.create', 'event', row.id, row.title)
  return res.status(201).json({ event: eventRow(row) })
})

app.put('/api/events/:id', auth, (req, res) => {
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id)
  if (!event) return res.status(404).json({ error: 'Event not found' })
  if (event.owner_id !== req.userId && !isAdmin(req.user)) {
    return res.status(403).json({ error: 'You can only edit your own events' })
  }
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
  writeAudit(req.userId, isAdmin(req.user) && event.owner_id !== req.userId ? 'event.admin_edit' : 'event.update', 'event', row.id, row.title)
  return res.json({ event: eventRow(row) })
})

app.delete('/api/events/:id', auth, (req, res) => {
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id)
  if (!event) return res.status(404).json({ error: 'Event not found' })
  if (event.owner_id !== req.userId && !isAdmin(req.user)) {
    return res.status(403).json({ error: 'You can only delete your own events' })
  }
  db.prepare('DELETE FROM events WHERE id = ?').run(req.params.id)
  writeAudit(req.userId, isAdmin(req.user) && event.owner_id !== req.userId ? 'event.admin_delete' : 'event.delete', 'event', event.id, event.title)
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
  if (event.owner_id !== req.userId && !isAdmin(req.user)) {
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
           e.*, u.name AS owner_name, u.email AS owner_email, u.avatar_color AS owner_avatar_color,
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

// ── Admin ──
app.get('/api/admin/stats', auth, requireAdmin, (_req, res) => {
  const totalUsers = db.prepare('SELECT COUNT(*) AS c FROM users').get().c
  const admins = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'").get().c
  const suspended = db.prepare('SELECT COUNT(*) AS c FROM users WHERE suspended = 1').get().c
  const totalEvents = db.prepare('SELECT COUNT(*) AS c FROM events').get().c
  const upcomingEvents = db.prepare("SELECT COUNT(*) AS c FROM events WHERE event_date >= date('now')").get().c
  const totalRsvps = db.prepare("SELECT COUNT(*) AS c FROM rsvps WHERE status = 'going'").get().c
  const featuredEvents = db.prepare('SELECT COUNT(*) AS c FROM events WHERE featured = 1').get().c
  const newUsersThisWeek = db.prepare("SELECT COUNT(*) AS c FROM users WHERE created_at >= datetime('now', '-7 days')").get().c
  const newEventsThisWeek = db.prepare("SELECT COUNT(*) AS c FROM events WHERE created_at >= datetime('now', '-7 days')").get().c
  const byCategory = db.prepare("SELECT category, COUNT(*) AS count FROM events GROUP BY category ORDER BY count DESC").all()
  return res.json({
    totalUsers, admins, suspended,
    totalEvents, upcomingEvents, totalRsvps,
    featuredEvents, newUsersThisWeek, newEventsThisWeek,
    byCategory,
  })
})

app.get('/api/admin/users', auth, requireAdmin, (req, res) => {
  const search = (req.query.search || '').trim().toLowerCase()
  const params = []
  let where = ''
  if (search) {
    where = 'WHERE lower(u.name) LIKE ? OR lower(u.email) LIKE ?'
    params.push(`%${search}%`, `%${search}%`)
  }
  const rows = db.prepare(`
    SELECT u.*,
           (SELECT COUNT(*) FROM events WHERE owner_id = u.id) AS events_count,
           (SELECT COUNT(*) FROM rsvps WHERE user_id = u.id AND status = 'going') AS rsvp_count
    FROM users u ${where}
    ORDER BY u.created_at DESC
    LIMIT 500
  `).all(...params)
  return res.json({
    users: rows.map((u) => ({
      ...userPublic(u),
      eventsCount: u.events_count,
      rsvpCount: u.rsvp_count,
    })),
  })
})

app.patch('/api/admin/users/:id/role', auth, requireAdmin, (req, res) => {
  const { role } = req.body || {}
  if (!['admin', 'user'].includes(role)) return res.status(400).json({ error: 'Invalid role' })
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id)
  if (!target) return res.status(404).json({ error: 'User not found' })
  if (target.id === req.userId && role !== 'admin') {
    return res.status(400).json({ error: 'You cannot demote yourself' })
  }
  if (target.role === 'admin' && role === 'user') {
    const adminCount = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'").get().c
    if (adminCount <= 1) {
      return res.status(400).json({ error: 'Cannot demote the last administrator' })
    }
  }
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, target.id)
  writeAudit(req.userId, role === 'admin' ? 'user.promote' : 'user.demote', 'user', target.id, target.email)
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(target.id)
  return res.json({ user: userPublic(updated) })
})

app.patch('/api/admin/users/:id/suspend', auth, requireAdmin, (req, res) => {
  const { suspended } = req.body || {}
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id)
  if (!target) return res.status(404).json({ error: 'User not found' })
  if (target.id === req.userId) return res.status(400).json({ error: 'You cannot suspend yourself' })
  if (target.role === 'admin' && suspended) {
    return res.status(400).json({ error: 'Demote this admin before suspending' })
  }
  db.prepare('UPDATE users SET suspended = ? WHERE id = ?').run(suspended ? 1 : 0, target.id)
  writeAudit(req.userId, suspended ? 'user.suspend' : 'user.unsuspend', 'user', target.id, target.email)
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(target.id)
  return res.json({ user: userPublic(updated) })
})

app.delete('/api/admin/users/:id', auth, requireAdmin, (req, res) => {
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id)
  if (!target) return res.status(404).json({ error: 'User not found' })
  if (target.id === req.userId) return res.status(400).json({ error: 'You cannot delete yourself' })
  if (target.role === 'admin') {
    const adminCount = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'").get().c
    if (adminCount <= 1) return res.status(400).json({ error: 'Cannot delete the last administrator' })
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(target.id)
  writeAudit(req.userId, 'user.delete', 'user', target.id, target.email)
  return res.json({ deleted: true })
})

app.get('/api/admin/events', auth, requireAdmin, (req, res) => {
  const search = (req.query.search || '').trim().toLowerCase()
  const params = []
  let where = ''
  if (search) {
    where = 'WHERE lower(e.title) LIKE ? OR lower(u.name) LIKE ? OR lower(u.email) LIKE ?'
    const like = `%${search}%`
    params.push(like, like, like)
  }
  const rows = db.prepare(`${EVENT_SELECT} ${where} ORDER BY e.created_at DESC LIMIT 500`).all(...params)
  return res.json({ events: rows.map(eventRow) })
})

app.patch('/api/admin/events/:id/feature', auth, requireAdmin, (req, res) => {
  const { featured } = req.body || {}
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id)
  if (!event) return res.status(404).json({ error: 'Event not found' })
  db.prepare('UPDATE events SET featured = ? WHERE id = ?').run(featured ? 1 : 0, event.id)
  writeAudit(req.userId, featured ? 'event.feature' : 'event.unfeature', 'event', event.id, event.title)
  const row = db.prepare(`${EVENT_SELECT} WHERE e.id = ?`).get(event.id)
  return res.json({ event: eventRow(row) })
})

app.get('/api/admin/audit', auth, requireAdmin, (_req, res) => {
  const rows = db.prepare(`
    SELECT a.*, u.name AS actor_name, u.email AS actor_email
    FROM audit_log a
    LEFT JOIN users u ON u.id = a.actor_id
    ORDER BY a.created_at DESC
    LIMIT 200
  `).all()
  return res.json({
    entries: rows.map((r) => ({
      id: r.id,
      action: r.action,
      targetType: r.target_type,
      targetId: r.target_id,
      details: r.details,
      actorId: r.actor_id,
      actorName: r.actor_name,
      actorEmail: r.actor_email,
      createdAt: r.created_at,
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
  if (ADMIN_EMAILS.length) {
    // eslint-disable-next-line no-console
    console.log(`Admin email allowlist: ${ADMIN_EMAILS.join(', ')}`)
  }
})
