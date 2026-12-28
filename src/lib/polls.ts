import type {Reply} from './replyStore'

export type Vote = 'up' | 'down'

type Stamp = {toMillis(): number}

export type Poll = {
  id: string
  text: string
  // 사용자가 넣은 유튜브 주소 그대로. 없으면 빈 문자열. 보일 때마다 youtubeId로 다시 확인한다
  youtube: string
  // 키는 uid. 한 사람이 안건마다 한 표
  votes?: Record<string, Vote>
  replies?: Reply[]
  createdBy: string
  createdAt?: Stamp | null
}

// 같은 쪽을 다시 누르면 취소(null), 반대쪽을 누르면 바뀐다
export function nextVote(current: Vote | undefined, pressed: Vote): Vote | null {
  return current === pressed ? null : pressed
}

export function tally(votes: Record<string, Vote> | undefined): Record<Vote, string[]> {
  const entries = Object.entries(votes ?? {})
  const uidsOf = (vote: Vote) => entries.filter(([, value]) => value === vote).map(([uid]) => uid)
  return {up: uidsOf('up'), down: uidsOf('down')}
}

// 아직 서버에 닿지 않은 새 안건은 createdAt이 비어 있으므로 맨 뒤에 둔다
export function oldestFirst<T extends {createdAt?: Stamp | null}>(items: T[]): T[] {
  const order = (item: T) => item.createdAt?.toMillis() ?? Infinity
  return [...items].sort((a, b) => order(a) - order(b))
}
