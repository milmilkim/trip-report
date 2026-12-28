import {useEffect, useState} from 'react'
import {useNavigate} from 'react-router-dom'
import {Button} from '@astryxdesign/core/Button'
import {Calendar, type DateRange} from '@astryxdesign/core/Calendar'
import {Center} from '@astryxdesign/core/Center'
import {ClickableCard} from '@astryxdesign/core/ClickableCard'
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog'
import {EmptyState} from '@astryxdesign/core/EmptyState'
import {Field} from '@astryxdesign/core/Field'
import {Grid} from '@astryxdesign/core/Grid'
import {Heading} from '@astryxdesign/core/Heading'
import {HStack} from '@astryxdesign/core/HStack'
import {Spinner} from '@astryxdesign/core/Spinner'
import {TextInput} from '@astryxdesign/core/TextInput'
import {VStack} from '@astryxdesign/core/VStack'
import {TripCover} from '../components/TripCover'
import {copy} from '../copy'
import {useAuth} from '../lib/auth'
import {previewOf} from '../lib/preview'
import {dayCount} from '../lib/time'
import {createTrip, subscribeTrips, type Trip} from '../lib/trips'

function TripCard({trip}: {trip: Trip}) {
  return (
    <ClickableCard label={trip.title} href={`/t/${trip.id}`} padding={0}>
      <TripCover preview={previewOf(trip)} />
    </ClickableCard>
  )
}

function CreateTripDialog({onClose}: {onClose(): void}) {
  const {email} = useAuth()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [range, setRange] = useState<DateRange | null>(null)
  const canSave = title.trim() !== '' && range !== null && dayCount(range.start, range.end) > 0

  async function save() {
    if (!canSave) return
    // clickAction이 거부되면 React가 렌더 중에 다시 던져 화면 전체가 내려간다
    try {
      const id = await createTrip({title: title.trim(), startDate: range.start, endDate: range.end}, email)
      navigate(`/t/${id}`)
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <Dialog isOpen onOpenChange={open => !open && onClose()} purpose="form" width={380} padding={5}>
      <VStack gap={4}>
        <DialogHeader title={copy.trips.create} onOpenChange={onClose} />
        <TextInput label={copy.fields.title} value={title} onChange={setTitle} hasAutoFocus width="100%" />
        <Field label={copy.fields.period} inputID="trip-period" isGroupLabel>
          <Calendar mode="range" value={range} onChange={setRange} />
        </Field>
        <HStack gap={2} hAlign="end">
          <Button label={copy.block.cancel} onClick={onClose} />
          <Button variant="primary" label={copy.block.save} isDisabled={!canSave} clickAction={save} />
        </HStack>
      </VStack>
    </Dialog>
  )
}

export function Trips() {
  const {email} = useAuth()
  const [trips, setTrips] = useState<Trip[] | null>(null)
  const [creating, setCreating] = useState(false)

  useEffect(() => subscribeTrips(email, setTrips), [email])

  const createButton = <Button variant="primary" label={copy.trips.create} onClick={() => setCreating(true)} />

  return (
    <HStack hAlign="center">
    <VStack gap={5} padding={5} width="100%" maxWidth={960}>
      {trips === null ? (
        <Center minHeight={240}>
          <Spinner size="lg" />
        </Center>
      ) : trips.length === 0 ? (
        <Center minHeight={360}>
          <EmptyState title={copy.trips.empty} actions={createButton} headingLevel={1} />
        </Center>
      ) : (
        <>
          <HStack hAlign="between" vAlign="center">
            <Heading level={1}>{copy.nav.trips}</Heading>
            {createButton}
          </HStack>
          <Grid columns={{minWidth: 260}} gap={3}>
            {trips.map(trip => (
              <TripCard key={trip.id} trip={trip} />
            ))}
          </Grid>
        </>
      )}
      {creating && <CreateTripDialog onClose={() => setCreating(false)} />}
    </VStack>
    </HStack>
  )
}
