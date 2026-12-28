import {useSyncExternalStore} from 'react'

const QUERY = '(min-width: 768px)'

function subscribe(notify: () => void) {
  const media = matchMedia(QUERY)
  media.addEventListener('change', notify)
  return () => media.removeEventListener('change', notify)
}

export function useIsWide(): boolean {
  return useSyncExternalStore(subscribe, () => matchMedia(QUERY).matches)
}
