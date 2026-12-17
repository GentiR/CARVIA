import { CalendarDays } from 'lucide-react'
import type { Line, Car } from '../types'
import { money, nameOf, dateTime } from '../lib/rental'
export function CarSummary({ car }: { car: Car }) {
  return (
    <div className="row summary">
      <img src={car.images[0]} alt={nameOf(car)} />
      <div>
        <h3>{nameOf(car)}</h3>
        <p>
          {car.type} • {car.year} • {car.transmission}
        </p>
      </div>
    </div>
  )
}
export function PriceBreakdown({ line }: { line: Line }) {
  return (
    <div className="stack breakdown">
      <h3>Price Breakdown</h3>
      {line.charges.map((c) => (
        <div className="between" key={c.name}>
          <span>{c.name}</span>
          <b>{money(c.price)}</b>
        </div>
      ))}
      <Total amount={line.total} />
    </div>
  )
}
export function Total({ amount }: { amount: number }) {
  return (
    <div className="total between">
      <b>Total</b>
      <strong>{money(amount)}</strong>
    </div>
  )
}
export function Dates({ line }: { line: Line }) {
  return (
    <div className="stack">
      <div className="row">
        <CalendarDays />
        {dateTime(line.start)} – {dateTime(line.end)}
      </div>
      <div className="between">
        Rental duration
        <b>
          {line.days} {line.days === 1 ? 'day' : 'days'}
        </b>
      </div>
    </div>
  )
}
