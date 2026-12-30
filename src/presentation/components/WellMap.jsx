import 'leaflet/dist/leaflet.css'
import { useEffect } from 'react'
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet'

const DEFAULT_CENTER = [4.6, -74.08]

/**
 * Shows the points. While picking coordinates the user's zoom is kept (the map only pans if the
 * pin is out of view), otherwise every click would jump the zoom.
 */
function FitToPoints({ points, picking }) {
  const map = useMap()
  const key = JSON.stringify(points)
  useEffect(() => {
    if (!points.length) return
    if (picking) {
      if (!map.getBounds().contains(points[0])) map.panTo(points[0])
      return
    }
    if (points.length === 1) map.setView(points[0], Math.max(map.getZoom(), 12))
    else map.fitBounds(points, { padding: [30, 30] })
    // `key` is the serialized points: re-run only when they really change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key, picking])
  return null
}

function ClickPicker({ onPick }) {
  useMapEvents({ click: (e) => onPick({ latitude: Number(e.latlng.lat.toFixed(6)), longitude: Number(e.latlng.lng.toFixed(6)) }) })
  return null
}

/**
 * OpenStreetMap (no API key). Shows wells as markers; with `onPick` a click selects coordinates.
 * wells: [{id, name, latitude, longitude}]
 */
export default function WellMap({ wells = [], onPick, selected = null, height = 320, onWellClick }) {
  const markers = wells.filter((w) => Number.isFinite(w.latitude) && Number.isFinite(w.longitude))
  const points = selected ? [[selected.latitude, selected.longitude]] : markers.map((w) => [w.latitude, w.longitude])
  return (
    <div style={{ height }} className="overflow-hidden rounded-lg border border-slate-200">
      <MapContainer center={points[0] ?? DEFAULT_CENTER} zoom={points.length ? 12 : 5} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <FitToPoints points={points} picking={Boolean(onPick)} />
        {onPick && <ClickPicker onPick={onPick} />}
        {markers.map((w) => (
          <CircleMarker
            key={w.id}
            center={[w.latitude, w.longitude]}
            radius={8}
            pathOptions={{ color: '#047857', fillColor: '#10b981', fillOpacity: 0.8 }}
            eventHandlers={onWellClick ? { click: () => onWellClick(w) } : undefined}
          >
            <Tooltip>{w.name}</Tooltip>
          </CircleMarker>
        ))}
        {selected && (
          <CircleMarker center={[selected.latitude, selected.longitude]} radius={9} pathOptions={{ color: '#1d4ed8', fillColor: '#3b82f6', fillOpacity: 0.9 }}>
            <Tooltip permanent>Ubicación seleccionada</Tooltip>
          </CircleMarker>
        )}
      </MapContainer>
    </div>
  )
}
