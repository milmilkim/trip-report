import {BrowserRouter, Link as RouterLink, Navigate, Outlet, Route, Routes, useLocation} from 'react-router-dom'
import type {ComponentProps} from 'react'
import {Center} from '@astryxdesign/core/Center'
import {LinkProvider} from '@astryxdesign/core/Link'
import {Spinner} from '@astryxdesign/core/Spinner'
import {Layout} from './components/Layout'
import {AuthProvider, useAuth} from './lib/auth'
import {Login} from './pages/Login'
import {Trip} from './pages/Trip'
import {Trips} from './pages/Trips'
import {TripSettings} from './pages/TripSettings'

function AppLink({href, ...rest}: ComponentProps<'a'>) {
  return <RouterLink to={href ?? ''} {...rest} />
}

function RequireAuth() {
  const {user, loading} = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <Center minHeight="100dvh">
        <Spinner size="lg" />
      </Center>
    )
  }
  if (!user) return <Navigate to="/login" replace state={{from: location.pathname + location.search}} />
  return (
    <Layout>
      <Outlet />
    </Layout>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <LinkProvider component={AppLink}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<RequireAuth />}>
              <Route path="/" element={<Trips />} />
              <Route path="/t/:tripId" element={<Trip />} />
              <Route path="/t/:tripId/settings" element={<TripSettings />} />
            </Route>
          </Routes>
        </AuthProvider>
      </LinkProvider>
    </BrowserRouter>
  )
}
