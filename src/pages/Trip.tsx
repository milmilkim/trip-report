import {useState} from 'react'
import {Navigate, useParams} from 'react-router-dom'
import {Button} from '@astryxdesign/core/Button'
import {Center} from '@astryxdesign/core/Center'
import {Heading} from '@astryxdesign/core/Heading'
import {HStack} from '@astryxdesign/core/HStack'
import {Icon} from '@astryxdesign/core/Icon'
import {IconButton} from '@astryxdesign/core/IconButton'
import {Spinner} from '@astryxdesign/core/Spinner'
import {Tab, TabList} from '@astryxdesign/core/TabList'
import {Text} from '@astryxdesign/core/Text'
import {VStack} from '@astryxdesign/core/VStack'
import {Timetable} from '../components/Timetable'
import {copy} from '../copy'
import {formatDay} from '../lib/time'
import {useTrip} from '../lib/useTrip'

function CopyLinkButton() {
  const [copied, setCopied] = useState(false)

  async function copyLink() {
    await navigator.clipboard.writeText(location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  // 버튼 이름과 복사 안내 문구가 확정되지 않아 접근성 이름은 복사되는 주소로 두고, 복사됨은 아이콘으로만 알린다
  return (
    <IconButton label={location.href} icon={<Icon icon={copied ? 'checkDouble' : 'copy'} />} clickAction={copyLink} />
  )
}

export function Trip() {
  const {tripId = ''} = useParams()
  const trip = useTrip(tripId)

  if (trip === undefined) {
    return (
      <Center minHeight={240}>
        <Spinner size="lg" />
      </Center>
    )
  }
  // 없는 여정 안내 문구가 확정되지 않아 목록으로 돌려보낸다
  if (trip === null) return <Navigate to="/" replace />

  return (
    <VStack gap={4} paddingBlock={5}>
      <VStack gap={3} paddingInline={5}>
        <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap">
          <VStack gap={1}>
            <Heading level={1}>{trip.title}</Heading>
            <HStack gap={3}>
              <Text color="secondary">
                {formatDay(trip.startDate)} ~ {formatDay(trip.endDate)}
              </Text>
              <Text color="secondary">{copy.trip.memberCount(trip.members.length)}</Text>
            </HStack>
          </VStack>
          <HStack gap={2}>
            <CopyLinkButton />
            <Button label={copy.trip.settings} href={`/t/${trip.id}/settings`} />
          </HStack>
        </HStack>
        <TabList value="timetable" onChange={() => {}} hasDivider>
          <Tab value="timetable" label={copy.trip.tabTimetable} />
        </TabList>
      </VStack>
      <VStack paddingInline={5}>
        <Timetable trip={trip} />
      </VStack>
    </VStack>
  )
}
