import {useEffect, useMemo, useState} from 'react'
import FullCalendar from '@fullcalendar/react'
import interactionPlugin from '@fullcalendar/react/interaction'
import koLocale from '@fullcalendar/react/locales/ko'
import classicThemePlugin from '@fullcalendar/react/themes/classic'
import timeGridPlugin from '@fullcalendar/react/timegrid'
import '@fullcalendar/react/skeleton.css'
import '@fullcalendar/react/themes/classic/theme.css'
import '@fullcalendar/react/themes/classic/palette.css'
import './timetable.css'
import {
  blockToEvent,
  dayCount,
  formatDay,
  formatTime,
  sameColumn,
  toLocalString,
  validRangeEnd,
  type Block,
} from '../lib/time'
import {stickerUrl} from '../lib/stickers'
import {addBlock, deleteBlock, subscribeBlocks, updateBlock, type Trip} from '../lib/trips'
import {useIsWide} from '../lib/useIsWide'
import {BlockDialog} from './BlockDialog'
import {FlightDialog} from './FlightDialog'

// 프리셋에 없는 값은 SVG로 바꾸기 전에 저장된 이모지 글자라서 글자 그대로 보인다
function Sticker({value}: {value: string}) {
  if (!value) return null
  const url = stickerUrl(value)
  return url ? <img className="tt-sticker" src={url} alt="" /> : <span className="tt-sticker">{value}</span>
}

type Draft = Omit<Block, 'id'> & {id?: string}

// timeZone="UTC"라서 marker의 UTC 필드가 표에 보이는 시각이다
const timeOf = (marker: Date) => formatTime(toLocalString(marker).slice(11))

export function Timetable({trip}: {trip: Trip}) {
  const isWide = useIsWide()
  const [blocks, setBlocks] = useState<Block[]>([])
  const [draft, setDraft] = useState<Draft | null>(null)

  useEffect(() => subscribeBlocks(trip.id, setBlocks), [trip.id])

  const events = useMemo(() => blocks.map(blockToEvent), [blocks])
  const days = isWide ? dayCount(trip.startDate, trip.endDate) : 1

  // 여러 날짜에 걸친 블록은 만들지 않는다 (스펙)
  const inColumn = (span: {start: Date; end: Date}) =>
    sameColumn(toLocalString(span.start), toLocalString(span.end), trip.slotMinTime)

  function save(patch: Pick<Block, 'text' | 'memo' | 'color' | 'sticker' | 'images'>) {
    if (!draft) return
    const write = draft.id ? updateBlock(trip.id, draft.id, patch) : addBlock(trip.id, {...draft, ...patch})
    write.catch(console.error)
    setDraft(null)
  }

  function remove(blockId: string) {
    deleteBlock(trip.id, blockId).catch(console.error)
    setDraft(null)
  }

  return (
    <div className="timetable">
      <FullCalendar
        // initialDate와 views는 처음 한 번만 읽히므로 기간이나 화면 너비가 바뀌면 다시 만든다
        key={`${trip.startDate}:${days}`}
        plugins={[timeGridPlugin, interactionPlugin, classicThemePlugin]}
        locale={koLocale}
        timeZone="UTC"
        initialView="trip"
        views={{trip: {type: 'timeGrid', duration: {days}}}}
        initialDate={trip.startDate}
        validRange={{start: trip.startDate, end: validRangeEnd(trip.endDate, trip.slotMaxTime)}}
        headerToolbar={isWide ? false : {start: 'prev', end: 'next'}}
        allDaySlot={false}
        slotDuration="00:30:00"
        slotMinTime={`${trip.slotMinTime}:00`}
        slotMaxTime={`${trip.slotMaxTime}:00`}
        height="auto"
        editable
        selectable
        selectMirror
        eventResizableFromStart
        selectMinDistance={12}
        selectAllow={inColumn}
        eventAllow={inColumn}
        slotHeaderFormat={info => timeOf(info.date.marker)}
        eventTimeFormat={info => (info.end ? `${timeOf(info.start.marker)} ~ ${timeOf(info.end.marker)}` : timeOf(info.start.marker))}
        dayHeaderFormat={info => formatDay(toLocalString(info.date.marker).slice(0, 10))}
        events={events}
        eventClass={info => (info.event.extendedProps.colorKey ? '' : 'tt-plain')}
        eventContent={info => (
          <div
            className={[
              'tt-block',
              info.event.extendedProps.memo && 'tt-block-memo',
              info.event.extendedProps.imageCount > 0 && 'tt-block-image',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {info.event.title}
            <Sticker value={info.event.extendedProps.sticker} />
          </div>
        )}
        select={info => {
          info.view.calendar.unselect()
          setDraft({start: toLocalString(info.start), end: toLocalString(info.end), text: '', memo: '', color: ''})
        }}
        eventClick={info => setDraft(blocks.find(block => block.id === info.event.id) ?? null)}
        eventChange={({event}) => {
          if (!event.start || !event.end) return
          updateBlock(trip.id, event.id, {start: toLocalString(event.start), end: toLocalString(event.end)}).catch(
            console.error,
          )
        }}
      />
      {draft?.kind === 'flight' && draft.id && (
        <FlightDialog
          tripId={trip.id}
          defaultDate={trip.startDate}
          flight={{...draft, id: draft.id}}
          onClose={() => setDraft(null)}
        />
      )}
      {draft && draft.kind !== 'flight' && (
        <BlockDialog
          trip={trip}
          key={draft.id ?? draft.start}
          block={draft}
          onSave={save}
          onDelete={draft.id ? () => remove(draft.id!) : undefined}
          onClose={() => setDraft(null)}
        />
      )}
    </div>
  )
}
