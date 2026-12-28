import {useState} from 'react'
import {useParams} from 'react-router-dom'
import {Button} from '@astryxdesign/core/Button'
import {Center} from '@astryxdesign/core/Center'
import {EmptyState} from '@astryxdesign/core/EmptyState'
import {Heading} from '@astryxdesign/core/Heading'
import {HStack} from '@astryxdesign/core/HStack'
import {Icon} from '@astryxdesign/core/Icon'
import {Spinner} from '@astryxdesign/core/Spinner'
import {Tab, TabList} from '@astryxdesign/core/TabList'
import {Text} from '@astryxdesign/core/Text'
import {useToast} from '@astryxdesign/core/Toast'
import {VStack} from '@astryxdesign/core/VStack'
import {Board} from '../components/Board'
import {Flights} from '../components/Flights'
import {Members} from '../components/Members'
import {Notes} from '../components/Notes'
import {Polls} from '../components/Polls'
import {SheetMenu} from '../components/SheetMenu'
import {Stays} from '../components/Stays'
import {Timetable} from '../components/Timetable'
import {copy} from '../copy'
import {previewOf} from '../lib/preview'
import {formatDay} from '../lib/time'
import {useTrip} from '../lib/useTrip'

function CopyLinkButton() {
  const showToast = useToast()

  async function copyLink() {
    // http 주소나 권한 거부로 클립보드를 못 쓰는 경우. clickAction이 거부되면 화면 전체가 내려간다
    try {
      await navigator.clipboard.writeText(location.href)
      showToast({body: copy.trip.linkCopied, uniqueID: 'link-copied'})
    } catch (err) {
      console.error(err)
    }
  }

  return <Button label={copy.trip.copyLink} icon={<Icon icon="copy" />} clickAction={copyLink} />
}

export function Trip() {
  const {tripId = ''} = useParams()
  const trip = useTrip(tripId)
  const [tab, setTab] = useState('timetable')

  if (trip === undefined) {
    return (
      <Center minHeight={240}>
        <Spinner size="lg" />
      </Center>
    )
  }
  if (trip === null) {
    return (
      <Center minHeight={360}>
        <EmptyState title={copy.trip.notFound} headingLevel={1} />
      </Center>
    )
  }

  return (
    <VStack gap={4} paddingBlock={5}>
      <VStack gap={3} paddingInline={5}>
        <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap">
          <VStack gap={1}>
            <Heading level={1}>{trip.title}</Heading>
            <HStack gap={3} vAlign="center">
              <Text color="secondary">
                {formatDay(trip.startDate)} ~ {formatDay(trip.endDate)}
              </Text>
              <Text color="secondary">{copy.trip.memberCount(trip.members.length)}</Text>
              <Members preview={previewOf(trip)} />
            </HStack>
          </VStack>
          <HStack gap={2} wrap="wrap">
            <SheetMenu trip={trip} />
            <CopyLinkButton />
            <Button label={copy.trip.settings} href={`/t/${trip.id}/settings`} />
          </HStack>
        </HStack>
        <TabList value={tab} onChange={setTab} hasDivider>
          <Tab value="timetable" label={copy.trip.tabTimetable} />
          <Tab value="flights" label={copy.trip.tabFlights} />
          <Tab value="stays" label={copy.trip.tabStays} />
          <Tab value="notes" label={copy.trip.tabNotes} />
          <Tab value="polls" label={copy.trip.tabPolls} />
          <Tab value="board" label={copy.board.tab} />
        </TabList>
      </VStack>
      <VStack paddingInline={5}>
        {tab === 'timetable' && <Timetable trip={trip} />}
        {tab === 'flights' && <Flights trip={trip} />}
        {tab === 'stays' && <Stays trip={trip} />}
        {tab === 'notes' && <Notes trip={trip} />}
        {tab === 'polls' && <Polls trip={trip} />}
        {tab === 'board' && <Board trip={trip} />}
      </VStack>
    </VStack>
  )
}
