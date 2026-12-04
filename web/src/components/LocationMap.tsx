import 'leaflet/dist/leaflet.css'
import { CircleMarker, MapContainer, TileLayer } from 'react-leaflet'
import styles from './LocationMap.module.css'

export default function LocationMap({ lat, lng, color = '#FFFFFF' }: { lat: number; lng: number; color?: string }) {
  return (
    <div className={styles.map}>
      <MapContainer
        key={`${lat},${lng}`}
        center={[lat, lng]}
        zoom={16}
        scrollWheelZoom={false}
        zoomControl={false}
        attributionControl={false}
        className={styles.leaflet}
      >
        <TileLayer className={styles.tiles} url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
        <CircleMarker
          center={[lat, lng]}
          radius={9}
          pathOptions={{ color, weight: 8, opacity: 0.3, fillColor: color, fillOpacity: 1 }}
          interactive={false}
        />
      </MapContainer>
      <span className={styles.osm}>© OSM</span>
    </div>
  )
}
