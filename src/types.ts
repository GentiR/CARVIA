export type Period = { start: string; end: string }
export type Car = {
  id: string
  brand: string
  model: string
  year: number
  type: string
  fuel: string
  transmission: string
  color: string
  seats: number
  doors: number
  bags: number
  engine: string
  hp: number
  rate: number
  unit: string
  images: string[]
  logo?: string
  features: string[]
  description: string
  isNew?: boolean
  blocked?: 'Under Maintenance' | 'Unavailable'
}
export type Fleet = Record<string, Period[]>
export type Service = {
  id: string
  name: string
  description: string
  price: number
  excludes: string[]
}
export type Method = {
  id: 'card' | 'cash' | 'bank'
  name: string
  enabled: boolean
  instructions: string
}
export type Catalog = {
  brands: Record<string, string[]>
  types: string[]
  fuels: string[]
  transmissions: string[]
  colors: string[]
  seats: number[]
  units: string[]
  city: string
  email: string
  phone: string
}
export type Pricing = { services: Service[]; fees: { name: string; price: number }[]; methods: Method[] }
export type Branch = {
  id: string
  name: string
  address: string
  hours: string
  photo: string
  lat: number
  lng: number
}
export type Item = Period & { carId: string; extras: string[] }
export type Basket = { cart: Item[]; favorites: string[] }
export type Line = Item & {
  car: Car
  days: number
  charges: { name: string; price: number }[]
  total: number
}
export type Quote = { lines: Line[]; total: number; revision: string }
export type Booking = Line & {
  id: string
  status: 'Upcoming' | 'Active' | 'Completed' | 'Cancelled'
  payment: 'Paid' | 'Due on pickup' | 'Pending transfer' | 'Awaiting approval' | 'Cancelled'
  method: string
  canCancel: boolean
  canModify: boolean
  invoice?: string
}
export type Personal = { first: string; last: string; email: string; phone: string }
export type License = { number: string; country: string; issue: string; expires: string }
export type Profile = Personal & {
  photo?: string
  license?: License
  documents: { name: string; url: string }[]
  uploads: boolean
  alerts: boolean
}
export type Notice = { id: string; message: string; read: boolean; booking?: string }
export type Session = { id: string; first: string; last: string; photo?: string }
export type Order = { items: Item[]; revision: string; method: string; terms: boolean; key: string }
export type Login = { email: string; password: string; remember: boolean }
export type Signup = Personal & { password: string; terms: boolean; privacy: boolean }
export type Api = {
  session: () => Promise<Session | null>
  login: (body: Login) => Promise<Session>
  register: (body: Signup) => Promise<Session | null>
  logout: () => Promise<void>
  recover: (email: string) => Promise<void>
  checkToken: (token: string) => Promise<boolean>
  reset: (token: string, password: string) => Promise<void>
  catalog: () => Promise<Catalog>
  pricing: () => Promise<Pricing>
  branches: () => Promise<Branch[]>
  cars: () => Promise<Car[]>
  car: (id: string) => Promise<Car>
  availability: () => Promise<Fleet>
  basket: () => Promise<Basket>
  sync: (cart: Item[]) => Promise<void>
  favorites: (ids: string[]) => Promise<void>
  quote: (items: Item[], editing?: string) => Promise<Quote>
  reserve: (order: Order) => Promise<Booking[]>
  bookings: () => Promise<Booking[]>
  booking: (id: string) => Promise<Booking>
  cancel: (id: string) => Promise<void>
  modify: (id: string, item: Item, revision: string) => Promise<void>
  profile: () => Promise<Profile>
  update: (body: Partial<Personal> & { alerts?: boolean; license?: License }) => Promise<void>
  upload: (file: File, kind: string) => Promise<void>
  password: (current: string, password: string) => Promise<void>
  revoke: () => Promise<void>
  notifications: () => Promise<Notice[]>
  read: () => Promise<void>
  contact: (body: { email: string; message: string }) => Promise<void>
}
