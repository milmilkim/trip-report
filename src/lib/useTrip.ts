import {useEffect, useState} from 'react'
import {useAuth} from './auth'
import {previewOf} from './preview'
import {joinTrip, savePreview, saveProfile, subscribeTrip, type Trip} from './trips'

// undefined는 여는 중, null은 없는 여정
export function useTrip(tripId: string): Trip | null | undefined {
  const {user, email} = useAuth()
  const [trip, setTrip] = useState<Trip | null>()

  useEffect(() => {
    let cancelled = false
    let unsubscribe = () => {}

    // 구독을 먼저 하고 거부됐을 때만 참여를 시도한다.
    // 이미 동행인 사람이 오프라인에서 열 때 참여 쓰기를 기다리지 않고 캐시로 열리게 하기 위해서다
    function open(canJoin: boolean) {
      unsubscribe = subscribeTrip(tripId, setTrip, async () => {
        const joined = canJoin && (await joinTrip(tripId, email))
        if (cancelled) return
        if (!joined) return setTrip(null)
        // 캐시에 남은 여정으로 먼저 그려진 화면을 내렸다가 다시 올린다. 참여 전에 거부된 블록 구독을 새로 걸기 위해서다
        setTrip(undefined)
        open(false)
      })
    }

    open(true)
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [tripId, email])

  // 다른 동행의 화면에 내 이름과 사진이 보이도록 여정에 적어 둔다
  const uid = user?.uid
  const name = user?.displayName ?? ''
  const photo = user?.photoURL ?? ''
  const saved = uid ? trip?.profiles?.[uid] : undefined
  const isMember = Boolean(trip?.members.includes(email))
  const isStale = !saved || saved.name !== name || saved.photo !== photo
  useEffect(() => {
    if (uid && isMember && isStale) saveProfile(tripId, uid, {email, name, photo}).catch(console.error)
  }, [tripId, uid, email, name, photo, isMember, isStale])

  // 로그인 전 초대 화면에 보일 요약을 여정이 바뀔 때마다 다시 적는다
  // ponytail: 동행이 여정을 열 때마다 한 번 쓴다. 쓰기 수가 문제 되면 바뀐 경우에만 쓰도록 비교를 넣는다
  const previewJson = trip && isMember ? JSON.stringify(previewOf(trip)) : ''
  useEffect(() => {
    if (previewJson) savePreview(tripId, JSON.parse(previewJson)).catch(console.error)
  }, [tripId, previewJson])

  return trip && trip.id !== tripId ? undefined : trip
}
