import {useState} from 'react'
import {Button} from '@astryxdesign/core/Button'
import type {ISODateString} from '@astryxdesign/core/Calendar'
import {DateInput} from '@astryxdesign/core/DateInput'
import {Grid} from '@astryxdesign/core/Grid'
import {HStack} from '@astryxdesign/core/HStack'
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl'
import {TextArea} from '@astryxdesign/core/TextArea'
import {TextInput} from '@astryxdesign/core/TextInput'
import {TimeInput, type ISOTimeString} from '@astryxdesign/core/TimeInput'
import {VStack} from '@astryxdesign/core/VStack'
import {copy} from '../copy'
import {flightEnd, formatDay, type Block} from '../lib/time'
import {addBlock, deleteBlock, updateBlock} from '../lib/trips'
import {Modal} from './Modal'

type Props = {tripId: string; defaultDate: string; flight?: Block; onClose(): void}

export function FlightDialog({tripId, defaultDate, flight, onClose}: Props) {
  const [direction, setDirection] = useState(flight?.direction ?? 'out')
  const [date, setDate] = useState(flight?.start.slice(0, 10) ?? defaultDate)
  const [depart, setDepart] = useState(flight?.start.slice(11) ?? '')
  const [arrive, setArrive] = useState(flight?.end.slice(11) ?? '')
  const [from, setFrom] = useState(flight?.from ?? '')
  const [to, setTo] = useState(flight?.to ?? '')
  const [airline, setAirline] = useState(flight?.airline ?? '')
  const [flightNo, setFlightNo] = useState(flight?.flightNo ?? '')
  const [memo, setMemo] = useState(flight?.memo ?? '')

  const canSave = date !== '' && depart !== '' && arrive !== '' && depart !== arrive
  const time = (value: ISOTimeString | undefined) => value?.slice(0, 5) ?? ''

  function save() {
    if (!canSave) return
    const data = {
      kind: 'flight' as const,
      direction,
      start: `${date}T${depart}`,
      end: flightEnd(date, depart, arrive),
      text: '',
      memo: memo.trim(),
      color: '' as const,
      from: from.trim(),
      to: to.trim(),
      airline: airline.trim(),
      flightNo: flightNo.trim(),
    }
    const write = flight ? updateBlock(tripId, flight.id, data) : addBlock(tripId, data)
    write.catch(console.error)
    onClose()
  }

  function remove() {
    if (flight) deleteBlock(tripId, flight.id).catch(console.error)
    onClose()
  }

  return (
    <Modal title={flight ? formatDay(date) : copy.flight.add} onClose={onClose}>
      <VStack gap={4}>
        {/* 묶음 이름 문구가 확정되지 않아 접근성 이름은 두 선택지를 이어 붙인다 */}
        <SegmentedControl
          label={`${copy.flight.out}, ${copy.flight.back}`}
          value={direction}
          onChange={value => setDirection(value as 'out' | 'back')}
          layout="fill"
        >
          <SegmentedControlItem value="out" label={copy.flight.out} />
          <SegmentedControlItem value="back" label={copy.flight.back} />
        </SegmentedControl>
        <DateInput
          label={copy.flight.date}
          value={date as ISODateString}
          onChange={value => setDate(value ?? '')}
          format={formatDay}
          width="100%"
        />
        <Grid columns={2} gap={2}>
          <TimeInput
            label={copy.flight.depart}
            value={(depart || undefined) as ISOTimeString | undefined}
            onChange={value => setDepart(time(value))}
            hourFormat="24h"
            width="100%"
          />
          <TextInput label={copy.flight.airport} value={from} onChange={setFrom} width="100%" />
        </Grid>
        <Grid columns={2} gap={2}>
          <TimeInput
            label={copy.flight.arrive}
            value={(arrive || undefined) as ISOTimeString | undefined}
            onChange={value => setArrive(time(value))}
            hourFormat="24h"
            width="100%"
          />
          <TextInput label={copy.flight.airport} value={to} onChange={setTo} width="100%" />
        </Grid>
        <Grid columns={2} gap={2}>
          <TextInput label={copy.flight.airline} value={airline} onChange={setAirline} width="100%" />
          <TextInput label={copy.flight.flightNo} value={flightNo} onChange={setFlightNo} width="100%" />
        </Grid>
        <TextArea label={copy.block.memo} value={memo} onChange={setMemo} rows={2} width="100%" />
        <HStack hAlign="between" vAlign="center">
          {flight ? <Button variant="destructive" label={copy.block.remove} onClick={remove} /> : <span />}
          <HStack gap={2}>
            <Button label={copy.block.cancel} onClick={onClose} />
            <Button variant="primary" label={copy.block.save} isDisabled={!canSave} onClick={save} />
          </HStack>
        </HStack>
      </VStack>
    </Modal>
  )
}
