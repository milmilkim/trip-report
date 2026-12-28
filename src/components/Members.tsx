import {Avatar} from '@astryxdesign/core/Avatar'
import {AvatarGroup, AvatarGroupOverflow} from '@astryxdesign/core/AvatarGroup'
import type {Preview} from '../lib/preview'

// 동행 아이콘을 겹쳐 보인다. 여정을 아직 열지 않은 동행은 이름과 사진이 없어 기본 아이콘으로 나온다
export function Members({preview}: {preview: Pick<Preview, 'people' | 'memberCount'>}) {
  const hidden = preview.memberCount - preview.people.length

  return (
    <AvatarGroup size="sm">
      {preview.people.map((person, index) => (
        <Avatar key={index} src={person.photo || undefined} name={person.name || undefined} />
      ))}
      {hidden > 0 && <AvatarGroupOverflow count={hidden} />}
    </AvatarGroup>
  )
}
