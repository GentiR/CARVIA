import { QueryClient, useMutation, useQuery } from '@tanstack/react-query'
import { useShop, useUI } from '../stores/ui'
import type { Api, Item, Session } from '../types'
import { mergeItems } from './rental'
export const demo =
  import.meta.env.VITE_MOCK === 'true' ||
  (import.meta.env.VITE_MOCK === undefined && import.meta.env.DEV)
const base = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')
async function request<T>(
  path: string,
  body?: unknown,
  method = body === undefined ? 'GET' : 'POST',
): Promise<T> {
  const form = body instanceof FormData
  const res = await fetch(base + '/' + path, {
    method,
    credentials: 'include',
    headers: form ? {} : { 'Content-Type': 'application/json' },
    body: form ? body : JSON.stringify(body),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => null)
    throw new Error(data?.detail || data?.title || 'Request failed. Please try again.')
  }
  const text = await res.text()
  return JSON.parse(text || 'null')
}
const http: Api = {
  session: () => request('auth/session'),
  login: (b) => request('auth/login', b),
  register: (b) => request('auth/register', b),
  logout: () => request('auth/logout', {}),
  recover: (email) => request('auth/recover', { email }),
  checkToken: (token) => request('auth/check-token', { token }),
  reset: (token, password) => request('auth/reset', { token, password }),
  catalog: () => request('lookups'),
  cars: () => request('cars'),
  car: (id) => request('cars/' + encodeURIComponent(id)),
  availability: () => request('availability'),
  branches: () => request('branches'),
  pricing: () => request('pricing'),
  basket: () => request('basket'),
  sync: (items) => request('cart', { items }, 'PUT'),
  favorites: (ids) => request('favorites', { ids }, 'PUT'),
  quote: (items, editing) => request('quotes', { items, editing }),
  reserve: (b) => request('reservations', b),
  bookings: () => request('bookings'),
  booking: (id) => request('bookings/' + encodeURIComponent(id)),
  modify: (id, item, revision) =>
    request('bookings/' + encodeURIComponent(id), { item, revision }, 'PUT'),
  cancel: (id) => request('bookings/' + encodeURIComponent(id) + '/cancel', {}),
  profile: () => request('profile'),
  update: (b) => request('profile', b, 'PATCH'),
  upload: (file, kind) => {
    const body = new FormData()
    body.append('file', file)
    return request('profile/' + kind, body)
  },
  password: (current, password) => request('auth/password', { current, password }),
  revoke: () => request('auth/revoke-others', {}),
  notifications: () => request('notifications'),
  read: () => request('notifications/read', {}),
  contact: (b) => request('support', b),
}
export const api: Api = demo ? (await import('../mocks/api')).mock : http
export const client = new QueryClient({ defaultOptions: { queries: { staleTime: 30000, retry: 1 } } })
export const useSession = () => useQuery({ queryKey: ['session'], queryFn: api.session })
export const useCatalog = () => useQuery({ queryKey: ['catalog'], queryFn: api.catalog })
export const useFleet = () =>
  useQuery({ queryKey: ['fleet'], queryFn: api.availability, refetchInterval: 60000 })
export const useCars = () => useQuery({ queryKey: ['cars'], queryFn: api.cars })
export const useCar = (id: string) => useQuery({ queryKey: ['car', id], queryFn: () => api.car(id) })
export const usePricing = () => useQuery({ queryKey: ['pricing'], queryFn: api.pricing })
export const useNotices = () => {
  const { data: user } = useSession()
  return useQuery({ queryKey: ['notices', user?.id], queryFn: api.notifications, enabled: !!user })
}
export function useQuote(items: Item[], editing?: string) {
  const { data: user } = useSession()
  return useQuery({
    queryKey: ['quote', user?.id, items, editing],
    queryFn: () => api.quote(items, editing),
    enabled: items.length > 0,
    retry: false,
    staleTime: 0,
    refetchInterval: 60000,
  })
}
export async function adoptSession(user: Session) {
  const { cart, favorites, owner, set } = useShop.getState()
  const saved = await api.basket()
  const merge = !owner || owner === user.id
  const items = merge ? mergeItems(cart, saved.cart) : saved.cart
  const ids = merge ? [...new Set([...favorites, ...saved.favorites])] : saved.favorites
  await Promise.all([api.sync(items), api.favorites(ids)])
  set({ owner: user.id, cart: items, favorites: ids })
  client.removeQueries({ queryKey: ['bookings'] })
  client.removeQueries({ queryKey: ['booking'] })
  client.setQueryData(['session'], user)
  await client.invalidateQueries({ queryKey: ['fleet'] })
}
export function useShopping() {
  const { data: user } = useSession()
  const store = useShop()
  const onError = (e: Error) => useUI.getState().toast(e.message)
  const update = useMutation({
    mutationFn: async (cart: Item[]) => {
      if (user) await api.sync(cart)
      store.set({ cart })
    },
    onError,
  })
  const favorite = useMutation({
    scope: { id: 'favorites' },
    mutationFn: async (id: string) => {
      const { favorites } = useShop.getState()
      const ids = favorites.includes(id) ? favorites.filter((i) => i !== id) : [...favorites, id]
      if (user) await api.favorites(ids)
      store.set({ favorites: ids })
    },
    onError,
  })
  return { ...store, update, favorite }
}
