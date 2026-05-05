import { Link } from 'react-router-dom'
import { CATEGORIES } from '../utils/categories'

export default function LandingPage({ isAuthed }) {
  return (
    <div className="landing">
      <section className="landing-hero">
        <div className="landing-hero-text">
          <span className="landing-pill">For local AI tech communities</span>
          <h1 className="landing-title">
            The convening layer for <span className="text-gradient">AI meetups</span>, workshops, and
            summer schools.
          </h1>
          <p className="landing-sub">
            Suprimify Convene is a modern event platform built for people who run AI conferences,
            paper-reading groups, hackathons, and weekend webinars. Create events, share a single
            link, see who's coming, and notify everyone before kickoff.
          </p>
          <div className="landing-actions">
            <Link to={isAuthed ? '/events/new' : '/register'} className="btn btn-primary btn-lg">
              {isAuthed ? 'Create your first event' : 'Get started — it\'s free'}
            </Link>
            <Link to="/discover" className="btn btn-ghost btn-lg">
              Browse upcoming events
            </Link>
          </div>
          <div className="landing-trust">
            <span className="dot" /> Open-source maps, real notifications, no tracking
          </div>
        </div>

        <div className="landing-hero-visual" aria-hidden>
          <div className="landing-card landing-card-1">
            <div className="landing-card-banner" style={{ background: 'linear-gradient(135deg, #7c3aed, #06b6d4)' }}>
              🤖
            </div>
            <strong>Lagos AI Builders · September Meetup</strong>
            <small>Tue 9 Sep · 6:00 pm · CcHub</small>
          </div>
          <div className="landing-card landing-card-2">
            <div className="landing-card-banner" style={{ background: 'linear-gradient(135deg, #10b981, #06b6d4)' }}>
              🎓
            </div>
            <strong>Suprimify Summer School: LLMs for Production</strong>
            <small>Sat 14 Jun · Online · 480 going</small>
          </div>
          <div className="landing-card landing-card-3">
            <div className="landing-card-banner" style={{ background: 'linear-gradient(135deg, #f59e0b, #ef4444)' }}>
              ⚡
            </div>
            <strong>Open Models Hackathon</strong>
            <small>Recurring monthly · 24 going</small>
          </div>
        </div>
      </section>

      <section className="landing-features">
        <div className="landing-feature">
          <div className="landing-feature-icon" style={{ background: 'linear-gradient(135deg, #7c3aed, #06b6d4)' }}>
            🔗
          </div>
          <h3>Shareable deep links</h3>
          <p>Every event gets its own URL anyone can open — no login required to view or RSVP.</p>
        </div>
        <div className="landing-feature">
          <div className="landing-feature-icon" style={{ background: 'linear-gradient(135deg, #10b981, #14b8a6)' }}>
            🗺️
          </div>
          <h3>Embedded maps</h3>
          <p>Geocode your venue once and attendees see the location on an interactive Leaflet map.</p>
        </div>
        <div className="landing-feature">
          <div className="landing-feature-icon" style={{ background: 'linear-gradient(135deg, #f59e0b, #ef4444)' }}>
            🔔
          </div>
          <h3>Browser reminders</h3>
          <p>Attendees pick how far ahead they want to be reminded. The browser does the rest.</p>
        </div>
        <div className="landing-feature">
          <div className="landing-feature-icon" style={{ background: 'linear-gradient(135deg, #ec4899, #7c3aed)' }}>
            ↻
          </div>
          <h3>Recurring series</h3>
          <p>Weekly, biweekly, or monthly meetups. Set it once, the calendar populates automatically.</p>
        </div>
      </section>

      <section className="landing-categories">
        <h2>Built for every kind of AI gathering</h2>
        <div className="landing-category-grid">
          {CATEGORIES.map((cat) => (
            <div
              key={cat.id}
              className="landing-category"
              style={{ background: `linear-gradient(135deg, ${cat.color}25, transparent)` }}
            >
              <span className="landing-category-emoji">{cat.emoji}</span>
              <strong>{cat.label}</strong>
            </div>
          ))}
        </div>
      </section>

      <footer className="landing-footer">
        <span>© {new Date().getFullYear()} Suprimify · Convene</span>
        <span>Built with React, Redux, Leaflet, Express, and SQLite</span>
        <Link to="/portal/signin" className="landing-footer-link">
          Operator portal
        </Link>
      </footer>
    </div>
  )
}
