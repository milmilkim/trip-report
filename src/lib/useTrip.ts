import {useEffect, useState} from 'react'
import {useAuth} from './auth'
import {joinTrip, subscribeTrip, type Trip} from './trips'

// undefined는 여는 중, null은 없는 여정
export function useTrip(tripId: string): Trip | null | undefined {
  const {email} = useAuth()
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
        if (joined) open(false)
        else setTrip(null)
      })
    }

    open(true)
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [tripId, email])

  return trip && trip.id !== tripId ? undefined : trip
}
