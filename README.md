# Suprimify Convene

A modern, full-stack event platform narrowed for **local AI tech communities** — meetups, workshops, webinars, summer schools, hackathons, and paper reading groups.

Built as a portfolio/assignment project demonstrating React Router with deep links, Redux Toolkit for state, Leaflet maps, browser notifications, and a complete Express + SQLite backend.

---

## ✨ Features

### Authentication & accounts
- Register / login with bcrypt-hashed passwords and JWT sessions
- "Remember email" checkbox + password strength meter
- Profile page with editable display name, bio, avatar color
- In-app password change

### Platform administrators (who owns the instance?)
- **Administrators** run the site: dedicated **Operator portal** at `/portal` (sign-in at `/portal/signin`) — own layout, no consumer navbar. Stats, all users, all events, suspend users, promote/demote admins, feature events, audit log.
- **Regular users** only manage **their own** events and RSVPs — they never see `/portal`. Legacy URL `/admin` redirects to `/portal/overview`.
- **Bootstrap:** the **first account** registered on an empty database becomes an admin automatically.
- **Production:** set `ADMIN_EMAILS=email1@org.com,email2@org.com` in `.env`; those accounts are promoted to admin whenever the server starts. If there are users but no admin, the **oldest** user is promoted on boot.
- Admins appear in the nav user menu with an **ADMIN** badge and a **Platform admin** link.

### Events
- Create events with title, description, date, time, duration, capacity, and category
- Categories tailored to AI gatherings (Conference · Workshop · Webinar · Summer School · Hackathon · Meetup · Paper Reading)
- In-person events: free OpenStreetMap geocoding + interactive Leaflet map with pin
- Online events: shareable join URL revealed after RSVP
- Banner color + cover emoji customisation
- Edit / delete (owner-only)
- **Recurring series** — weekly, biweekly, monthly with optional end date

### RSVPs
- Going / Maybe / Can't make it
- Guest count, optional note to organizer
- Per-RSVP reminder preference (15 min → 1 day before)
- Capacity-aware ("This event is full")
- Cancel any time

### Sharing
- Each event has a deep-link URL (`/events/<shareId>`) that anyone can open without an account to view details and RSVP
- Native share sheet on mobile + clipboard fallback on desktop
- One-click `.ics` calendar download

### Browser notifications
- Per-RSVP reminder is scheduled in the browser when permission is granted
- Survives page reloads (fired-notification dedup via localStorage)
- Custom `useNotifications` hook handles permission, scheduling, cleanup

### Calendar view
- Month grid showing **all** events you host or RSVP to
- Recurring series automatically expanded over the next 6 months
- Toggle to show/hide events you organize
- Today highlight, prev/next/today nav

### Discover / explore
- Search by title, description, venue
- Filter by category and time (upcoming / past / all)
- Two-column responsive event grid

### UI / UX
- Modern glassmorphism with gradient accents
- **Light / dark theme toggle** (`useTheme`) with localStorage persistence and `prefers-color-scheme` default
- Toast notifications (`useToast`)
- User dropdown with click-outside dismiss
- Fully responsive (desktop → mobile)

---

## 🛠️ Stack

- **Frontend:** React 19, Vite, React Router 6, Redux Toolkit, react-leaflet 5, date-fns
- **Backend:** Express, JWT, bcryptjs, better-sqlite3
- **Maps:** OpenStreetMap (free, no API key) via Leaflet + Nominatim geocoding
- **Database:** SQLite with auto-applied schema (users · events · rsvps · audit_log); user roles (`admin` / `user`) and moderation fields (`suspended`, `featured`)

---

## 🚀 Run it locally

### 1. Install dependencies (first time only)

```powershell
cd event-platform
npm install
```

### 2. Start the backend API

```powershell
# In event-platform/
npm run server
```
Listens on `http://localhost:4300`. The SQLite file `convene.db` is created automatically.

### 3. Start the frontend (separate terminal)

```powershell
cd event-platform
npm run dev
```
Opens on `http://localhost:5300`.

### 4. Try the full flow

1. Register an account (you become the organizer).
2. Click **+ New event**, fill in the form, type your venue address, click **Find on map** — a pin drops on Leaflet.
3. Choose a recurrence ("Weekly") with an end date if it's a recurring series.
4. Publish. You land on the event detail page.
5. Click **Share event** to copy the public deep link.
6. Open the link in an incognito window or sign out — anyone can see the event without authenticating.
7. Sign in as a different user → click **Confirm RSVP** → pick a reminder window.
8. Click the bell prompt to grant notification permission. The browser will fire the reminder before the event.
9. As the organizer, click **Show attendees** to see who's coming and their messages.
10. Visit **/calendar** to see the month grid with recurring events expanded.

---

## 📁 Project structure

```
event-platform/
├── presentation/                 # HTML reveal-style deck
├── server/
│   ├── db.js                     # SQLite schema + indexes
│   └── index.js                  # All Express routes
└── src/
    ├── components/               # Navbar, EventForm, EventCard, MapView, RsvpPanel, AttendeeList, Toast
    ├── hooks/
    │   ├── useTheme.js           # Light/dark theme + localStorage
    │   ├── useToast.js           # Inline toast queue
    │   └── useNotifications.js   # Schedule browser reminders for RSVPs
    ├── pages/                    # Landing, Auth, Discover, Dashboard, EventDetail, Create/Edit, MyEvents, MyRsvps, Calendar, Profile
    ├── store/
    │   ├── authSlice.js
    │   ├── eventsSlice.js
    │   ├── rsvpsSlice.js
    │   └── index.js
    ├── utils/
    │   ├── api.js                # fetch wrapper with auth header
    │   ├── geocode.js            # Nominatim integration with rate-limit
    │   ├── dates.js              # eventStart, expandRecurrences, etc.
    │   └── categories.js
    ├── App.jsx
    ├── App.css
    ├── index.css                 # Theme tokens (dark + light)
    └── main.jsx
```

---

## 🎓 React concepts demonstrated

| Concept | Where |
|---|---|
| `useParams` deep linking | `EventDetailPage` accepts numeric id or share id |
| Redux Toolkit | `authSlice`, `eventsSlice`, `rsvpsSlice` with async thunks |
| `useEffect` for browser notifications | `useNotifications` hook |
| Third-party map | `MapView` with `react-leaflet` + Nominatim geocoding |
| Date / time inputs | `EventForm` with `date-fns` for relative formatting |
| Custom hooks | `useNotifications`, `useTheme`, `useToast` |
| Protected routes | `<ProtectedRoute>` + `redirect` query param |
| `useMemo` | `DashboardPage` stats, `CalendarPage` recurrence expansion |

---

## 📜 License

MIT — Suprimify Convene 2026.
