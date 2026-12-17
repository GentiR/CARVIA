import { useState } from 'react'
import { useNavigate, useParams, useSearchParams, Navigate, useLocation } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ShoppingCart } from 'lucide-react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { api, client, demo, useShopping, useCar, useFleet, usePricing, useSession } from '../lib/api'
import {
  availablePeriod,
  day,
  estimate,
  local,
  money,
  nameOf,
  problem,
  overlap,
  dateTime,
  sameItem,
} from '../lib/rental'
import type { Car, Service, Item, Pricing, Period, Quote } from '../types'
import { Title, Input, Button, ErrorState, Dialog, Skeleton, EmptyState } from '../components/ui'
import { Rate } from './vehicles/Cards'
import { PriceBreakdown } from '../components/rental'
import { useUI } from '../stores/ui'
function DateTimePicker({
  label,
  value,
  min,
  set,
}: {
  label: string
  value: string
  min: string
  set: (s: string) => void
}) {
  return (
    <div>
      <div className="two">
        <Input
          label={label + ' date'}
          type="date"
          value={value.split('T')[0]}
          min={min}
          onChange={(e) => set(e.target.value + 'T' + value.split('T')[1])}
        />
        <Input
          label={label + ' time'}
          type="time"
          value={value.split('T')[1]}
          onChange={(e) => set(value.split('T')[0] + 'T' + e.target.value)}
        />
      </div>
    </div>
  )
}
function AvailabilityCalendar({
  item,
  taken,
  change,
}: {
  item: Item
  taken: Period[]
  change: (i: Item) => void
}) {
  const [month, set] = useState(() => new Date(item.start.slice(0, 7) + '-01T12:00'))
  const [pickingEnd, next] = useState(false)
  const move = (n: number) => new Date(month.getFullYear(), month.getMonth() + n, 1, 12)
  const total = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  return (
    <section className="panel stack">
      <h2>Availability</h2>
      <div className="between">
        <button
          className="icon"
          disabled={local(month).slice(0, 7) <= day().slice(0, 7)}
          aria-label="Previous month"
          onClick={() => set(move(-1))}
        >
          <ChevronLeft />
        </button>
        <b>{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</b>
        <button className="icon" aria-label="Next month" onClick={() => set(move(1))}>
          <ChevronRight />
        </button>
      </div>
      <div className="calendar">
        {'SMTWTFS'.split('').map((d, i) => (
          <b key={i}>{d}</b>
        ))}
        {Array.from({ length: month.getDay() }, (_, i) => (
          <i key={'pad' + i} />
        ))}
        {Array.from({ length: total }, (_, i) => {
          const date = local(month).slice(0, 8) + String(i + 1).padStart(2, '0')
          const start = item.start.slice(0, 10),
            end = item.end.slice(0, 10)
          const booked = taken.some((t) => overlap({ start: date + 'T00:00', end: date + 'T23:59' }, t))
          const full = taken.some((t) => t.start <= date + 'T00:00' && t.end >= date + 'T23:59')
          return (
            <button
              key={date}
              disabled={date < day() || full}
              aria-label={date + (booked ? ' booked' : '')}
              className={booked ? 'booked' : ''}
              aria-pressed={date >= start && date <= end}
              onClick={() => {
                if (pickingEnd && date >= start) {
                  change({ ...item, end: date + 'T' + (item.end.split('T')[1] || '10:00') })
                  next(false)
                } else {
                  change({ ...item, start: date + 'T' + (item.start.split('T')[1] || '10:00') })
                  next(true)
                }
              }}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
      <p>Select {pickingEnd ? 'return' : 'pickup'} date. Striped days have bookings.</p>
      {taken.map((t) => (
        <small key={t.start}>
          Booked · {dateTime(t.start)} – {dateTime(t.end)}
        </small>
      ))}
    </section>
  )
}
function ExtraServiceCard({
  service: s,
  checked,
  select,
}: {
  service: Service
  checked: boolean
  select: () => void
}) {
  return (
    <label className="row service">
      <input type="checkbox" checked={checked} onChange={select} />
      <span className="grow">
        <b>{s.name}</b>
        <small>{s.description}</small>
      </span>
      <b>{money(s.price)}</b>
    </label>
  )
}
export default function Booking() {
  const { state } = useLocation()
  const requested: Period | undefined =
    typeof state?.dates?.start === 'string' && typeof state.dates.end === 'string'
      ? { start: state.dates.start, end: state.dates.end }
      : undefined
  const { carId = '' } = useParams(),
    [params] = useSearchParams(),
    id = params.get('modify'),
    edit = params.get('edit')
  const { data: user } = useSession()
  const index = id || edit === null ? -1 : Number(edit)
  const car = useCar(carId),
    pricing = usePricing(),
    fleet = useFleet(),
    { cart } = useShopping()
  const booking = useQuery({
    queryKey: ['booking', id],
    queryFn: () => api.booking(id!),
    enabled: !!id && !!user,
  })
  if (id && !user)
    return (
      <Navigate to={'/login?next=' + encodeURIComponent(location.pathname + location.search)} replace />
    )
  const failure = [car, pricing, fleet, booking].find((q) => q.error)
  if (failure?.error) return <ErrorState error={failure.error} retry={failure.refetch} />
  if (!car.data || !pricing.data || !fleet.data || (id && !booking.data)) return <Skeleton />
  const current = id ? booking.data : cart[index]
  if (
    car.data.blocked ||
    (id && !booking.data?.canModify) ||
    ((id || edit !== null) && current?.carId !== carId)
  )
    return <EmptyState title="This reservation is unavailable" />
  const taken = [
    ...(fleet.data[carId] || []).filter(
      (t) => !booking.data || t.start !== booking.data.start || t.end !== booking.data.end,
    ),
    ...cart.filter((t, i) => i !== index && t.carId === carId),
  ]
  const initial = current
    ? { carId, start: current.start, end: current.end, extras: current.extras }
    : { carId, extras: [], ...(requested || availablePeriod(taken)) }
  return (
    <Configure
      key={carId + params}
      initial={initial}
      taken={taken}
      car={car.data}
      pricing={pricing.data}
      id={id}
      index={index}
    />
  )
}
function Configure({
  initial,
  taken,
  car,
  pricing,
  id,
  index,
}: {
  initial: Item
  taken: Period[]
  car: Car
  pricing: Pricing
  id: string | null
  index: number
}) {
  const [item, updateItem] = useState(initial),
    [confirm, ask] = useState(false)
  const [revised, review] = useState<Quote>()
  function set(value: Item) {
    review(undefined)
    updateItem(value)
  }
  const { cart, update } = useShopping(),
    nav = useNavigate()
  const estimateLine = revised?.lines[0] || estimate(car, item, pricing)
  const issue = problem(item, taken)
  const save = useMutation({
    mutationFn: async () => {
      const invalid = problem(item, taken)
      if (invalid) throw Error(invalid)
      const quote = await api.quote([item], id || undefined)
      if (quote.total !== estimateLine.total || quote.lines[0]?.days !== estimateLine.days) {
        review(quote)
        ask(false)
        return
      }
      if (id) {
        await api.modify(id, item, quote.revision)
        await client.invalidateQueries()
        nav('/my-bookings/' + id)
        return
      }
      if (cart.some((c, i) => i !== index && sameItem(c, item)))
        throw Error('This rental is already in your cart.')
      await update.mutateAsync(
        index < 0 ? [...cart, item] : cart.map((v, i) => (index === i ? item : v)),
      )
      nav('/cart')
    },
    onError: (e) => {
      ask(false)
      useUI.getState().toast(e.message)
    },
  })
  return (
    <>
      <Title
        title={id ? 'Modify Booking' : index < 0 ? 'Book Your Car' : 'Edit Rental'}
        sub="Select your rental dates and extra services."
      />
      <div className="split">
        <div className="stack">
          <section className="panel stack">
            <h2>Rental Date &amp; Time</h2>
            <DateTimePicker
              label="Pickup"
              min={day()}
              value={item.start}
              set={(start) => set({ ...item, start })}
            />
            <DateTimePicker
              label="Return"
              min={item.start.split('T')[0]}
              value={item.end}
              set={(end) => set({ ...item, end })}
            />
            {issue ? (
              <div className="error" role="alert">
                {issue}
              </div>
            ) : (
              <p>
                Rental duration ·{' '}
                <b className="link">
                  {estimateLine.days} {estimateLine.days === 1 ? 'day' : 'days'}
                </b>
              </p>
            )}
          </section>
          <section className="stack">
            <h2>Extra Services</h2>
            {pricing.services.map((s) => (
              <ExtraServiceCard
                key={s.id}
                service={s}
                checked={item.extras.includes(s.id)}
                select={() =>
                  set({
                    ...item,
                    extras: item.extras.includes(s.id)
                      ? item.extras.filter((x) => x !== s.id)
                      : [
                          ...item.extras.filter(
                            (x) =>
                              !s.excludes.includes(x) &&
                              !pricing.services.find((v) => v.id === x)?.excludes.includes(s.id),
                          ),
                          s.id,
                        ],
                  })
                }
              />
            ))}
          </section>
          <AvailabilityCalendar item={item} change={set} taken={taken} />
        </div>
        <div className="stack sticky-side">
          <section className="panel stack">
            <img className="booking-photo" alt={nameOf(car)} src={car.images[0]} />
            <h2>{nameOf(car)}</h2>
            <p>
              {car.year} • {car.type} • {car.transmission} • {car.seats} seats
            </p>
            <Rate car={car} />
          </section>
          <section className="panel stack">
            {revised && (
              <p role="alert" className="notice">
                Pricing changed. Review the updated total and confirm to continue.
              </p>
            )}
            <PriceBreakdown line={estimateLine} />
            <small className="muted">
              {demo ? 'Demo only. ' : ''}Estimated price. Availability is checked again at checkout.
            </small>
            {save.error && <ErrorState error={save.error} />}
            <Button
              disabled={!!issue || save.isPending}
              onClick={() => (id ? ask(true) : save.mutate())}
            >
              <ShoppingCart />
              {revised
                ? 'Accept updated total'
                : id
                  ? 'Update Booking'
                  : index < 0
                    ? 'Add to Cart'
                    : 'Save Changes'}
            </Button>
          </section>
        </div>
      </div>
      {confirm && (
        <Dialog title="Confirm booking changes?" close={() => ask(false)}>
          <p>Replace the rental dates and services for {id}?</p>
          <Button className="mt-4" disabled={save.isPending} onClick={() => save.mutate()}>
            Confirm changes
          </Button>
        </Dialog>
      )}
    </>
  )
}
