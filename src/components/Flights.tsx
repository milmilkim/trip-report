import {useEffect, useState} from 'react'
import {Button} from '@astryxdesign/core/Button'
import {ClickableCard} from '@astryxdesign/core/ClickableCard'
import {Grid} from '@astryxdesign/core/Grid'
import {Heading} from '@astryxdesign/core/Heading'
import {HStack} from '@astryxdesign/core/HStack'
import {Text} from '@astryxdesign/core/Text'
import {VStack} from '@astryxdesign/core/VStack'
import {copy} from '../copy'
import {flightTitle, formatDay, formatTime, type Block} from '../lib/time'
import {subscribeBlocks, type Trip} from '../lib/trips'
import {FlightDialog} from './FlightDialog'
import './timetable.css'

function Stop({at, airport}: {at: string; airport?: string}) {
  return (
    <VStack gap={0.5}>
      <Heading level={2}>{formatTime(at.slice(11))}</Heading>
      <Text color="secondary">{airport}</Text>
    </VStack>
  )
}

export function Flights({trip}: {trip: Trip}) {
  const [blocks, setBlocks] = useState<Block[]>([])
  const [editing, setEditing] = useState<Block | 'new' | null>(null)

  useEffect(() => subscribeBlocks(trip.id, setBlocks), [trip.id])

  const flights = blocks.filter(block => block.kind === 'flight').sort((a, b) => a.start.localeCompare(b.start))

  return (
    <VStack gap={3}>
      <HStack hAlign="end">
        <Button variant="primary" label={copy.flight.add} onClick={() => setEditing('new')} />
      </HStack>
      <Grid columns={{minWidth: 280}} gap={3}>
        {flights.map(flight => (
          <ClickableCard key={flight.id} label={flightTitle(flight)} onClick={() => setEditing(flight)}>
            <VStack gap={3}>
              <HStack gap={2} vAlign="center">
                <Text weight="semibold">{flight.direction === 'back' ? copy.flight.back : copy.flight.out}</Text>
                <Text color="secondary">{formatDay(flight.start.slice(0, 10))}</Text>
              </HStack>
              <HStack gap={4} vAlign="center">
                <Stop at={flight.start} airport={flight.from} />
                <Text color="secondary">→</Text>
                <Stop at={flight.end} airport={flight.to} />
              </HStack>
              <Text color="secondary">
                {flight.airline} {flight.flightNo}
              </Text>
              {flight.images && flight.images.length > 0 && (
                <div className="block-images">
                  {flight.images.map(url => (
                    <img key={url} className="flight-image" src={url} alt="" />
                  ))}
                </div>
              )}
            </VStack>
          </ClickableCard>
        ))}
      </Grid>
      {editing && (
        <FlightDialog
          trip={trip}
          flight={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </VStack>
  )
}
