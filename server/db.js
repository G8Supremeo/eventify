import Database from 'better-sqlite3'

const db = new Database('convene.db')

db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  avatar_color TEXT DEFAULT '#7c3aed',
  bio TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'user',
  suspended INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  share_id TEXT NOT NULL UNIQUE,
  owner_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'meetup',
  event_date TEXT NOT NULL,
  event_time TEXT NOT NULL DEFAULT '18:00',
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  location_name TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  latitude REAL,
  longitude REAL,
  is_online INTEGER NOT NULL DEFAULT 0,
  online_url TEXT NOT NULL DEFAULT '',
  capacity INTEGER NOT NULL DEFAULT 0,
  recurrence TEXT NOT NULL DEFAULT 'none',
  recurrence_end TEXT,
  banner_color TEXT NOT NULL DEFAULT '#7c3aed',
  cover_emoji TEXT NOT NULL DEFAULT '🎤',
  status TEXT NOT NULL DEFAULT 'published',
  featured INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(owner_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS events_owner_idx ON events(owner_id);
CREATE INDEX IF NOT EXISTS events_date_idx ON events(event_date);

CREATE TABLE IF NOT EXISTS rsvps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'going',
  guest_count INTEGER NOT NULL DEFAULT 1,
  note TEXT NOT NULL DEFAULT '',
  notify_before_minutes INTEGER NOT NULL DEFAULT 60,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(event_id, user_id),
  FOREIGN KEY(event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS rsvps_event_idx ON rsvps(event_id);
CREATE INDEX IF NOT EXISTS rsvps_user_idx ON rsvps(user_id);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id INTEGER,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id INTEGER,
  details TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`)

// ── Migrations for older databases ──
const userColumns = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name)
if (!userColumns.includes('role')) {
  db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'")
}
if (!userColumns.includes('suspended')) {
  db.exec('ALTER TABLE users ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0')
}

const eventColumns = db.prepare('PRAGMA table_info(events)').all().map((c) => c.name)
if (!eventColumns.includes('featured')) {
  db.exec('ALTER TABLE events ADD COLUMN featured INTEGER NOT NULL DEFAULT 0')
}

// ── Seed: ensure at least one admin exists ──
// 1. If ADMIN_EMAILS env is set, every matching email is promoted to admin on boot.
// 2. If no admin exists yet, the OLDEST user (typically the first signup) is auto-promoted.
const adminEmails = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean)

if (adminEmails.length) {
  const stmt = db.prepare("UPDATE users SET role = 'admin' WHERE lower(email) = ? AND role <> 'admin'")
  for (const email of adminEmails) stmt.run(email)
}

const anyAdmin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get()
if (!anyAdmin) {
  const oldest = db.prepare('SELECT id FROM users ORDER BY id ASC LIMIT 1').get()
  if (oldest) {
    db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(oldest.id)
  }
}

export default db
