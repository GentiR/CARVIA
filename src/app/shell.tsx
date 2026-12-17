import {
  Bell,
  CalendarDays,
  CarFront,
  CircleHelp,
  Heart,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Settings,
  ShoppingCart,
  Sun,
  UserRound,
} from 'lucide-react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useState, Suspense } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api, client, useSession, useNotices, useCatalog, demo } from '../lib/api'
import { useUI, useShop } from '../stores/ui'
import type { Session } from '../types'
import { Toast, Skeleton, Dropdown, Tooltip, Dialog, ErrorState } from '../components/ui'
export function ThemeToggle() {
  const { theme, change } = useUI()
  return (
    <div className="theme">
      {(['light', 'dark'] as const).map((t) => (
        <button
          key={t}
          aria-label={t === 'light' ? 'Light Mode' : 'Dark Mode'}
          aria-pressed={theme === t}
          onClick={() => change(t)}
        >
          {t === 'light' ? <Sun /> : <Moon />}
          <span>{t === 'light' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
      ))}
    </div>
  )
}
const routes = [
  ['Explore Cars', '/cars', CarFront],
  ['Locations', '/locations', MapPin],
  ['My Bookings', '/my-bookings', CalendarDays],
  ['Favorites', '/favorites', Heart],
  ['Shopping Cart', '/cart', ShoppingCart],
  ['My Profile', '/profile', UserRound],
  ['Notifications', '/notifications', Bell],
  ['Help & Support', '/support', CircleHelp],
  ['Settings', '/settings', Settings],
] as const
export function NotificationIndicator() {
  const { data } = useNotices()
  return data?.some((n) => !n.read) ? <i className="dot" aria-label="Unread notifications" /> : null
}
function useLogout() {
  const nav = useNavigate()
  return useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      client.clear()
      client.setQueryData(['session'], null)
      useShop.getState().set({ owner: undefined, cart: [], favorites: [], method: '' })
      nav('/cars')
    },
    onError: (e) => useUI.getState().toast(e.message),
  })
}
function AppSidebar() {
  const { data: user } = useSession()
  const location = useLocation()
  const logout = useLogout()
  const count = useShop((s) => s.cart.length)
  return (
    <nav aria-label="Main navigation">
      {routes.map(([name, path, Icon]) => (
        <Tooltip text={name} key={path}>
          <NavLink aria-label={name} to={path}>
            <Icon />
            <span>{name}</span>
            {path === '/notifications' && <NotificationIndicator />}
            {path === '/cart' && count > 0 && <i className="count">{count}</i>}
          </NavLink>
        </Tooltip>
      ))}
      <Tooltip text={user ? 'Logout' : 'Login'}>
        {user ? (
          <button aria-label="Logout" onClick={() => logout.mutate()}>
            <LogOut />
            <span>Logout</span>
          </button>
        ) : (
          <NavLink
            aria-label="Login"
            to={location.pathname === '/checkout' ? '/login?next=/checkout' : '/login'}
          >
            <LogIn />
            <span>Login</span>
          </NavLink>
        )}
      </Tooltip>
    </nav>
  )
}
function GuestMenu() {
  const { pathname, search } = useLocation()
  const next = ['/checkout', '/cart'].includes(pathname)
    ? '?next=' + encodeURIComponent(pathname + search)
    : ''
  return (
    <Dropdown
      trigger={
        <>
          <span className="avatar">
            <UserRound />
          </span>
          <b>Guest</b>
        </>
      }
    >
      <Link to={'/login' + next}>Log In</Link>
      <Link to={'/register' + next}>Create Account</Link>
    </Dropdown>
  )
}
function UserMenu({ user }: { user: Session }) {
  const logout = useLogout()
  return (
    <Dropdown
      trigger={
        <>
          <span className="avatar">
            {user.photo ? <img src={user.photo} alt="" /> : user.first[0] + user.last[0]}
          </span>
          <b>
            {user.first} {user.last}
          </b>
        </>
      }
    >
      <Link to="/profile">My Profile</Link>
      <Link to="/my-bookings">My Bookings</Link>
      <button onClick={() => logout.mutate()}>Logout</button>
    </Dropdown>
  )
}
export function Logo() {
  return (
    <Link to="/cars" className="logo">
      CARVIA
      <img src={import.meta.env.BASE_URL + "star.svg"} alt="" />
      <small>Drive beyond.</small>
    </Link>
  )
}
function AppHeader({ open }: { open: () => void }) {
  const { data: user } = useSession()
  const { data } = useCatalog()
  return (
    <header>
      <div className="row">
        <button className="mobile" onClick={open} aria-label="Open navigation">
          <Menu />
        </button>
        <Logo />
      </div>
      <ThemeToggle />
      <div className="row tools">
        <Link className="row city" to="/locations">
          <MapPin />
          {data?.city}
        </Link>
        <Link className="bell" aria-label="View notifications" to="/notifications">
          <Bell />
          <NotificationIndicator />
        </Link>
        {user ? <UserMenu user={user} /> : <GuestMenu />}
      </div>
    </header>
  )
}
function PageContainer() {
  return (
    <main>
      <div className="container-page">
        <Suspense fallback={<Skeleton />}>
          <Outlet />
        </Suspense>
        {demo && <footer>CARVIA Demo Â· Sample inventory and reservations Â· No real payments</footer>}
      </div>
    </main>
  )
}
export function AppLayout() {
  const [open, set] = useState(false)
  const { pathname, search } = useLocation()
  const session = useSession()
  useEffect(() => {
    set(false)
    window.scrollTo(0, 0)
  }, [pathname, search])
  useEffect(() => {
    const { owner, set } = useShop.getState()
    if (session.isSuccess && owner && owner !== session.data?.id)
      set({ owner: undefined, cart: [], favorites: [], method: '' })
  }, [session.data, session.isSuccess])
  return (
    <>
      <AppHeader open={() => set(true)} />
      <aside className="rail">
        <AppSidebar />
      </aside>
      {open && (
        <Dialog title="Menu" close={() => set(false)}>
          <div onClick={() => set(false)}>
            <AppSidebar />
          </div>
        </Dialog>
      )}
      {session.error ? (
        <main>
          <ErrorState error={session.error} retry={session.refetch} />
        </main>
      ) : session.isPending ? (
        <main>
          <Skeleton />
        </main>
      ) : (
        <PageContainer />
      )}
      <Toast />
    </>
  )
}
export function Protected() {
  const { data } = useSession()
  const l = useLocation()
  return data ? (
    <Outlet />
  ) : (
    <Navigate replace to={'/login?next=' + encodeURIComponent(l.pathname + l.search)} />
  )
}

