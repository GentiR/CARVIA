import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'
import { divIcon, latLngBounds } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapPin, Clock, Navigation } from 'lucide-react'
import { api } from '../lib/api'
import { Title, ErrorState, Skeleton, EmptyState } from '../components/ui'
import type { Branch } from '../types'
function DirectionsButtons({ branch: b }: { branch: Branch }) {
  const to = b.lat + ',' + b.lng
  return (
    <>
      <a
        className="btn outline"
        target="_blank"
        rel="noopener noreferrer"
        href={'https://www.google.com/maps/dir/?api=1&destination=' + to}
      >
        <Navigation />
        Open in Google Maps
      </a>
      <a
        className="btn outline"
        target="_blank"
        rel="noopener noreferrer"
        href={'https://maps.apple.com/?daddr=' + to + '&dirflg=d'}
      >
        <MapPin />
        Open in Apple Maps
      </a>
    </>
  )
}
function LocationCard({
  branch: b,
  select,
  active,
}: {
  branch: Branch
  select: () => void
  active: boolean
}) {
  return (
    <button className="card branch" aria-pressed={active} onClick={select}>
      <img src={b.photo} alt="" />
      <strong>{b.name}</strong>
      <p>{b.address}</p>
    </button>
  )
}
function Bounds({ branches, selected }: { branches: Branch[]; selected: Branch }) {
  const map = useMap()
  useEffect(() => {
    const fit = () =>
      map.fitBounds(latLngBounds(branches.map((b) => [b.lat, b.lng])), {
        padding: [45, 50],
        maxZoom: 14,
      })
    fit()
    map.on('resize', fit)
    return () => {
      map.off('resize', fit)
    }
  }, [map, branches])
  useEffect(() => {
    map.panInside([selected.lat, selected.lng], { padding: [40, 50] })
  }, [map, selected])
  return null
}
function LocationMap({
  branches,
  active,
  choose,
}: {
  branches: Branch[]
  active: Branch
  choose: (b: Branch) => void
}) {
  return (
    <MapContainer className="map" center={[active.lat, active.lng]} zoom={11} scrollWheelZoom={false}>
      <TileLayer
        url={import.meta.env.VITE_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <Bounds branches={branches} selected={active} />
      {branches.map((b) => (
        <Marker
          title={b.name}
          key={b.id}
          position={[b.lat, b.lng]}
          eventHandlers={{ click: () => choose(b) }}
          icon={divIcon({
            className: 'marker ' + (b.id === active.id ? 'selected' : ''),
            iconAnchor: [16, 34],
            iconSize: [32, 32],
          })}
        />
      ))}
    </MapContainer>
  )
}
export default function Locations() {
  const { data, error, refetch } = useQuery({ queryKey: ['branches'], queryFn: api.branches })
  const [picked, set] = useState<Branch>()
  if (error) return <ErrorState error={error} retry={refetch} />
  if (!data) return <Skeleton />
  const b = picked || data[0]
  if (!b) return <EmptyState title="No branches available" />
  return (
    <>
      <Title title="Our Locations" sub="Find our rental offices and get directions easily." />
      <div className="locations">
        <LocationMap branches={data} active={b} choose={set} />
        <div className="panel stack" aria-live="polite">
          <img className="branch-photo" src={b.photo} alt={b.name} />
          <h2>{b.name}</h2>
          <p className="row">
            <MapPin />
            {b.address}
          </p>
          <p className="row">
            <Clock />
            {b.hours}
          </p>
          <DirectionsButtons branch={b} />
        </div>
      </div>
      <div className="branches">
        {data.map((v) => (
          <LocationCard key={v.id} branch={v} active={b.id === v.id} select={() => set(v)} />
        ))}
      </div>
    </>
  )
}
