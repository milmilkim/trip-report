import {Heading} from '@astryxdesign/core/Heading'
import {Text} from '@astryxdesign/core/Text'
import {VStack} from '@astryxdesign/core/VStack'
import {coverOf} from '../lib/cover'
import type {Preview} from '../lib/preview'
import {formatDay} from '../lib/time'
import {Members} from './Members'

// 여정 목록 카드와 로그인 전 초대 화면이 같이 쓰는 카드 안쪽
export function TripCover({preview}: {preview: Preview}) {
  const cover = coverOf(preview.cover)
  const style =
    cover.kind === 'color'
      ? {background: cover.background}
      : cover.kind === 'image'
        ? // 사진 위 글자가 읽히도록 아래쪽을 어둡게 덮는다
          {backgroundImage: `linear-gradient(transparent 25%, rgb(0 0 0 / 0.7)), url("${cover.url}")`}
        : undefined

  return (
    <div className={`trip-cover trip-cover-${cover.kind}`} style={style}>
      <VStack gap={1}>
        <Heading level={2} maxLines={1} color="inherit">
          {preview.title}
        </Heading>
        <Text color="inherit">
          {formatDay(preview.startDate)} ~ {formatDay(preview.endDate)}
        </Text>
        <Members preview={preview} />
      </VStack>
    </div>
  )
}
