import {useEffect, useMemo, useState} from 'react'
import {Button} from '@astryxdesign/core/Button'
import {Lightbox} from '@astryxdesign/core/Lightbox'
import FullCalendar from '@fullcalendar/react'
import interactionPlugin from '@fullcalendar/react/interaction'
import koLocale from '@fullcalendar/react/locales/ko'
import classicThemePlugin from '@fullcalendar/react/themes/classic'
import timeGridPlugin from '@fullcalendar/react/timegrid'
import '@fullcalendar/react/skeleton.css'
import '@fullcalendar/react/themes/classic/theme.css'
import '@fullcalendar/react/themes/classic/palette.css'
import './timetable.css'
import {copy} from '../copy'
import {
  blockToEvent,
  dayCount,
  formatDay,
  formatTime,
  sameColumn,
  stayEvents,
  toLocalString,
  validRangeEnd,
  type Block,
} from '../lib/time'
import {stickerUrl} from '../lib/stickers'
import {addBlock, commitImages, deleteBlock, subscribeBlocks, updateBlock, type Trip} from '../lib/trips'
import {useIsWide} from '../lib/useIsWide'
import {BlockDialog} from './BlockDialog'
import {FlightDialog} from './FlightDialog'
import {StayDialog} from './StayDialog'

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
  const [zoomed, setZoomed] = useState<string[] | null>(null)
  // 폰에서는 하루씩 보이므로 지금 보고 있는 날짜에 일정을 추가한다
  const [visibleDate, setVisibleDate] = useState(trip.startDate)

  useEffect(() => subscribeBlocks(trip.id, setBlocks), [trip.id])

  const events = useMemo(
    () =>
      blocks.flatMap(block =>
        block.kind === 'stay'
          ? stayEvents(block, {checkIn: copy.stay.checkIn, checkOut: copy.stay.checkOut})
          : [blockToEvent(block)],
      ),
    [blocks],
  )
  const days = isWide ? dayCount(trip.startDate, trip.endDate) : 1

  // 여러 날짜에 걸친 블록은 만들지 않는다 (스펙)
  const inColumn = (span: {start: Date; end: Date}) =>
    sameColumn(toLocalString(span.start), toLocalString(span.end), trip.slotMinTime)

  function save(patch: Pick<Block, 'start' | 'end' | 'text' | 'memo' | 'color' | 'sticker' | 'images' | 'place'>) {
    if (!draft) return
    const write = draft.id ? updateBlock(trip.id, draft.id, patch) : addBlock(trip.id, {...draft, ...patch})
    write.catch(console.error)
    commitImages(trip.id, patch.images ?? [])
    setDraft(null)
  }

  function remove(blockId: string) {
    deleteBlock(trip.id, blockId).catch(console.error)
    setDraft(null)
  }

  return (
    <div className="timetable">
      {/* 끌어서 만들 수 없는 폰에서도 일정을 추가할 수 있게 한다 */}
      <div className="tt-toolbar">
        <Button
          label={copy.block.add}
          onClick={() =>
            setDraft({start: `${visibleDate}T09:00`, end: `${visibleDate}T10:00`, text: '', memo: '', color: ''})
          }
        />
      </div>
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
        slotEventOverlap={false}
        selectAllow={inColumn}
        eventAllow={inColumn}
        slotHeaderFormat={info => timeOf(info.date.marker)}
        eventTimeFormat={info => (info.end ? `${timeOf(info.start.marker)} ~ ${timeOf(info.end.marker)}` : timeOf(info.start.marker))}
        dayHeaderFormat={info => formatDay(toLocalString(info.date.marker).slice(0, 10))}
        events={events}
        eventClass={info => (info.event.extendedProps.colorKey ? '' : 'tt-plain')}
        eventContent={info => (
          <div className="tt-block">
            {info.event.title}
            {info.event.extendedProps.memo && <div className="tt-memo">{info.event.extendedProps.memo}</div>}
            {info.event.extendedProps.image && <img className="tt-thumb" src={info.event.extendedProps.image} alt="" />}
            <Sticker value={info.event.extendedProps.sticker} />
          </div>
        )}
        datesSet={info => setVisibleDate(toLocalString(info.start).slice(0, 10))}
        select={info => {
          info.view.calendar.unselect()
          setDraft({start: toLocalString(info.start), end: toLocalString(info.end), text: '', memo: '', color: ''})
        }}
        // 숙박 표시의 id는 '블록 id:in' 또는 ':out' 이다
        eventClick={info => {
          const block = blocks.find(candidate => candidate.id === info.event.id.split(':')[0])
          // 썸네일을 누른 것이면 상세 창을 건너뛰고 이미지를 바로 크게 연다
          const onThumb = (info.jsEvent.target as HTMLElement).closest('.tt-thumb')
          if (onThumb && block?.images?.length) setZoomed(block.images)
          else setDraft(block ?? null)
        }}
        eventChange={({event}) => {
          if (!event.start || !event.end) return
          updateBlock(trip.id, event.id, {start: toLocalString(event.start), end: toLocalString(event.end)}).catch(
            console.error,
          )
        }}
      />
      {zoomed && (
        <Lightbox
          isOpen
          onOpenChange={isOpen => !isOpen && setZoomed(null)}
          media={zoomed.map(src => ({src, alt: ''}))}
          hasZoom
        />
      )}
      {draft?.kind === 'flight' && draft.id && (
        <FlightDialog
          trip={trip}
          flight={{...draft, id: draft.id}}
          onClose={() => setDraft(null)}
        />
      )}
      {draft?.kind === 'stay' && draft.id && (
        <StayDialog trip={trip} stay={{...draft, id: draft.id}} onClose={() => setDraft(null)} />
      )}
      {draft && !draft.kind && (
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
