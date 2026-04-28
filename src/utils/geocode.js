// Free geocoding via OpenStreetMap Nominatim (no API key required).
// Per Nominatim usage policy, requests should include a descriptive User-Agent
// and we rate-limit ourselves to 1 request per second.

let lastRequestAt = 0

export async function geocodeAddress(query) {
  if (!query || query.trim().length < 3) return []

  const now = Date.now()
  const wait = Math.max(0, 1100 - (now - lastRequestAt))
  if (wait) await new Promise((r) => setTimeout(r, wait))
  lastRequestAt = Date.now()

  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.searchParams.set('format', 'json')
  url.searchParams.set('q', query)
  url.searchParams.set('limit', '5')
  url.searchParams.set('addressdetails', '1')

  const response = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) throw new Error(`Geocoding failed (${response.status})`)
  const json = await response.json()
  return json.map((row) => ({
    displayName: row.display_name,
    latitude: parseFloat(row.lat),
    longitude: parseFloat(row.lon),
    type: row.type,
    importance: row.importance,
  }))
}

export async function reverseGeocode(latitude, longitude) {
  const url = new URL('https://nominatim.openstreetmap.org/reverse')
  url.searchParams.set('format', 'json')
  url.searchParams.set('lat', String(latitude))
  url.searchParams.set('lon', String(longitude))
  const response = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) return null
  const json = await response.json()
  return json.display_name || null
}
