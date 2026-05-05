# Suprimify Convene
### A purpose-built event platform for local AI tech communities

---

## Executive summary

**Suprimify Convene** is a full-stack web application that helps grassroots AI communities — meetup hosts, workshop organizers, summer-school directors, and hackathon runners — plan, share, and run their events without the overhead, generic UX, or pricing of mainstream event platforms.

A single shareable link replaces the patchwork of WhatsApp invites, Notion pages, and Eventbrite pastes that organizers typically juggle. Attendees see the venue on a map the moment they open the link, RSVP with a single click, and get a browser-native reminder before the event begins. Organizers get a real-time view of who's coming, complete with notes and guest counts, plus a calendar that automatically expands recurring weekly or monthly series across the month.

The platform is built on a modern, production-grade stack — React 19, Redux Toolkit, Express, JWT-based authentication, SQLite, and OpenStreetMap — delivered as a complete, locally-deployable application with zero external paid dependencies.

---

## Platform ownership and roles

**Who “owns” the site?** In a real deployment, **Suprimify (or whoever operates the server)** is the legal/operational owner of the installation. Inside the product, that authority is represented by **administrator accounts** — not by everyone who creates an event.

| Role | What they are | What they can do |
|------|----------------|------------------|
| **Administrator** | Platform operator(s) nominated to run this Convene instance | Use the **Operator portal** at `/portal` (dedicated sign-in at `/portal/signin`): own shell, sidebar, and dark ops theme — separate from the public Convene app. There: platform stats, search users and events, promote/demote admins, suspend abusive accounts, remove events, toggle “featured” on events, read the audit log. Admins may also edit or delete any event when moderation is required. |
| **User (organizer)** | Anyone with an account who creates meetups | Create, edit, and delete **their own** events; see RSVPs for their events; RSVP to others’ events. They do **not** see the platform-wide admin console. |
| **Guest** | Someone with only a share link | View public event pages and RSVP after signing in — no platform governance. |

**How administrator accounts are created**

1. **First registration** — The very first user to sign up on an empty database is automatically assigned `role: admin` (bootstrap so the deployer is never locked out).
2. **`ADMIN_EMAILS` environment variable** — On server start, any user whose email appears in this comma-separated list (case-insensitive) is promoted to admin. Example: `ADMIN_EMAILS=you@company.com,ops@suprimify.com` in `.env`.
3. **Fallback if no admin exists** — If the database somehow has users but no admin, the **oldest account** (lowest user id) is promoted on boot.
4. **Peer promotion** — Existing admins can grant or revoke admin from the **Users** tab in the operator portal (`/portal/users`), with safeguards: you cannot demote or delete the **last** remaining administrator.

Regular signups after the first user default to `user` unless their email is listed in `ADMIN_EMAILS` or an existing admin promotes them.

This split matches how production products work: **event hosts** curate their gatherings; **admins** curate the platform.

---

## The problem

Local AI communities are growing faster than the tooling around them. A typical organizer of a Lagos AI Builders meetup, a Nairobi paper-reading circle, or a Cape Town summer school today coordinates events through:

| Tool | What it does well | Where it fails |
|---|---|---|
| WhatsApp / Telegram broadcasts | Reach | No RSVP signal, no map, no reminder |
| Eventbrite / Luma | Polished UX | Generic categories, paywalled features, anonymous-feeling brand |
| Meetup.com | Discovery | Subscription cost per organizer, declining mindshare |
| Notion / Google Docs | Free, flexible | Static, no notifications, no attendance tracking |
| Email + spreadsheets | Tracking | Manual, error-prone, no shareable view |

The result: organizers lose time chasing RSVPs, attendees miss events because they forgot, and there's no shared "where is everyone gathering this month" view across a city's AI scene.

Convene closes that gap by narrowing hard. Every category, default value, and copy decision in the product assumes the user is hosting an AI workshop, conference, summer school, or hackathon — not a wedding or a wine tasting.

