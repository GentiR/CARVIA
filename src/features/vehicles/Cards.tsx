import { Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useFleet, useShopping } from '../../lib/api'
import type { Car, Period } from '../../types'
import { local, money, nameOf } from '../../lib/rental'
export function Favorite({ car }: { car: Car }) {
  const { favorites, favorite } = useShopping()
  const liked = favorites.includes(car.id)
  return (
    <button
      className="heart"
      aria-label={(liked ? 'Remove from favorites: ' : 'Add to favorites: ') + nameOf(car)}
      aria-pressed={liked}
      onClick={() => favorite.mutate(car.id)}
    >
      <Heart fill={liked ? 'currentColor' : 'none'} />
    </button>
  )
}
export function AvailabilityBadge({ car }: { car: Car }) {
  const { data } = useFleet()
  const now = local(new Date())
  const booking = data?.[car.id]?.find((t) => t.start <= now && t.end > now)
  return (
    <div className="badges">
      {car.isNew && <span className="new">New</span>}
      <span className={car.blocked || booking ? 'busy' : ''}>
        {car.blocked ||
          (booking
            ? 'Booked till ' +
              new Date(booking.end).toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })
            : 'Available')}
      </span>
    </div>
  )
}
export function Rate({ car }: { car: Car }) {
  return (
    <div className="rate">
      <strong>{money(car.rate)}</strong> / {car.unit}
    </div>
  )
}
export function VehicleCard({ car, dates }: { car: Car; dates?: Period }) {
  return (
    <article className="card vehicle">
      <AvailabilityBadge car={car} />
      <Favorite car={car} />
      <Link state={{ dates }} to={'/cars/' + car.id}>
        <div className="vehicle-photo">
          <img src={car.images[0]} alt={nameOf(car)} />
        </div>
        <div className="vehicle-info">
          <div>
            {car.logo && <img className="h-5" src={car.logo} alt="" />}
            <h3>{nameOf(car)}</h3>
            <p>
              {car.type} <span>•</span> {car.year}
            </p>
          </div>
          <Rate car={car} />
        </div>
      </Link>
    </article>
  )
}
export function VehicleGrid({
  cars,
  list = false,
  dates,
}: {
  cars: Car[]
  list?: boolean
  dates?: Period
}) {
  return (
    <div className={'vehicles ' + (list ? 'list' : '')}>
      {cars.map((car) => (
        <VehicleCard car={car} dates={dates} key={car.id} />
      ))}
    </div>
  )
}
