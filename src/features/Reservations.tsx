import { useState } from 'react'
import { Link, useLocation, useParams, useNavigate } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { api, client, demo } from '../lib/api'
import { Title, Button, Dialog, Tabs, EmptyState, Skeleton, ErrorState } from '../components/ui'
import { PriceBreakdown, CarSummary, Dates } from '../components/rental'
import type { Booking } from '../types'
import { dateTime, money, nameOf } from '../lib/rental'
export function BookingStatusBadge({ status }: { status: Booking['status'] }) {
  return <span className={'badge ' + status}>{status}</span>
}
export function PaymentStatusBadge({ status }: { status: Booking['payment'] }) {
  return (
    <span className={'badge ' + (status === 'Paid' || status === 'Cancelled' ? status : 'pending')}>
      {status}
    </span>
  )
}
function ReservationCard({ b }: { b: Booking }) {
  return (
    <Link className="panel between reservation" to={'/my-bookings/' + b.id}>
      <img src={b.car.images[0]} alt={nameOf(b.car)} />
      <div className="grow">
        <h3>{b.id}</h3>
        <b>{nameOf(b.car)}</b>
        <p>
          {dateTime(b.start)} – {dateTime(b.end)} · {b.days} {b.days === 1 ? 'day' : 'days'}
        </p>
      </div>
      <div className="stack items-end">
        <BookingStatusBadge status={b.status} />
        <PaymentStatusBadge status={b.payment} />
        <strong>{money(b.total)}</strong>
      </div>
      <ChevronRight aria-label="View Details" />
    </Link>
  )
}
function MyBookings() {
  const q = useQuery({ queryKey: ['bookings'], queryFn: api.bookings }),
    [tab, set] = useState('All Bookings')
  const rows = q.data?.filter((b) => tab === 'All Bookings' || b.status === tab)
  return (
    <>
      <Title title="My Bookings" sub="Manage your current and past reservations." />
      <div className="stack">
        <Tabs
          active={tab}
          select={set}
          options={['All Bookings', 'Upcoming', 'Active', 'Completed', 'Cancelled']}
        />
        {q.isPending ? (
          <Skeleton />
        ) : q.error ? (
          <ErrorState error={q.error} retry={q.refetch} />
        ) : rows?.length ? (
          rows.map((b) => <ReservationCard b={b} key={b.id} />)
        ) : (
          <EmptyState title="No bookings in this category" />
        )}
      </div>
    </>
  )
}
function BookingDetails({ id, confirmation }: { id: string; confirmation: boolean }) {
  const [ask, set] = useState(false)
  const { state } = useLocation(),
    nav = useNavigate()
  const q = useQuery({ queryKey: ['booking', id], queryFn: () => api.booking(id) })
  const cancel = useMutation({
    mutationFn: () => api.cancel(id),
    onSuccess: async () => {
      await client.invalidateQueries()
      set(false)
    },
  })
  if (q.isPending) return <Skeleton />
  if (q.error) return <ErrorState error={q.error} retry={q.refetch} />
  const b = q.data
  if (confirmation && b.status === 'Cancelled')
    return (
      <EmptyState title="This booking was cancelled">
        <Button onClick={() => nav('/my-bookings')}>My Bookings</Button>
      </EmptyState>
    )
  const message =
    b.payment === 'Paid'
      ? 'Your payment has been received.'
      : b.payment === 'Awaiting approval'
        ? 'Your reservation is awaiting approval.'
        : b.payment === 'Pending transfer'
          ? 'Your reservation is awaiting bank transfer.'
          : 'Payment is due when you collect the vehicle.'
  return (
    <div className="stack">
      {confirmation ? (
        <div className="confirmation">
          <Check />
          <h1>{b.payment === 'Awaiting approval' ? 'Reservation submitted' : 'Booking Confirmed!'}</h1>
          <p>
            {demo ? 'Demo reservation only. ' : ''}
            {message}
          </p>
        </div>
      ) : (
        <div className="row">
          <Link className="row muted" to="/my-bookings">
            <ChevronLeft />
            My Bookings
          </Link>{' '}
          / <b>{id}</b>
        </div>
      )}
      <div className="split">
        <div className="panel stack">
          <CarSummary car={b.car} />
          <div className="between">
            Reservation number<b>{b.id}</b>
          </div>
          <div className="between">
            Status
            <BookingStatusBadge status={b.status} />
          </div>
          <Dates line={b} />
          <div className="between">
            {b.method}
            <PaymentStatusBadge status={b.payment} />
          </div>
          {b.invoice && (
            <a href={b.invoice} download className="link">
              Download invoice
            </a>
          )}
        </div>
        <div className="panel stack">
          <PriceBreakdown line={b} />
          {confirmation ? (
            <>
              <Link className="btn" to={'/my-bookings/' + id}>
                View Booking Details
              </Link>
              <Link className="btn outline" to="/cars">
                Explore More Cars
              </Link>
            </>
          ) : (
            <>
              {b.canModify && (
                <Link className="btn outline" to={'/cars/' + b.carId + '/booking?modify=' + id}>
                  Modify Booking
                </Link>
              )}
              {b.canCancel && (
                <Button className="outline danger" onClick={() => set(true)}>
                  Cancel Booking
                </Button>
              )}
            </>
          )}
        </div>
      </div>
      {confirmation &&
        Array.isArray(state?.ids) &&
        state.ids
          .filter((v: string) => v !== id)
          .map((v: string) => (
            <Link key={v} className="panel link" to={'/booking-confirmation/' + v}>
              View additional reservation · {v}
            </Link>
          ))}
      {ask && (
        <Dialog title="Cancel this booking?" close={() => set(false)}>
          <div className="stack">
            <p>Your reservation for {nameOf(b.car)} will be cancelled.</p>
            {cancel.error && <ErrorState error={cancel.error} />}
            <Button
              className="outline danger"
              disabled={cancel.isPending}
              onClick={() => cancel.mutate()}
            >
              Confirm cancellation
            </Button>
            <Button onClick={() => set(false)}>Keep booking</Button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
export default function Reservations() {
  const { bookingId } = useParams(),
    { pathname } = useLocation()
  return bookingId ? (
    <BookingDetails
      key={bookingId}
      id={bookingId}
      confirmation={pathname.startsWith('/booking-confirmation/')}
    />
  ) : (
    <MyBookings />
  )
}
