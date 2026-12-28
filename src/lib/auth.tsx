import {createContext, use, useEffect, useMemo, useState, type ReactNode} from 'react'
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth'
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
        const provider = new GoogleAuthProvider()
        // 팝업이 막히는 브라우저가 있어서 배포에서는 현재 창으로 로그인한다. 개발 서버는 firebase.ts의 authDomain 설명대로 팝업을 쓴다
        if (import.meta.env.PROD) await signInWithRedirect(auth, provider)
        else await signInWithPopup(auth, provider)
      },
      signOut: () => signOut(auth),
    }),
    [user, loading],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}

const driveTokens = new Map<string, {token: string; expiresAt: number}>()

// 이 앱이 만든 드라이브 파일에만 닿는 Google 액세스 토큰. 로그인할 때가 아니라 백업을 누를 때 권한을 묻는다.
// 창을 띄우므로 클릭 처리 안에서 다른 await보다 먼저 불러야 브라우저가 막지 않는다.
// Firebase는 Google 토큰을 갱신해 주지 않아서 수명(1시간)보다 짧게만 기억해 둔다
// oxlint-disable-next-line react/only-export-components
export async function driveToken(user: User): Promise<string> {
  const cached = driveTokens.get(user.uid)
  if (cached && cached.expiresAt > Date.now()) return cached.token

  const provider = new GoogleAuthProvider()
  provider.addScope('https://www.googleapis.com/auth/drive.file')
  if (user.email) provider.setCustomParameters({login_hint: user.email})
  const token = GoogleAuthProvider.credentialFromResult(await reauthenticateWithPopup(user, provider))?.accessToken
  if (!token) throw new Error('Google 액세스 토큰을 받지 못했습니다')
  driveTokens.set(user.uid, {token, expiresAt: Date.now() + 50 * 60_000})
  return token
}

// oxlint-disable-next-line react/only-export-components
export function useAuth(): AuthValue {
  const value = use(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