---

## What Convene is

A self-contained event platform with five core capabilities:

### 1. Event creation with intent
Organizers create events with title, description, category (AI Conference · Workshop · Webinar · Summer School · Hackathon · Meetup · Paper Reading), date, time, duration, capacity, banner color, and cover emoji. The category drives smart defaults — pick "Hackathon" and the form pre-fills a red banner and ⚡ emoji, picking "Workshop" gives you a teal banner and 🛠️.

### 2. Geocoded venues with embedded maps
Type any address and click **Find on map**. Convene queries the free OpenStreetMap Nominatim service (rate-limited and respectful of usage policy), drops a pin on a Leaflet map, and stores the lat/lng for every future view. Online events skip the map and show a Zoom/Meet URL that's only revealed after RSVP — keeping public links bot-resistant.

### 3. Shareable deep links
Every event gets a public URL like `/events/abc123def`. Anyone with the link can view the event, see the map, and RSVP — no account required to view. The URL is small enough to share in WhatsApp messages and works as a deep link on mobile (with native iOS/Android share sheet support via the Web Share API).

### 4. RSVPs with reminder preferences
Attendees pick **Going · Maybe · Can't make it**, set their guest count, leave a note for the organizer, and choose how far ahead they want to be reminded — from 15 minutes to 1 day. The browser fires a native OS notification at that moment, and a localStorage-backed dedup map prevents duplicate reminders across page reloads.

### 5. Recurring series
Most AI meetups recur. A weekly Tuesday paper reading. A monthly first-Friday hackathon. A biweekly journal club. Convene stores recurring events as a single row but expands them client-side across the next six months in the calendar view, complete with the original event's category color and emoji.

### Plus the supporting cast

- **Organizer dashboard** with live stats: events hosting, upcoming as host, attending, total RSVPs.
- **Attendee list** grouped by RSVP status, with notes and guest counts visible only to the organizer.
- **Calendar view** — month grid showing every event you host or RSVP'd to, including expanded recurring occurrences.
- **My RSVPs** — a personal feed of upcoming and past events you've signed up for, with status badges.
- **Profile page** with avatar color customization and password change.
- **`.ics` export** so attendees can drop the event into Google Calendar / Outlook / Apple Calendar with one click.
- **Light / dark theme** that respects `prefers-color-scheme` on first load and persists user preference.

---

## Technical architecture

### Stack

```
┌─────────────────────────────────────────────────────────────┐
│                      Browser (React 19)                      │
│  ┌───────────────┐  ┌─────────────────┐  ┌────────────────┐  │
│  │ React Router  │  │ Redux Toolkit   │  │ Notification   │  │
│  │ (deep links)  │  │ (events/RSVPs)  │  │ API (reminders)│  │
│  └───────┬───────┘  └────────┬────────┘  └────────────────┘  │
│          │                   │                                │
│  ┌───────▼───────────────────▼───────────────────────────┐    │
│  │  react-leaflet 5  │  date-fns  │  fetch + JWT header  │    │
│  └───────┬───────────────┬─────────────────┬─────────────┘    │
└──────────┼───────────────┼─────────────────┼─────────────────┘
           │               │                 │
           ▼               ▼                 ▼
┌──────────────┐  ┌────────────────┐  ┌────────────────────┐
│ OpenStreetMap│  │ Nominatim      │  │ Convene API        │
│ (tiles)      │  │ (geocoding)    │  │ Express + SQLite   │
└──────────────┘  └────────────────┘  └─────────┬──────────┘
                                                 │
                                                 ▼
                                        ┌────────────────┐
                                        │ users · events │
                                        │ rsvps          │
                                        └────────────────┘
```

