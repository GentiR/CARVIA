import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Basket } from '../types'
type Theme = 'light' | 'dark'
export const useUI = create<{
  theme: Theme
  change: (v: Theme) => void
  message: string
  toast: (v: string) => void
}>((set) => ({
  theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  change: (theme) => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('carvia-theme', theme)
    set({ theme })
  },
  message: '',
  toast: (message) => set({ message }),
}))
type Store = Basket & {
  owner?: string
  method: string
  view: 'grid' | 'list'
  set: (data: Partial<Omit<Store, 'set'>>) => void
}
export const useShop = create<Store>()(
  persist((set) => ({ cart: [], favorites: [], method: '', view: 'grid', set: (data) => set(data) }), {
    name: 'carvia-shopping',
  }),
)
