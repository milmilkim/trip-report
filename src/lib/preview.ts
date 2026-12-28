import type {Trip} from './trips'

export const MAX_PEOPLE = 4

export type Preview = {
  title: string
  startDate: string
  endDate: string
  cover: string
  memberCount: number
  people: {name: string; photo: string}[]
}

// 로그인 전 초대 화면과 여정 목록 카드가 같이 쓰는 요약. 로그인 없이 읽히므로 이메일을 넣지 않는다
export function previewOf(trip: Trip): Preview {
  const profiles = Object.values(trip.profiles ?? {})
  return {
    title: trip.title,
    startDate: trip.startDate,
    endDate: trip.endDate,
    cover: trip.cover ?? '',
    memberCount: trip.members.length,
    people: trip.members.slice(0, MAX_PEOPLE).map(email => {
      const profile = profiles.find(candidate => candidate.email === email)
      return {name: profile?.name ?? '', photo: profile?.photo ?? ''}
    }),
  }
}
