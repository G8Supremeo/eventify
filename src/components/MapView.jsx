import { useEffect } from 'react'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'

// Fix default marker icon paths so Leaflet works without bundler asset URLs.
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

function Recenter({ latitude, longitude, zoom }) {
  const map = useMap()
  useEffect(() => {
    if (latitude != null && longitude != null) {
      map.flyTo([latitude, longitude], zoom || 14, { duration: 0.6 })
    }
  }, [latitude, longitude, zoom, map])
  return null
}

export default function MapView({
  latitude,
  longitude,
  label,
  zoom = 14,
  height = 320,
  interactive = true,
}) {
  if (latitude == null || longitude == null) {
    return (
      <div className="map-empty" style={{ height }}>
        <span aria-hidden>🗺️</span>
        <p>No location pin yet — geocode an address to drop a pin on the map.</p>
      </div>
    )
  }

  return (
    <div className="map-shell" style={{ height }}>
      <MapContainer
        center={[latitude, longitude]}
        zoom={zoom}
        scrollWheelZoom={interactive}
        dragging={interactive}
        doubleClickZoom={interactive}
        touchZoom={interactive}
        keyboard={interactive}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={[latitude, longitude]}>
          {label && <Popup>{label}</Popup>}
        </Marker>
        <Recenter latitude={latitude} longitude={longitude} zoom={zoom} />
      </MapContainer>
    </div>
  )
}
