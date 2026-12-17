import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Pencil, Trash2 } from 'lucide-react'
import { useQuote, useShopping, useCars, usePricing } from '../lib/api'
import { estimate } from '../lib/rental'
import type { Line } from '../types'
import { PriceBreakdown, Total, CarSummary, Dates } from '../components/rental'
import { Title, EmptyState, ErrorState, Dialog, Button, Skeleton } from '../components/ui'
export function CartItem({ line, index, remove }: { line: Line; index: number; remove?: () => void }) {
  return (
    <section className="panel stack">
      <CarSummary car={line.car} />
      <Dates line={line} />
      <PriceBreakdown line={line} />
      {remove && (
        <div className="between">
          <Link to={'/cars/' + line.carId + '/booking?edit=' + index} className="link row">
            <Pencil />
            Edit rental
          </Link>
          <button className="danger row" onClick={remove}>
            <Trash2 />
            Remove
          </button>
        </div>
      )}
    </section>
  )
}
export default function Cart() {
  const { cart, update } = useShopping(),
    [index, set] = useState<number>(),
    quote = useQuote(cart),
    cars = useCars(),
    pricing = usePricing(),
    nav = useNavigate()
  if (!cart.length) return <EmptyState title="Your shopping cart is empty" />
  if (quote.isPending) return <Skeleton />
  return (
    <>
      <Title title="Shopping Cart" sub="Review your rentals and extra services." />
      <div className="split">
        <div className="stack">
          {cart.map((item, i) => {
            const car = cars.data?.find((c) => c.id === item.carId)
            const line =
              quote.data?.lines[i] || (car && pricing.data && estimate(car, item, pricing.data))
            return line ? (
              <CartItem key={i} index={i} line={line} remove={() => set(i)} />
            ) : (
              <Button key={i} onClick={() => set(i)}>
                Remove unavailable rental
              </Button>
            )
          })}
        </div>
        <section className="panel stack sticky-side">
          <h2>Reservation Summary</h2>
          {quote.error && <ErrorState error={quote.error} retry={quote.refetch} />}
          {quote.data && <Total amount={quote.data.total} />}
          <p>Adding a car to your cart does not reserve it.</p>
          <Button
            disabled={!quote.isSuccess || quote.isFetching}
            onClick={async () => {
              const latest = await quote.refetch()
              if (latest.isSuccess) nav('/checkout')
            }}
          >
            Proceed to Checkout
          </Button>
          <Link className="btn outline" to="/cars">
            Explore More Cars
          </Link>
        </section>
      </div>
      {index !== undefined && (
        <Dialog title="Remove this rental?" close={() => set(undefined)}>
          <Button
            className="outline danger"
            disabled={update.isPending}
            onClick={() =>
              update.mutate(
                cart.filter((_, i) => i !== index),
                { onSuccess: () => set(undefined) },
              )
            }
          >
            Confirm removal
          </Button>
        </Dialog>
      )}
    </>
  )
}
