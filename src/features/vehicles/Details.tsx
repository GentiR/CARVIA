import { useState } from 'react'
import { useParams, Link, useLocation } from 'react-router-dom'
import { Check, ChevronLeft, ChevronRight, Fuel, Users, Gauge, Settings2 } from 'lucide-react'
import { useCar, useCars } from '../../lib/api'
import { nameOf } from '../../lib/rental'
import { ErrorState, Skeleton, Tabs } from '../../components/ui'
import { Rate, AvailabilityBadge, Favorite, VehicleGrid } from './Cards'
import type { Car } from '../../types'
function VehicleGallery({ car }: { car: Car }) {
  const [n, set] = useState(0)
  const count = car.images.length
  return (
    <div>
      <div className="gallery card">
        <img src={car.images[n]} alt={nameOf(car) + ' view ' + (n + 1)} />
        <button
          aria-label="Previous image"
          className="icon"
          onClick={() => set((n + count - 1) % count)}
        >
          <ChevronLeft />
        </button>
        <button aria-label="Next image" className="icon" onClick={() => set((n + 1) % count)}>
          <ChevronRight />
        </button>
        <span>
          {n + 1} / {count}
        </span>
      </div>
      <div className="row thumbs">
        {car.images.map((src, i) => (
          <button key={src} onClick={() => set(i)} aria-pressed={i === n}>
            <img src={src} alt={'Show angle ' + (i + 1)} />
          </button>
        ))}
      </div>
    </div>
  )
}
export default function Details() {
  const { carId } = useParams()
  const { state } = useLocation()
  const { data: c, error, refetch } = useCar(carId!)
  const cars = useCars()
  const [tab, set] = useState('Overview')
  if (error) return <ErrorState error={error} retry={refetch} />
  if (!c) return <Skeleton />
  const features = (
    <ul className="stack">
      {c.features.map((t) => (
        <li key={t} className="row">
          <Check className="link" />
          {t}
        </li>
      ))}
    </ul>
  )
  return (
    <div className="stack details">
      <div className="row">
        <Link className="row muted" to="/cars">
          <ChevronLeft /> Explore Cars
        </Link>{' '}
        / <b>{nameOf(c)}</b>
      </div>
      <div className="split">
        <VehicleGallery key={c.id} car={c} />
        <div className="stack">
          <AvailabilityBadge car={c} />
          <h1>{nameOf(c)}</h1>
          <p>
            {c.type} • {c.year}
          </p>
          <Rate car={c} />
          <div className="two specs">
            <span className="row">
              <Gauge />
              {c.hp} HP
            </span>
            <span className="row">
              <Settings2 />
              {c.transmission}
            </span>
            <span className="row">
              <Fuel />
              {c.fuel}
            </span>
            <span className="row">
              <Users />
              {c.seats} seats
            </span>
          </div>
          <h3>Key Features</h3>
          {features}
          <div className="row">
            <Favorite car={c} />
            {!c.blocked ? (
              <Link state={state} className="btn grow" to={'/cars/' + c.id + '/booking'}>
                Book This Car
              </Link>
            ) : (
              <p>{c.blocked}</p>
            )}
          </div>
        </div>
      </div>
      <Tabs options={['Overview', 'Specifications', 'Features']} active={tab} select={set} />
      <section className="panel stack">
        {tab === 'Overview' ? (
          <>
            <h3>Description</h3>
            <p>{c.description}</p>
          </>
        ) : tab === 'Features' ? (
          features
        ) : (
          <div className="two">
            {[
              c.engine,
              c.hp + ' HP',
              c.fuel,
              c.transmission,
              c.seats + ' seats',
              c.doors + ' doors',
              c.type,
              c.bags + ' bags',
            ].map((t) => (
              <b key={t}>{t}</b>
            ))}
          </div>
        )}
      </section>
      <h2>Similar vehicles</h2>
      <VehicleGrid
        cars={(cars.data || [])
          .filter((v) => v.id !== c.id)
          .sort((a, b) => Number(b.type === c.type) - Number(a.type === c.type))
          .slice(0, 3)}
      />
    </div>
  )
}
