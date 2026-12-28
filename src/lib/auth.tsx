import {createContext, use, useEffect, useMemo, useState, type ReactNode} from 'react'
import {GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User} from 'firebase/auth'
import {auth} from './firebase'

type AuthValue = {
  user: User | null
  email: string
  loading: boolean
  signIn(): Promise<void>
  signOut(): Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({children}: {children: ReactNode}) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(
    () =>
      onAuthStateChanged(auth, next => {
        setUser(next)
        setLoading(false)
      }),
    [],
  )

  const value = useMemo<AuthValue>(
    () => ({
      user,
      email: user?.email ?? '',
      loading,
      signIn: async () => {
        await signInWithPopup(auth, new GoogleAuthProvider())
      },
      signOut: () => signOut(auth),
    }),
    [user, loading],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}

// oxlint-disable-next-line react/only-export-components
export function useAuth(): AuthValue {
  const value = use(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