### Frontend
- **React 19** with **Vite** for fast dev loop and a 484 KB production bundle (148 KB gzipped).
- **React Router 6** for deep-linkable URLs (`useParams` resolves both numeric IDs and base64url share IDs).
- **Redux Toolkit** with three slices (auth, events, rsvps) using `createAsyncThunk` for all server interactions.
- **react-leaflet 5** for embedded maps, with default-marker-icon fix-up for bundler-less asset paths.
- **date-fns** for date arithmetic, recurrence expansion, and human-readable relative time.

### Backend
- **Express** API with three resource groups: auth, events, rsvps.
- **better-sqlite3** for synchronous, zero-config SQLite. Schema includes proper foreign keys with `ON DELETE CASCADE` and indexes on `event_date`, `owner_id`, and the rsvp join table.
- **JWT** session tokens (14-day expiry) and **bcryptjs** password hashing.
- **Owner-only enforcement** for edit/delete on events and attendee-list visibility.
- **`crypto.randomBytes(6)` base64url** for share IDs — short enough to type, long enough to be unguessable.

### Custom hooks
| Hook | Responsibility |
|---|---|
| `useNotifications` | Schedules per-RSVP browser notifications, handles permission prompts, persists fired-notification IDs to localStorage to survive reloads, cancels timers cleanly on unmount. |
| `useTheme` | Initializes from localStorage or `prefers-color-scheme`, writes `data-theme` attribute on `<html>`, persists user choice. |
| `useToast` | Lightweight toast queue with auto-dismiss for action feedback. |

### Data model
```sql
users (id, name, email, password_hash, avatar_color, bio, created_at)
events (id, share_id UNIQUE, owner_id FK,
        title, description, category,
        event_date, event_time, duration_minutes, timezone,
        location_name, address, latitude, longitude,
        is_online, online_url, capacity,
        recurrence, recurrence_end,
        banner_color, cover_emoji, status,
        created_at, updated_at)
rsvps (id, event_id FK, user_id FK,
       status, guest_count, note, notify_before_minutes,
       created_at,
       UNIQUE(event_id, user_id))
```

---

## Why this design

### Narrowed positioning
Generic event platforms try to serve weddings and weekly book clubs and SaaS conferences from one product. Each compromise (e.g. a category called "Other") is a missed signal for the actual user. By committing to AI communities, every part of Convene — categories, sample copy, recurrence defaults — speaks to the right audience.

### Open infrastructure
Convene relies on **zero paid services**. Maps are OpenStreetMap. Geocoding is Nominatim (with respectful rate-limiting). Notifications are the browser-native API. Database is local SQLite. Hosting can be any small VPS. This makes the platform deployable by a single organizer in a single afternoon, with no API keys to manage.

### State that mirrors the API
Redux slices map directly onto API resources (`events`, `rsvps`), making the cognitive load on developers low. There's no mystery layer between the network response and the UI state — what you see in DevTools' Redux panel is what came back from the server, with predictable optimistic updates only where the UX demands it.

### Privacy by default
There is no analytics SDK, no user tracking, no third-party iframes. The only outbound traffic from the user's browser goes to:
1. The Convene API (their own backend).
2. OpenStreetMap tile servers.
3. Nominatim, only when the organizer types an address.

### Real auth, real data, real notifications
Every part of the platform is "real" — there is no demo mode, no mocked endpoints, no placeholder data. JWTs are issued by a real Express server, passwords are bcrypt-hashed, RSVPs hit a real database, and reminders fire as real OS-level browser notifications. This was a hard line drawn from day one of the project.

---

## React engineering reference

The implementation directly demonstrates the React patterns expected in production-grade SPAs:

