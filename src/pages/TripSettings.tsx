import {useRef, useState} from 'react'
import {useNavigate, useParams} from 'react-router-dom'
import {Button} from '@astryxdesign/core/Button'
import {Card} from '@astryxdesign/core/Card'
import {Calendar, type DateRange, type ISODateString} from '@astryxdesign/core/Calendar'
import {Center} from '@astryxdesign/core/Center'
import {EmptyState} from '@astryxdesign/core/EmptyState'
import {Field} from '@astryxdesign/core/Field'
import {Heading} from '@astryxdesign/core/Heading'
import {HStack} from '@astryxdesign/core/HStack'
import {Icon} from '@astryxdesign/core/Icon'
import {IconButton} from '@astryxdesign/core/IconButton'
import {Selector} from '@astryxdesign/core/Selector'
import {Spinner} from '@astryxdesign/core/Spinner'
import {Text} from '@astryxdesign/core/Text'
import {TextInput} from '@astryxdesign/core/TextInput'
import {VStack} from '@astryxdesign/core/VStack'
import '../components/timetable.css'
import {copy} from '../copy'
import {useAuth} from '../lib/auth'
import {changedFields} from '../lib/diff'
import {BLOCK_COLORS, dayCount, formatTime, isValidSlotRange} from '../lib/time'
import {recordImage, updateTrip, type Trip} from '../lib/trips'
import {canUpload, uploadImage} from '../lib/upload'
import {useTrip} from '../lib/useTrip'

function slotOptions(fromHour: number, toHour: number) {
  return Array.from({length: (toHour - fromHour) * 2 + 1}, (_, i) => {
    const value = `${String(fromHour + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`
    return {value, label: formatTime(value)}
  })
}
const MIN_OPTIONS = slotOptions(0, 24).slice(0, -1)
const MAX_OPTIONS = slotOptions(0, 30).slice(1)

function SettingsForm({trip}: {trip: Trip}) {
  const {email} = useAuth()
  const navigate = useNavigate()
  const [title, setTitle] = useState(trip.title)
  const [range, setRange] = useState<DateRange | null>({
    start: trip.startDate as ISODateString,
    end: trip.endDate as ISODateString,
  })
  const [slotMinTime, setSlotMinTime] = useState(trip.slotMinTime)
  const [slotMaxTime, setSlotMaxTime] = useState(trip.slotMaxTime)
  const [removed, setRemoved] = useState<string[]>([])
  const [cover, setCover] = useState(trip.cover ?? '')
  const [uploading, setUploading] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  // 올리면 여정의 이미지 목록에 기록하고 바로 커버로 고른다
  function uploadCover(file: File) {
    setUploading(true)
    uploadImage(file)
      .then(image => {
        recordImage(trip.id, image).catch(console.error)
        setCover(image.url)
      })
      .catch(console.error)
      .finally(() => setUploading(false))
  }
  const members = trip.members.filter(member => !removed.includes(member))

  const back = () => navigate(`/t/${trip.id}`)
  const canSave =
    title.trim() !== '' &&
    range !== null &&
    dayCount(range.start, range.end) > 0 &&
    isValidSlotRange(slotMinTime, slotMaxTime)

  function save() {
    if (!canSave) return
    const patch = changedFields(trip, {
      title: title.trim(),
      startDate: range.start,
      endDate: range.end,
      slotMinTime,
      slotMaxTime,
      cover,
    })
    // 쓰기는 캐시에 바로 반영되고 오프라인에서는 끝나지 않으므로 기다리지 않는다
    if (Object.keys(patch).length > 0 || removed.length > 0) {
      updateTrip(trip.id, patch, removed).catch(console.error)
    }
    back()
  }

  return (
    <HStack hAlign="center" padding={5}>
      <VStack gap={4} width="100%" maxWidth={480}>
        <Heading level={1}>{copy.trip.settings}</Heading>
        <Card padding={5}>
        <VStack gap={5}>
        <TextInput label={copy.fields.title} value={title} onChange={setTitle} width="100%" />
        <Field label={copy.fields.period} inputID="settings-period" isGroupLabel>
          <Calendar mode="range" value={range} onChange={setRange} />
        </Field>
        <Field label={copy.fields.hours} inputID="settings-hours" isGroupLabel>
          <HStack gap={2} vAlign="center">
            <Selector
              label={copy.fields.hours}
              isLabelHidden
              options={MIN_OPTIONS}
              value={slotMinTime}
              onChange={value => value && setSlotMinTime(value)}
              width={120}
            />
            <Text color="secondary">~</Text>
            <Selector
              label={copy.fields.hours}
              isLabelHidden
              options={MAX_OPTIONS}
              value={slotMaxTime}
              onChange={value => value && setSlotMaxTime(value)}
              width={120}
            />
          </HStack>
        </Field>
        <Field label={copy.fields.cover} inputID="settings-cover" isGroupLabel>
          <div className="block-colors" role="radiogroup" aria-label={copy.fields.cover}>
            <button
              type="button"
              role="radio"
              aria-checked={cover === ''}
              className="block-color block-color-none"
              onClick={() => setCover('')}
            >
              {copy.block.noColor}
            </button>
            {BLOCK_COLORS.map(name => (
              <button
                key={name}
                type="button"
                role="radio"
                aria-checked={cover === name}
                aria-label={name}
                className="block-color"
                style={{background: `var(--color-background-${name})`}}
                onClick={() => setCover(name)}
              />
            ))}
            {[...(trip.images ?? [])].reverse().map(image => (
              <button
                key={image.url}
                type="button"
                role="radio"
                aria-checked={cover === image.url}
                aria-pressed={cover === image.url}
                className="block-image-open"
                onClick={() => setCover(image.url)}
              >
                <img src={image.url} alt="" />
              </button>
            ))}
            {uploading && <Spinner />}
            {canUpload() && (
              <>
                <Button label={copy.image.add} size="sm" onClick={() => fileInput.current?.click()} />
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={event => {
                    const file = event.target.files?.[0]
                    event.target.value = ''
                    if (file) uploadCover(file)
                  }}
                />
              </>
            )}
          </div>
        </Field>
        <Field label={copy.fields.members} inputID="settings-members" isGroupLabel>
          <VStack gap={1}>
            {members.map(member => (
              <HStack key={member} hAlign="between" vAlign="center" minHeight={36}>
                <Text>{member}</Text>
                {member !== email && (
                  // 빼기 버튼 이름이 확정되지 않아 접근성 이름은 대상 이메일로 둔다
                  <IconButton
                    label={member}
                    variant="ghost"
                    size="sm"
                    icon={<Icon icon="close" />}
                    onClick={() => setRemoved([...removed, member])}
                  />
                )}
              </HStack>
            ))}
          </VStack>
        </Field>
        <HStack gap={2} hAlign="end">
          <Button label={copy.block.cancel} onClick={back} />
          <Button variant="primary" label={copy.block.save} isDisabled={!canSave} onClick={save} />
        </HStack>
        </VStack>
        </Card>
      </VStack>
    </HStack>
  )
}

export function TripSettings() {
  const {tripId = ''} = useParams()
  const trip = useTrip(tripId)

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
  return <SettingsForm key={trip.id} trip={trip} />
}
