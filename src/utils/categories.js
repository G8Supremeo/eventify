export const CATEGORIES = [
  { id: 'conference', label: 'AI Conference', emoji: '🎤', color: '#7c3aed' },
  { id: 'workshop', label: 'Workshop', emoji: '🛠️', color: '#06b6d4' },
  { id: 'webinar', label: 'Webinar', emoji: '💻', color: '#10b981' },
  { id: 'summer_school', label: 'Summer School', emoji: '🎓', color: '#f59e0b' },
  { id: 'hackathon', label: 'Hackathon', emoji: '⚡', color: '#ef4444' },
  { id: 'meetup', label: 'Meetup', emoji: '👥', color: '#3b82f6' },
  { id: 'reading_group', label: 'Paper Reading', emoji: '📚', color: '#ec4899' },
]

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]))

export function categoryMeta(id) {
  return CATEGORY_BY_ID[id] || { id, label: id, emoji: '🎟️', color: '#7c3aed' }
}
