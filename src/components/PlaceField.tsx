import {Link} from '@astryxdesign/core/Link'
import {TextInput} from '@astryxdesign/core/TextInput'
import {VStack} from '@astryxdesign/core/VStack'
import {copy} from '../copy'
import {mapsUrl} from '../lib/maps'

// 장소를 적으면 구글맵에서 여는 링크가 붙는다. 링크 글은 적은 장소 그대로다
export function PlaceLink({place}: {place: string}) {
  const url = mapsUrl(place)
  if (!url) return null
  return (
    <Link href={url} isExternalLink>
      {place.trim()}
    </Link>
  )
}

export function PlaceField({value, onChange}: {value: string; onChange(value: string): void}) {
  return (
    <VStack gap={1}>
      <TextInput label={copy.fields.place} value={value} onChange={onChange} width="100%" />
      <PlaceLink place={value} />
    </VStack>
  )
}
