import type { Car, Period, Item, Pricing, Line } from '../types'
export const nameOf = (car: Car) => car.brand + ' ' + car.model
export const money = (v: number) =>
  v.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
export const local = (date: Date) =>
  new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
export function day(offset = 0) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return local(date).slice(0, 10)
}
export const period = (from: number, to: number) => ({
  start: day(from) + 'T10:00',
  end: day(to) + 'T10:00',
})
export const dateTime = (date: string) =>
  new Date(date).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
export const duration = (p: Period) =>
  Math.max(0, Math.ceil((Date.parse(p.end) - Date.parse(p.start)) / 86400000)) || 0
export const overlap = (a: Period, b: Period) => a.start < b.end && a.end > b.start
export function problem(p: Period, taken: Period[]) {
  if (!Number.isFinite(Date.parse(p.start) + Date.parse(p.end))) return 'Select both dates and times.'
  if (Date.parse(p.start) < Date.now()) return 'Pickup cannot be in the past.'
  if (p.start >= p.end) return 'Return must be after pickup.'
  if (taken.some((t) => overlap(p, t)))
    return 'This period overlaps an existing reservation. Choose different dates.'
  return ''
}
export function availablePeriod(taken: Period[]) {
  let start = 1
  while (taken.some((t) => overlap(period(start, start + 3), t)) && start < 730) start++
  return period(start, start + 3)
}
export const sameItem = (a: Item, b: Item) =>
  a.carId === b.carId &&
  a.start === b.start &&
  a.end === b.end &&
  [...a.extras].sort().join() === [...b.extras].sort().join()
export function mergeItems(a: Item[], b: Item[]) {
  return [...a, ...b].filter((x, i, list) => list.findIndex((y) => sameItem(x, y)) === i)
}
export function estimate(car: Car, item: Item, pricing: Pricing): Line {
  const days = duration(item)
  const charges = [
    { name: 'Car rental (' + days + (days === 1 ? ' day' : ' days') + ')', price: days * car.rate },
    ...pricing.services
      .filter((s) => item.extras.includes(s.id))
      .map(({ name, price }) => ({ name, price })),
    ...pricing.fees,
  ]
  return { ...item, car, days, charges, total: charges.reduce((sum, c) => sum + c.price, 0) }
}
