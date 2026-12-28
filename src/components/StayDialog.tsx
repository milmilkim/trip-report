import {useState} from 'react'
import {Button} from '@astryxdesign/core/Button'
import type {ISODateString} from '@astryxdesign/core/Calendar'
import {DateInput} from '@astryxdesign/core/DateInput'
import {Grid} from '@astryxdesign/core/Grid'
import {HStack} from '@astryxdesign/core/HStack'
import {TextArea} from '@astryxdesign/core/TextArea'
import {TextInput} from '@astryxdesign/core/TextInput'
import {TimeInput, type ISOTimeString} from '@astryxdesign/core/TimeInput'
import {VStack} from '@astryxdesign/core/VStack'
import {copy} from '../copy'
import {formatDay, type Block} from '../lib/time'
import {addBlock, commitImages, deleteBlock, updateBlock, type Trip} from '../lib/trips'
import {ImagePicker} from './ImagePicker'
import {Modal} from './Modal'
import {PlaceField} from './PlaceField'

type Props = {trip: Trip; stay?: Block; onClose(): void}

export function StayDialog({trip, stay, onClose}: Props) {
  const [name, setName] = useState(stay?.text ?? '')
  const [inDate, setInDate] = useState(stay?.start.slice(0, 10) ?? trip.startDate)
  const [inTime, setInTime] = useState(stay?.start.slice(11) ?? '15:00')
  const [outDate, setOutDate] = useState(stay?.end.slice(0, 10) ?? trip.endDate)
  const [outTime, setOutTime] = useState(stay?.end.slice(11) ?? '11:00')
  const [place, setPlace] = useState(stay?.place ?? '')
  const [memo, setMemo] = useState(stay?.memo ?? '')
  const [images, setImages] = useState(stay?.images ?? [])
  const [busy, setBusy] = useState(false)

  const start = `${inDate}T${inTime}`
  const end = `${outDate}T${outTime}`
  const canSave = name.trim() !== '' && inDate !== '' && inTime !== '' && outDate !== '' && outTime !== '' && start < end && !busy
  const time = (value: ISOTimeString | undefined) => value?.slice(0, 5) ?? ''

  function save() {
    if (!canSave) return
    const data = {
      kind: 'stay' as const,
      start,
      end,
      text: name.trim(),
      memo: memo.trim(),
      color: '' as const,
      place: place.trim(),
      images,
    }
    const write = stay ? updateBlock(trip.id, stay.id, data) : addBlock(trip.id, data)
    write.catch(console.error)
    commitImages(trip.id, images)
    onClose()
  }

  function remove() {
    if (stay) deleteBlock(trip.id, stay.id).catch(console.error)
    onClose()
  }

  return (
    <Modal title={stay ? stay.text : copy.stay.add} onClose={onClose}>
      <VStack gap={4}>
        <TextInput label={copy.fields.title} value={name} onChange={setName} width="100%" />
        <Grid columns={2} gap={2} align="end">
          <DateInput
            label={copy.stay.checkIn}
            value={inDate as ISODateString}
            onChange={value => setInDate(value ?? '')}
            format={formatDay}
            width="100%"
          />
          <TimeInput
            label={copy.stay.checkIn}
            isLabelHidden
            value={(inTime || undefined) as ISOTimeString | undefined}
            onChange={value => setInTime(time(value))}
            hourFormat="24h"
            width="100%"
          />
        </Grid>
        <Grid columns={2} gap={2} align="end">
          <DateInput
            label={copy.stay.checkOut}
            value={outDate as ISODateString}
            onChange={value => setOutDate(value ?? '')}
            format={formatDay}
            width="100%"
          />
          <TimeInput
            label={copy.stay.checkOut}
            isLabelHidden
            value={(outTime || undefined) as ISOTimeString | undefined}
            onChange={value => setOutTime(time(value))}
            hourFormat="24h"
            width="100%"
          />
        </Grid>
        <PlaceField value={place} onChange={setPlace} />
        <TextArea label={copy.block.memo} value={memo} onChange={setMemo} rows={2} width="100%" />
        <ImagePicker trip={trip} images={images} onChange={setImages} onBusy={setBusy} alt={name} />
        <HStack hAlign="between" vAlign="center">
          {stay ? <Button variant="destructive" label={copy.block.remove} onClick={remove} /> : <span />}
          <HStack gap={2}>
            <Button label={copy.block.cancel} onClick={onClose} />
            <Button variant="primary" label={copy.block.save} isDisabled={!canSave} onClick={save} />
          </HStack>
        </HStack>
      </VStack>
    </Modal>
  )
}
