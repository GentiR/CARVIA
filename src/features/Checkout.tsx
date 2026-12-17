import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { Info, LockKeyhole } from 'lucide-react'
import { api, client, demo, useQuote, useSession, usePricing } from '../lib/api'
import { useShop } from '../stores/ui'
import {
  Title,
  RadioGroup,
  Input,
  Checkbox,
  Button,
  Skeleton,
  ErrorState,
  EmptyState,
  LoadingIndicator,
} from '../components/ui'
import { Total } from '../components/rental'
import type { Method } from '../types'
import { CartItem } from './Cart'
function GuestAuthenticationNotice() {
  return (
    <div className="notice stack">
      <div className="row">
        <Info />
        <span>
          You're checking out as a guest. Please log in or create an account to complete your
          reservation.
        </span>
      </div>
      <div className="two">
        <Link className="btn" to="/register?next=/checkout">
          Create Account
        </Link>
        <Link className="btn outline" to="/login?next=/checkout">
          Log In
        </Link>
      </div>
    </div>
  )
}
function PaymentMethodCard({
  method,
  selected,
  choose,
  disabled,
}: {
  method: Method
  selected: boolean
  choose: () => void
  disabled: boolean
}) {
  return (
    <label className="row method">
      <input type="radio" disabled={disabled} name="payment" checked={selected} onChange={choose} />
      <b>{method.name}</b>
      {method.id === 'card' && (
        <span className="brands">
          VISA <i />
        </span>
      )}
    </label>
  )
}
function SecurePaymentForm() {
  return (
    <div className="stack">
      <h3>Card Details</h3>
      <div className="notice row">
        <LockKeyhole />
        Development preview only. Card entry is disabled until secure hosted fields are connected.
      </div>
      <div className="two">
        <Input label="Cardholder Name" disabled placeholder="Name on card" />
        <Input label="Card Number" disabled placeholder="•••• •••• •••• ••••" />
        <Input label="Expiry Date" placeholder="MM / YY" disabled />
        <Input label="CVV / CVC" disabled placeholder="•••" />
      </div>
    </div>
  )
}
export default function Checkout() {
  const { data: user } = useSession(),
    { cart, method, set } = useShop(),
    pricing = usePricing(),
    quote = useQuote(cart)
  const nav = useNavigate(),
    [agreement, agree] = useState(''),
    lock = useRef(false),
    key = useRef('')
  const selected = pricing.data?.methods.find((m) => m.id === method) || pricing.data?.methods[0]
  const revision = quote.data?.revision
  const valid = !!(
    user &&
    cart.length &&
    quote.isSuccess &&
    revision &&
    agreement === revision &&
    selected?.enabled &&
    selected.id !== 'card' &&
    !quote.isFetching
  )
  const submit = useMutation({
    mutationFn: async () => {
      if (!valid || !selected || !revision || (await api.session())?.id !== user?.id)
        throw Error('Please log in and review your reservation.')
      const latest = await quote.refetch()
      if (
        !latest.isSuccess ||
        latest.data.revision !== revision ||
        latest.data.total !== quote.data?.total
      ) {
        agree('')
        throw Error('Availability or pricing has changed. Review your cart and accept the new total.')
      }
      key.current ||= crypto.randomUUID()
      const confirmed = await api.reserve({
        items: cart,
        revision,
        method: selected.id,
        terms: true,
        key: key.current,
      })
      if (!confirmed.length) throw Error('No reservation returned. Please check My Bookings.')
      return confirmed
    },
    onSuccess: (rows) => {
      set({ cart: [], method: '' })
      client.invalidateQueries({ queryKey: ['bookings'] })
      client.invalidateQueries({ queryKey: ['fleet'] })
      client.invalidateQueries({ queryKey: ['notices'] })
      nav('/booking-confirmation/' + rows[0].id, {
        replace: true,
        state: { ids: rows.map((r) => r.id) },
      })
    },
    onSettled: () => {
      lock.current = false
    },
  })
  if (!cart.length) return <EmptyState title="Your shopping cart is empty" />
  if (pricing.error) return <ErrorState error={pricing.error} retry={pricing.refetch} />
  if (quote.isPending || pricing.isPending) return <Skeleton />
  if (quote.error)
    return (
      <div className="stack">
        <ErrorState error={quote.error} retry={quote.refetch} />
        <Link className="link" to="/cart">
          Review cart
        </Link>
      </div>
    )
  return (
    <>
      <Title title="Checkout & Payment" sub="Complete your reservation and payment." />
      <div className="split checkout">
        <div className="stack">
          <div className="between">
            <h2>Reservation Summary</h2>
            <Link className="link" to="/cart">
              Edit cart
            </Link>
          </div>
          {quote.data.lines.map((line, i) => (
            <CartItem key={i} line={line} index={i} />
          ))}
          {cart.length > 1 && <Total amount={quote.data.total} />}
        </div>
        <div className="stack">
          {!user && <GuestAuthenticationNotice />}
          {demo && <div className="notice">Demo checkout · No real reservations or charges.</div>}
          <RadioGroup title="Payment Method">
            {pricing.data.methods.map((m) => (
              <PaymentMethodCard
                disabled={submit.isPending}
                key={m.id}
                method={m}
                selected={m === selected}
                choose={() => {
                  set({ method: m.id })
                  key.current = ''
                }}
              />
            ))}
            {selected?.id === 'card' ? (
              <SecurePaymentForm />
            ) : (
              <p>{selected?.instructions || 'This method is unavailable.'}</p>
            )}
            {selected && !selected.enabled && selected.id !== 'card' && (
              <p role="alert">This payment method is currently unavailable.</p>
            )}
            {selected?.id === 'bank' && <b>Payment status · Pending transfer</b>}
          </RadioGroup>
          {agreement && agreement !== revision && (
            <p role="alert">Pricing changed. Review the new total before confirming.</p>
          )}
          <Checkbox
            disabled={submit.isPending}
            checked={agreement === revision}
            onChange={(e) => agree(e.target.checked ? revision || '' : '')}
          >
            I accept the rental terms, dates and total shown.
          </Checkbox>
          {submit.error && <ErrorState error={submit.error} />}
          <Button
            disabled={!valid || submit.isPending}
            onClick={() => {
              if (valid && !lock.current) {
                lock.current = true
                submit.mutate()
              }
            }}
          >
            {submit.isPending ? (
              <LoadingIndicator />
            ) : submit.error ? (
              'Retry reservation'
            ) : !user || selected?.id === 'card' ? (
              'Confirm Payment'
            ) : selected?.id === 'cash' ? (
              'Confirm Reservation'
            ) : (
              'Reserve with Bank Transfer'
            )}
          </Button>
        </div>
      </div>
    </>
  )
}
