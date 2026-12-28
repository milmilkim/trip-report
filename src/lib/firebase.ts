import {initializeApp} from 'firebase/app'
import {connectAuthEmulator, getAuth} from 'firebase/auth'
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  // 로그인 처리 주소가 앱과 다른 도메인이면 브라우저가 저장소를 나눠서 현재 창 로그인의 결과를 읽지 못한다.
  // 배포에서는 vercel.json이 /__/auth 를 Firebase로 넘긴다. SDK가 이 주소를 항상 https로 열어서 http인 개발 서버에서는 쓸 수 없다
  authDomain: import.meta.env.PROD ? location.host : import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
})

export const auth = getAuth(app)
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({tabManager: persistentMultipleTabManager()}),
})
// 게시판, 계란말이와 Firebase 프로젝트를 같이 쓰므로 컬렉션은 trip_ prefix로 나눈다
export const TRIPS = 'trip_trips'

// 포트는 firebase emulators:exec가 알려주는 주소를 따른다. 다른 에뮬레이터가 기본 포트를 쓰고 있으면 firebase.alt.json으로 띄운다
if (import.meta.env.VITE_EMULATOR) {
  const authHost: string = import.meta.env.VITE_AUTH_EMULATOR_HOST || '127.0.0.1:9099'
  const [host, port] = (import.meta.env.VITE_FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':')
  connectAuthEmulator(auth, `http://${authHost}`, {disableWarnings: true})
  connectFirestoreEmulator(db, host, Number(port))
}
