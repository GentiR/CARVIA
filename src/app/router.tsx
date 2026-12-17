import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout, Protected } from './shell'
import { Skeleton } from '../components/ui'
const Explore = lazy(() => import('../features/vehicles/Explore'))
const Details = lazy(() => import('../features/vehicles/Details'))
const Locations = lazy(() => import('../features/Locations'))
const Booking = lazy(() => import('../features/Booking'))
const Checkout = lazy(() => import('../features/Checkout'))
const Cart = lazy(() => import('../features/Cart'))
const Auth = lazy(() => import('../features/Auth'))
const Reservations = lazy(() => import('../features/Reservations'))
const Profile = lazy(() => import('../features/Profile'))
const Support = lazy(() => import('../features/Support'))
export function Router() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/cars" replace />} />
          <Route path="cars" element={<Explore />} />
          <Route path="favorites" element={<Explore saved />} />
          <Route path="cars/:carId" element={<Details />} />
          <Route path="locations" element={<Locations />} />
          <Route path="cars/:carId/booking" element={<Booking />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="cart" element={<Cart />} />
          <Route path="support" element={<Support />} />
          {['login', 'register', 'reset-password'].map((p) => (
            <Route key={p} path={p} element={<Auth key={p} />} />
          ))}
          <Route element={<Protected />}>
            {['my-bookings', 'my-bookings/:bookingId', 'booking-confirmation/:bookingId'].map((p) => (
              <Route key={p} path={p} element={<Reservations />} />
            ))}
            {['profile', 'settings', 'notifications'].map((p) => (
              <Route key={p} path={p} element={<Profile key={p} />} />
            ))}
          </Route>
          <Route path="*" element={<Navigate to="/cars" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
