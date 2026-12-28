import {Avatar} from '@astryxdesign/core/Avatar'
import {AvatarGroup, AvatarGroupOverflow} from '@astryxdesign/core/AvatarGroup'
import type {Trip} from '../lib/trips'

const MAX_SHOWN = 4

// 동행 아이콘을 겹쳐 보인다. 여정을 아직 열지 않은 동행은 사진이 없어 이메일 머리글자로 나온다
export function Members({trip}: {trip: Trip}) {
  const profiles = Object.values(trip.profiles ?? {})
  const people = trip.members.map(email => profiles.find(profile => profile.email === email) ?? {email, name: '', photo: ''})

  return (
    <AvatarGroup size="sm">
      {people.slice(0, MAX_SHOWN).map(person => (
        <Avatar key={person.email} src={person.photo || undefined} name={person.name || person.email} />
      ))}
      {people.length > MAX_SHOWN && <AvatarGroupOverflow count={people.length - MAX_SHOWN} />}
    </AvatarGroup>
  )
}
