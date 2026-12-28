import {useEffect, useState} from 'react'
import {Button} from '@astryxdesign/core/Button'
import {ClickableCard} from '@astryxdesign/core/ClickableCard'
import {Grid} from '@astryxdesign/core/Grid'
import {Heading} from '@astryxdesign/core/Heading'
import {HStack} from '@astryxdesign/core/HStack'
import {Text} from '@astryxdesign/core/Text'
import {VStack} from '@astryxdesign/core/VStack'
import {copy} from '../copy'
import {formatDay, formatTime, type Block} from '../lib/time'
import {subscribeBlocks, type Trip} from '../lib/trips'
import {PlaceLink} from './PlaceField'
import {StayDialog} from './StayDialog'
import './timetable.css'

const when = (at: string) => `${formatDay(at.slice(0, 10))} ${formatTime(at.slice(11))}`

// 숙소는 여정 하나에 여러 개 넣을 수 있다
export function Stays({trip}: {trip: Trip}) {
  const [blocks, setBlocks] = useState<Block[]>([])
  const [editing, setEditing] = useState<Block | 'new' | null>(null)

  useEffect(() => subscribeBlocks(trip.id, setBlocks), [trip.id])

  const stays = blocks.filter(block => block.kind === 'stay').sort((a, b) => a.start.localeCompare(b.start))

  return (
    <VStack gap={3}>
      <HStack hAlign="end">
        <Button variant="primary" label={copy.stay.add} onClick={() => setEditing('new')} />
      </HStack>
      <Grid columns={{minWidth: 280}} gap={3}>
        {stays.map(stay => (
          <ClickableCard key={stay.id} label={stay.text} onClick={() => setEditing(stay)}>
            <VStack gap={2}>
              <Heading level={2} maxLines={1}>
                {stay.text}
              </Heading>
              <VStack gap={0.5}>
                <Text color="secondary">
                  {copy.stay.checkIn} {when(stay.start)}
                </Text>
                <Text color="secondary">
                  {copy.stay.checkOut} {when(stay.end)}
                </Text>
              </VStack>
              {stay.place && <PlaceLink place={stay.place} />}
              {stay.images && stay.images.length > 0 && (
                <div className="block-images">
                  {stay.images.map(url => (
                    <img key={url} className="flight-image" src={url} alt="" />
                  ))}
                </div>
              )}
            </VStack>
          </ClickableCard>
        ))}
      </Grid>
      {editing && (
        <StayDialog trip={trip} stay={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />
      )}
    </VStack>
  )
}