| Pattern | Implementation |
|---|---|
| Deep linking with `useParams` | `EventDetailPage` routes on either a numeric `id` or a base64url `shareId` and dispatches the right thunk based on a regex. |
| Redux Toolkit | `authSlice` (login/register/profile), `eventsSlice` (CRUD + filters + current event), `rsvpsSlice` (mine/byEvent/submit/cancel). |
| `useEffect` orchestration | Auth hydration on mount, RSVP refresh on user change, notification scheduling on RSVP list change, recenter side-effect inside the map. |
| Custom hooks | `useNotifications`, `useTheme`, `useToast`. |
| `useMemo` | Dashboard stat aggregation, calendar event-by-day mapping, recurrence expansion. |
| `useRef` | User-menu click-outside detection, notification timer cleanup. |
| Protected routes | `<ProtectedRoute>` with `?redirect=...` to land users back where they intended after login. |
| Date input handling | Dedicated `EventForm` with controlled `<input type="date">` and `<input type="time">` plus duration. |
| Third-party integration | `react-leaflet` map, Nominatim geocoder, browser Notification API. |

---

## User journeys

### Organizer onboarding (first-time host)
1. Visit `localhost:5300` → land on the brand-led marketing page.
2. Click **Get started — it's free** → registration form with name, email, password.
3. Land on the dashboard with empty-state CTAs.
4. Click **+ New event** → fill title "Lagos AI Builders · September Meetup", pick category Meetup.
5. Type "CcHub Lagos" as the venue, click **Find on map** → Leaflet drops a pin.
6. Set recurrence to **Monthly**, end date six months out.
7. Pick banner color and 🤖 cover emoji.
8. Click **Publish event** → land on the event detail page.
9. Click **🔗 Share event** → URL copied to clipboard.

Total time: about 90 seconds.

### Attendee path (no account needed to view)
1. Receive the link via WhatsApp or Twitter.
2. Open it → instantly see the venue, the time, the description, and a Leaflet pin.
3. Click **Sign in to RSVP** → either sign in or register in 30 seconds.
4. Pick **Going**, set guests = 1, leave a "Looking forward to it!" note, set reminder = 30 min before.
5. Approve the browser's notification permission prompt.
6. Click **Add to calendar** → `.ics` file downloads, opens in their calendar app.

### Organizer game-day
1. Open `/dashboard` → see RSVP count and attending list at a glance.
2. Open the event detail page → click **Show attendees** → see a grouped list with notes.
3. Make a last-minute change (room number, doors-open time) by editing the description — the deep link URL stays the same so all existing shares keep working.

### Recurring series visibility
1. Open `/calendar` → month grid shows the weekly Tuesday meetup populating across every Tuesday for the next six months.
2. RSVP'd events show in green, hosting events show in purple.
3. Click any occurrence → land on the event detail page.

---

## Roadmap (not in MVP)

These were intentionally deferred to keep the MVP focused but are natural next steps:

- Email reminders alongside browser notifications (SMTP via SendGrid or self-hosted).
- iCal subscription URLs so attendees can subscribe to a series.
- Payments for paid workshops via Paystack / Stripe (ticket-tier model).
- Organizer-side comms — DM the attendee list with last-minute updates.
- Co-organizers per event for team-led communities.
- Public organizer profile pages with all upcoming events from a single host.
- Discovery filters by city / region using browser geolocation.
- Bring-your-own analytics via Plausible or Umami for organizers who want event-page traffic data.

---

## Running it

```powershell
cd event-platform
npm install        # one-time
npm run server     # API on http://localhost:4300
npm run dev        # UI on http://localhost:5300
```

A SQLite file `convene.db` is created automatically at the project root on first server start. No external services need to be configured.

---

## Closing note

Convene is a complete, polished, single-purpose event platform that turns the messy reality of running a local AI community into a single shareable link with a map pin, an RSVP, and a reminder. It demonstrates production-grade React engineering — deep linking, Redux Toolkit, custom hooks, third-party map integration, browser notifications — all wired together by a real Express + SQLite backend with proper authentication.

The product is small enough for one person to deploy, opinionated enough to be useful immediately, and extensible enough to grow into a city-wide or regional AI community network without rewriting any of its foundations.

> **Suprimify · Convene** — where local AI communities plan, share, and gather.
