import { useState } from 'react'
import { LayoutGrid, List, Search, SlidersHorizontal } from 'lucide-react'
import { useCars, useCatalog, useFleet } from '../../lib/api'
import { day, local, nameOf, overlap } from '../../lib/rental'
import { useShop } from '../../stores/ui'
import {
  Title,
  Checkbox,
  Select,
  Button,
  Input,
  Dialog,
  EmptyState,
  ErrorState,
  Skeleton,
} from '../../components/ui'
import type { Catalog } from '../../types'
import { VehicleGrid } from './Cards'
const initial = {
  brand: '',
  model: '',
  pickup: '',
  end: '',
  seats: '',
  color: '',
  unit: '',
  only: false,
  low: 0,
  high: Infinity,
  type: [] as string[],
  fuel: [] as string[],
  transmission: [] as string[],
}
type Filters = typeof initial
type Props = { filters: Filters; change: (v: Partial<Filters>) => void; min: number; max: number }
function PriceRangeSlider({ filters: f, change, min, max }: Props) {
  const a = Math.max(min, f.low),
    b = Math.min(max, f.high)
  return (
    <div>
      <h3>Price per day</h3>
      <div className="between prices">
        <span>${a}</span>
        <span>${b}</span>
      </div>
      <div className="slider">
        <div
          style={{
            left: ((a - min) / (max - min)) * 100 + '%',
            right: ((max - b) / (max - min)) * 100 + '%',
          }}
        />
        <input
          type="range"
          aria-label="Minimum price"
          min={min}
          max={max}
          value={a}
          onChange={(e) => change({ low: Math.min(b - 1, +e.target.value) })}
        />
        <input
          type="range"
          aria-label="Maximum price"
          min={min}
          max={max}
          value={b}
          onChange={(e) => change({ high: Math.max(a + 1, +e.target.value) })}
        />
      </div>
    </div>
  )
}
function VehicleFilters({
  catalog: c,
  reset,
  ...props
}: Props & { catalog: Catalog; reset: () => void }) {
  const { filters: f, change } = props
  function group(label: string, key: 'type' | 'fuel' | 'transmission', options: string[]) {
    return (
      <div>
        <h3>{label}</h3>
        <div className="check-grid">
          {options.map((o) => (
            <Checkbox
              key={o}
              checked={f[key].includes(o)}
              onChange={(e) =>
                change({ [key]: e.target.checked ? [...f[key], o] : f[key].filter((x) => x !== o) })
              }
            >
              {o}
            </Checkbox>
          ))}
        </div>
      </div>
    )
  }
  return (
    <div className="filters panel">
      <div className="between">
        <h2>Filters</h2>
        <button className="link" onClick={reset}>
          Reset
        </button>
      </div>
      <PriceRangeSlider {...props} />
      {group('Vehicle type', 'type', c.types)}
      {group('Fuel type', 'fuel', c.fuels)}
      {group('Transmission', 'transmission', c.transmissions)}
      <div className="stack">
        <Checkbox checked={f.only} onChange={(e) => change({ only: e.target.checked })}>
          Available vehicles only
        </Checkbox>
        <Select
          label="Car brand"
          options={Object.keys(c.brands)}
          value={f.brand}
          onChange={(e) => change({ brand: e.target.value, model: '' })}
        />
        <Select
          label="Car model"
          options={f.brand ? c.brands[f.brand] : Object.values(c.brands).flat()}
          value={f.model}
          onChange={(e) => change({ model: e.target.value })}
        />
        <Input
          label="Pickup date"
          type="date"
          min={day()}
          value={f.pickup}
          onChange={(e) => change({ pickup: e.target.value })}
        />
        <Input
          label="Return date"
          type="date"
          min={f.pickup || day()}
          value={f.end}
          onChange={(e) => change({ end: e.target.value })}
        />
        <Select
          label="Number of seats"
          options={c.seats}
          value={f.seats}
          onChange={(e) => change({ seats: e.target.value })}
        />
        <Select
          label="Color"
          options={c.colors}
          value={f.color}
          onChange={(e) => change({ color: e.target.value })}
        />
        <Select
          label="Rental type"
          options={c.units}
          value={f.unit}
          onChange={(e) => change({ unit: e.target.value })}
        />
      </div>
    </div>
  )
}
function SearchInput({
  value,
  set,
  search,
}: {
  value: string
  set: (v: string) => void
  search: () => void
}) {
  return (
    <form
      className="row search"
      onSubmit={(e) => {
        e.preventDefault()
        search()
      }}
    >
      <label>
        <Search />
        <input
          type="search"
          aria-label="Search vehicles"
          placeholder="Search by brand, model or car type..."
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <Button>Search</Button>
    </form>
  )
}
export default function Explore({ saved = false }: { saved?: boolean }) {
  const cars = useCars(),
    catalog = useCatalog(),
    fleet = useFleet()
  const { view, set, favorites } = useShop()
  const [f, update] = useState(initial),
    [query, write] = useState(''),
    [term, search] = useState(''),
    [sort, order] = useState('Recommended'),
    [drawer, open] = useState(false)
  const failure = [cars, catalog, fleet].find((q) => q.error)
  if (failure?.error) return <ErrorState error={failure.error} retry={failure.refetch} />
  if (!cars.data || !catalog.data || !fleet.data) return <Skeleton />
  if (saved) {
    const items = cars.data.filter((c) => favorites.includes(c.id))
    return (
      <>
        <Title title="Favorites" sub={items.length + ' saved vehicles for quick access.'} />
        {items.length ? <VehicleGrid cars={items} /> : <EmptyState title="No saved cars yet" />}
      </>
    )
  }
  const reset = () => {
    update(initial)
    search('')
    write('')
    order('Recommended')
  }
  const now = local(new Date())
  const start = f.pickup ? f.pickup + 'T10:00' : now
  const end = f.end ? f.end + 'T10:00' : start.slice(0, 10) + 'T23:59'
  const invalid = start >= end || start.slice(0, 10) < day()
  const dates =
    f.pickup && f.end
      ? { start: start <= now ? local(new Date(Date.now() + 3600000)) : start, end }
      : undefined
  const items = cars.data.filter(
    (car) =>
      !invalid &&
      (nameOf(car) + ' ' + car.type).toLowerCase().includes(term.trim().toLowerCase()) &&
      car.rate >= f.low &&
      car.rate <= f.high &&
      (['brand', 'model', 'color', 'unit', 'seats'] as const).every(
        (k) => !f[k] || String(car[k]) === f[k],
      ) &&
      (['type', 'fuel', 'transmission'] as const).every((k) => !f[k].length || f[k].includes(car[k])) &&
      (!(f.only || f.pickup || f.end) ||
        (!car.blocked &&
          !fleet.data?.[car.id]?.some((t) =>
            f.pickup || f.end ? overlap({ start, end }, t) : t.start <= now && t.end > now,
          ))),
  )
  if (sort !== 'Recommended')
    items.sort((a, b) =>
      sort === 'Newest'
        ? b.year - a.year
        : sort === 'Price: low to high'
          ? a.rate - b.rate
          : b.rate - a.rate,
    )
  const rates = cars.data.map((c) => c.rate)
  const filters = (
    <VehicleFilters
      reset={reset}
      min={Math.min(...rates, 50)}
      max={Math.max(...rates, 500)}
      catalog={catalog.data}
      filters={f}
      change={(v) => update({ ...f, ...v })}
    />
  )
  return (
    <>
      <Title title="Explore Cars" sub="Find, compare, and rent the perfect car for your trip." />
      <SearchInput
        value={query}
        set={(v) => {
          write(v)
          if (!v) search('')
        }}
        search={() => search(query)}
      />
      <div className="explore">
        <div className="desktop-filter">{filters}</div>
        {drawer && (
          <Dialog title="Filter cars" close={() => open(false)}>
            {filters}
            <Button className="w-full mt-4" onClick={() => open(false)}>
              Show {items.length} cars
            </Button>
          </Dialog>
        )}
        <section className="results">
          <div className="between toolbar">
            <h2 aria-live="polite">
              {items.length} {items.length === 1 ? 'car' : 'cars'}{' '}
              {f.only || f.pickup || f.end ? 'available' : 'found'}
            </h2>
            <button className="icon show-filter" aria-label="Filters" onClick={() => open(true)}>
              <SlidersHorizontal />
            </button>
            <label className="sort">
              <span>Sort by</span>
              <select aria-label="Sort by" value={sort} onChange={(e) => order(e.target.value)}>
                {['Recommended', 'Price: low to high', 'Price: high to low', 'Newest'].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            {(['grid', 'list'] as const).map((v) => (
              <button
                key={v}
                className={'icon ' + (v === view ? 'active' : '')}
                aria-pressed={v === view}
                aria-label={v + ' view'}
                onClick={() => set({ view: v })}
              >
                {v === 'grid' ? <LayoutGrid /> : <List />}
              </button>
            ))}
          </div>
          {items.length ? (
            <VehicleGrid cars={items} dates={dates} list={view === 'list'} />
          ) : (
            <EmptyState title={invalid ? 'Choose a valid rental period' : 'No matching vehicles'}>
              <Button onClick={reset}>Reset filters</Button>
            </EmptyState>
          )}
        </section>
      </div>
    </>
  )
}
