import type { Api, Profile, Session, Booking, Item, Notice, Basket, Quote, Personal } from '../types'
import { cars, catalog, branches, pricing, blocked } from './data'
import { estimate, period, problem, overlap, local } from '../lib/rental'
// Deliberately isolated browser demo. Only sandbox booking records and shopping state survive a reload.
const account: Profile = {
  first: 'John',
  last: 'Carter',
  email: 'guest@carvia.example',
  phone: '+1 212 555 0100',
  alerts: true,
  uploads: false,
  documents: [],
}
const testId = 'sample'
const accounts = new Map<string, { profile: Profile; password: string }>([
  [testId, { profile: account, password: 'Drive2026' }],
])
const sessionKey = 'carvia-demo-session'
function active() {
  return sessionStorage.getItem(sessionKey) || localStorage.getItem(sessionKey)
}
function owner() {
  const id = active()
  if (!id) throw Error('Log in to continue.')
  return id
}
function current() {
  const id = owner()
  const user = accounts.get(id)
  if (user) return user
  const restored = {
    profile: { ...account, first: 'Demo', last: 'Customer', email: 'customer@carvia.example' },
    password: crypto.randomUUID(),
  }
  accounts.set(id, restored)
  return restored
}
function session(): Session | null {
  const id = active()
  if (!id) return null
  const { first, last, photo } = current().profile
  return { id, first, last, photo }
}
function signIn(id: string, remember = false) {
  sessionStorage.removeItem(sessionKey)
  localStorage.removeItem(sessionKey)
  ;(remember ? localStorage : sessionStorage).setItem(sessionKey, id)
  return session()!
}
function read<T>(key: string, fallback: T): T {
  const value = localStorage.getItem('carvia-demo-' + owner() + key)
  return value ? JSON.parse(value) : fallback
}
function write(key: string, value: unknown) {
  localStorage.setItem('carvia-demo-' + owner() + key, JSON.stringify(value))
}
function seed(): Booking[] {
  return owner() === testId
    ? [
        {
          ...estimate(cars[2], { ...period(-12, -9), carId: '3', extras: [] }, pricing),
          id: 'DEMO-275649',
          method: 'Card',
          payment: 'Paid',
          status: 'Completed',
          canCancel: false,
          canModify: false,
        },
        {
          ...estimate(cars[3], { ...period(-25, -23), carId: '4', extras: [] }, pricing),
          id: 'DEMO-261908',
          method: 'Cash on Pickup',
          payment: 'Cancelled',
          status: 'Cancelled',
          canCancel: false,
          canModify: false,
        },
      ]
    : []
}
function bookings() {
  const now = local(new Date())
  return read<Booking[]>('bookings', seed()).map((b): Booking => {
    const status =
      b.status === 'Cancelled'
        ? 'Cancelled'
        : b.end <= now
          ? 'Completed'
          : b.start <= now
            ? 'Active'
            : 'Upcoming'
    return { ...b, status, canCancel: status === 'Upcoming', canModify: status === 'Upcoming' }
  })
}
function get(id: string) {
  const b = bookings().find((b) => b.id === id)
  if (!b) throw Error('Reservation not found.')
  return b
}
function vehicle(id: string) {
  const c = cars.find((c) => c.id === id)
  if (!c) throw Error('Vehicle not found.')
  return c
}
type Hold = Pick<Booking, 'id' | 'start' | 'end' | 'carId'>
const ledgerKey = 'carvia-demo-holds'
function holds(): Hold[] {
  return JSON.parse(localStorage.getItem(ledgerKey) || '[]')
}
function record(rows: Booking[], remove?: string) {
  const retained = holds().filter((v) => v.id !== remove && v.end > local(new Date()))
  localStorage.setItem(
    ledgerKey,
    JSON.stringify([
      ...retained,
      ...rows.map(({ id, start, end, carId }) => ({ id, start, end, carId })),
    ]),
  )
}
function fleet(editing?: string) {
  const result = structuredClone(blocked)
  for (const b of holds())
    if (b.id !== editing && result[b.carId]) result[b.carId].push({ start: b.start, end: b.end })
  return result
}
function quote(items: Item[], editing?: string): Quote {
  if (!items.length) throw Error('Your cart is empty.')
  const availability = fleet(editing)
  const lines = items.map((item, i) => {
    const car = vehicle(item.carId)
    const issue = problem(item, availability[item.carId] || [])
    if (car.blocked || issue) throw Error(issue || 'Vehicle unavailable.')
    if (items.slice(0, i).some((t) => item.carId === t.carId && overlap(item, t)))
      throw Error('Overlapping rentals for the same vehicle.')
    if (
      item.extras.some(
        (id) =>
          !pricing.services.some((s) => s.id === id && !s.excludes.some((e) => item.extras.includes(e))),
      )
    )
      throw Error('Review extra services.')
    return estimate(car, item, pricing)
  })
  return {
    lines,
    total: lines.reduce((s, l) => s + l.total, 0),
    revision: JSON.stringify(lines.map((l) => [l.carId, l.start, l.end, l.charges])),
  }
}
function basket() {
  return read<Basket>('basket', { cart: [], favorites: [] })
}
function notices() {
  return read<Notice[]>('notices', [
    {
      id: 'welcome',
      message: 'Welcome to CARVIA. Visit your profile to review your preferences.',
      read: false,
    },
  ])
}
function notify(message: string, id: string) {
  if (current().profile.alerts)
    write('notices', [{ message, id: crypto.randomUUID(), read: false, booking: id }, ...notices()])
}
function find(email: string) {
  return [...accounts.entries()].find(
    ([, v]) => v.profile.email.toLowerCase() === email.trim().toLowerCase(),
  )
}
const resetUntil = Date.now() + 900000
let used = false
export const mock: Api = {
  session: async () => session(),
  login: async (body) => {
    const entry = find(body.email)
    if (!entry || body.password !== entry[1].password) throw Error('Incorrect demo email or password.')
    return signIn(entry[0], body.remember)
  },
  register: async (body) => {
    if (find(body.email)) throw Error('This email is already registered.')
    const id = crypto.randomUUID()
    const info: Personal = { first: body.first, last: body.last, email: body.email, phone: body.phone }
    accounts.set(id, { profile: { ...account, ...info }, password: body.password })
    return signIn(id)
  },
  logout: async () => {
    sessionStorage.removeItem(sessionKey)
    localStorage.removeItem(sessionKey)
  },
  recover: async () => undefined,
  checkToken: async (token) => token === 'sample-reset' && !used && Date.now() < resetUntil,
  reset: async (token, password) => {
    if (!(await mock.checkToken(token))) throw Error('Invalid or expired reset link.')
    accounts.get(testId)!.password = password
    used = true
  },
  catalog: async () => catalog,
  pricing: async () => pricing,
  cars: async () => cars,
  car: async (id) => vehicle(id),
  availability: async () => fleet(),
  branches: async () => branches,
  basket: async () => basket(),
  sync: async (cart) => write('basket', { ...basket(), cart }),
  favorites: async (favorites) => write('basket', { ...basket(), favorites }),
  quote: async (items, id) => quote(items, id),
  reserve: async (order) => {
    owner()
    const method = pricing.methods.find((m) => m.id === order.method && m.enabled)
    if (!method || method.id === 'card' || !order.terms) throw Error('Payment unavailable.')
    const previous = read<{ key: string; rows: Booking[] } | null>('last', null)
    if (previous?.key === order.key) return previous.rows
    const checked = quote(order.items)
    if (checked.revision !== order.revision) throw Error('Price changed. Review your cart.')
    const rows = checked.lines.map((line): Booking => ({
      ...line,
      id: 'DEMO-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
      method: method.name,
      payment: method.id === 'bank' ? 'Pending transfer' : 'Due on pickup',
      status: 'Upcoming',
      canCancel: true,
      canModify: true,
    }))
    record(rows)
    write('bookings', [...rows, ...bookings()])
    write('last', { key: order.key, rows })
    write('basket', { ...read<Basket>('basket', { favorites: [], cart: [] }), cart: [] })
    rows.forEach((b) => notify('Demo reservation created · ' + b.id, b.id))
    return rows
  },
  bookings: async () => bookings(),
  booking: async (id) => get(id),
  cancel: async (id) => {
    if (!get(id).canCancel) throw Error('This booking cannot be cancelled.')
    record([], id)
    write(
      'bookings',
      bookings().map((b) => (b.id === id ? { ...b, status: 'Cancelled', payment: 'Cancelled' } : b)),
    )
    notify('Reservation cancelled · ' + id, id)
  },
  modify: async (id, item, revision) => {
    const b = get(id)
    const q = quote([item], id)
    if (!b.canModify || b.carId !== item.carId || q.revision !== revision)
      throw Error('Change unavailable. Review your reservation.')
    record([{ ...b, ...q.lines[0] }], id)
    write(
      'bookings',
      bookings().map((v) => (v.id === id ? { ...v, ...q.lines[0] } : v)),
    )
    notify('Reservation updated · ' + id, id)
  },
  profile: async () => current().profile,
  update: async (body) => {
    const entry = body.email && find(body.email)
    if (entry && entry[0] !== owner()) throw Error('Email is already in use.')
    current().profile = { ...current().profile, ...body }
  },
  upload: async (file, kind) => {
    if (kind !== 'photo') throw Error('Document upload requires a connected account service.')
    current().profile = { ...current().profile, photo: URL.createObjectURL(file) }
  },
  password: async (currentPassword, password) => {
    if (current().password !== currentPassword) throw Error('Incorrect current password.')
    current().password = password
  },
  revoke: async () => {
    const id = owner()
    localStorage.removeItem(sessionKey)
    sessionStorage.setItem(sessionKey, id)
  },
  notifications: async () => notices(),
  read: async () =>
    write(
      'notices',
      notices().map((n) => ({ ...n, read: true })),
    ),
  contact: async () => undefined,
}
