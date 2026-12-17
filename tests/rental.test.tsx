import { describe, it, expect, afterEach } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { estimate, period, mergeItems, overlap, problem, duration } from '../src/lib/rental'
import { signup, safeNext } from '../src/lib/validation'
import { PriceBreakdown } from '../src/components/rental'
import { Input, Tabs } from '../src/components/ui'
import { cars, pricing } from '../src/mocks/data'
import { mock } from '../src/mocks/api'
afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
})
const item = { ...period(1, 4), carId: '1', extras: ['green', 'europe'] }
describe('rental rules', () => {
  it('rejects past, inverted, missing and unavailable periods', () => {
    for (const p of [period(-1, 2), period(2, 1), period(1, 1), { start: '', end: item.end }, item])
      expect(problem(p, [period(2, 3)])).toBeTruthy()
    expect(problem(item, [])).toBe('')
  })
  it('allows back-to-back rentals', () => expect(overlap(item, period(4, 5))).toBe(false))
  it('rounds a partial day up', () =>
    expect(duration({ ...item, end: item.end.slice(0, 11) + '10:01' })).toBe(4))
  it('merges equivalent selections only once', () =>
    expect(
      mergeItems(
        [item],
        [
          { ...item, extras: [...item.extras].reverse() },
          { ...item, carId: '3' },
        ],
      ),
    ).toHaveLength(2))
  it('checks prices and rejects overlapping lines', async () => {
    await expect(mock.quote([item, item])).rejects.toThrow(/Overlapping/)
    expect((await mock.quote([item])).total).toBe(452)
  })
  it('rejects direct guest reservation calls', async () => {
    await expect(
      mock.reserve({ items: [item], revision: 'fake', terms: true, method: 'cash', key: 'a' }),
    ).rejects.toThrow(/Log in/)
  })
  it('rejects changed rates and duplicate submissions', async () => {
    await mock.login({ email: 'guest@carvia.example', password: 'Drive2026', remember: false })
    const order = { items: [item], revision: 'stale', terms: true, method: 'cash', key: 'a' }
    await expect(mock.reserve(order)).rejects.toThrow(/Price/)
    order.revision = (await mock.quote([item])).revision
    await expect(mock.reserve({ ...order, method: 'card' })).rejects.toThrow()
    const rows = await mock.reserve(order)
    expect(await mock.reserve(order)).toEqual(rows)
    await expect(mock.reserve({ ...order, key: 'new' })).rejects.toThrow(/overlaps/)
    await mock.logout()
    await expect(mock.quote([item])).rejects.toThrow(/overlaps/)
  })
  it('blocks external redirects', () => {
    for (const url of ['//example.org', 'https://example.org', '/\\bad', '/login'])
      expect(safeNext(url)).toBe('/cars')
    expect(safeNext('/checkout')).toBe('/checkout')
  })
  it('requires matching passwords and agreements', () => {
    const v = {
      first: 'Test',
      last: 'User',
      email: 'a@example.com',
      phone: '12345678',
      password: 'Pass1234',
      confirm: 'Pass1234',
      privacy: true,
      terms: true,
    }
    expect(signup.safeParse(v).success).toBe(true)
    for (const p of [{ confirm: 'other' }, { terms: false }, { privacy: false }, { email: 'bad' }])
      expect(signup.safeParse({ ...v, ...p }).success).toBe(false)
  })
})
describe('shared controls', () => {
  it.each([
    [[], 387],
    [['green'], 412],
    [['europe'], 427],
    [item.extras, 452],
  ] as const)('displays the correct total for %j', (extras, total) => {
    render(<PriceBreakdown line={estimate(cars[0], { ...item, extras: [...extras] }, pricing)} />)
    expect(screen.getAllByText('$' + total).length).toBeGreaterThan(0)
  })
  it('toggles password visibility', () => {
    render(<Input type="password" label="Password" />)
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByRole('textbox')).toHaveAttribute('type', 'text')
  })
  it('announces the active tab', () => {
    render(<Tabs active="A" options={['A', 'B']} select={() => undefined} />)
    expect(screen.getByText('A')).toHaveAttribute('aria-pressed', 'true')
  })
})
