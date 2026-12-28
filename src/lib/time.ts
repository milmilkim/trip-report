export const BLOCK_COLORS = ['purple', 'blue', 'orange', 'green', 'pink', 'yellow', 'teal', 'gray'] as const
export type BlockColor = (typeof BLOCK_COLORS)[number]
export type Block = {
  id: string
  start: string
  end: string
  text: string
  memo: string
  color: BlockColor | ''
  sticker?: string
  place?: string
  images?: string[]
  kind?: 'flight' | 'stay'
  direction?: 'out' | 'back'
  from?: string
  to?: string
  airline?: string
  flightNo?: string
}

export const DAY_MS = 86_400_000
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

export function utcDay(date: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN
}

export function dayCount(startDate: string, endDate: string): number {
  const days = (utcDay(endDate) - utcDay(startDate)) / DAY_MS + 1
  return days > 0 ? days : 0
}

export function slotMinutes(time: string): number {
  const m = /^(\d{2}):(00|30)$/.exec(time)
  return m ? +m[1] * 60 + +m[2] : NaN
}

export function isValidSlotRange(min: string, max: string): boolean {
  const from = slotMinutes(min)
  const to = slotMinutes(max)
  return from < 24 * 60 && to <= 30 * 60 && from < to
}

// FullCalendar를 timeZone="UTC"로 쓰므로 Date의 UTC 필드가 곧 표에 보이는 시각이다
export function toLocalString(date: Date): string {
  return date.toISOString().slice(0, 16)
}

export function blockToEvent(block: Block) {
  const isFlight = block.kind === 'flight'
  return {
    id: block.id,
    title: isFlight ? flightTitle(block) : block.text,
    start: block.start,
    end: block.end,
    color: `var(--color-background-${isFlight ? 'cyan' : block.color || 'surface'})`,
    contrastColor: 'var(--color-text-primary)',
    // 항공편은 항공 탭에서만 고친다
    editable: !isFlight,
    extendedProps: {
      memo: block.memo,
      colorKey: block.color,
      kind: block.kind ?? '',
      sticker: block.sticker ?? '',
      image: block.images?.[0] ?? '',
    },
  }
}

export function formatDay(date: string): string {
  const d = new Date(utcDay(date))
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} (${WEEKDAYS[d.getUTCDay()]})`
}

// 여정 카드는 여러 해의 여정이 섞여 보이므로 연도를 붙인다. 해를 넘기는 여정만 끝 날짜에도 붙인다
export function formatPeriod(startDate: string, endDate: string): string {
  const [startYear, endYear] = [startDate.slice(0, 4), endDate.slice(0, 4)]
  const end = startYear === endYear ? formatDay(endDate) : `${endYear}년 ${formatDay(endDate)}`
  return `${startYear}년 ${formatDay(startDate)} ~ ${end}`
}

// 백업한 시각처럼 실제 순간을 가리키는 값은 기기의 시간대로 보인다
export function formatStamp(iso: string): string {
  const d = new Date(iso)
  return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function formatTime(time: string): string {
  return time.replace(/^0/, '')
}

// 표시 시간이 자정을 넘으면 마지막 날 열의 새벽 칸은 날짜로는 종료일 다음 날이다
export function validRangeEnd(endDate: string, slotMaxTime: string): string {
  const overflow = Math.max(slotMinutes(slotMaxTime) - 24 * 60, 0)
  return new Date(utcDay(endDate) + DAY_MS + overflow * 60_000).toISOString().slice(0, 16)
}

// 표시 시작 시각을 하루의 경계로 본다. 자정 넘은 새벽 칸은 전날 열에 그려지기 때문이다
export function sameColumn(start: string, end: string, slotMinTime: string): boolean {
  const column = (time: string, shift = 0) =>
    Math.floor((Date.parse(`${time}:00Z`) / 60_000 - slotMinutes(slotMinTime) - shift) / (24 * 60))
  return column(start) === column(end, 1)
}

// 도착 시각이 출발 시각보다 이르면 다음 날 도착으로 본다. 날짜 입력칸을 하나만 두기 위해서다
export function flightEnd(date: string, depart: string, arrive: string): string {
  const day = arrive > depart ? date : new Date(utcDay(date) + DAY_MS).toISOString().slice(0, 10)
  return `${day}T${arrive}`
}

export function flightTitle(flight: Omit<Block, 'id'>): string {
  const time = (at: string) => formatTime(at.slice(11))
  return [
    `${time(flight.start)} ${flight.from ?? ''} → ${time(flight.end)} ${flight.to ?? ''}`,
    `${flight.airline ?? ''} ${flight.flightNo ?? ''}`.trim(),
  ]
    .filter(Boolean)
    .join('\n')
}

const MARK_MS = 30 * 60_000

// 숙박은 여러 날에 걸치므로 표에는 체크인과 체크아웃 시각에 30분짜리 표시만 그린다
export function stayEvents(stay: Block, labels: {checkIn: string; checkOut: string}) {
  const shift = (at: string, ms: number) => new Date(Date.parse(`${at}:00Z`) + ms).toISOString().slice(0, 16)
  const mark = (suffix: string, label: string, start: string, end: string) => ({
    ...blockToEvent(stay),
    id: `${stay.id}:${suffix}`,
    title: `${label} ${stay.text}`,
    start,
    end,
    color: 'var(--color-background-red)',
    editable: false,
  })
  return [
    mark('in', labels.checkIn, stay.start, shift(stay.start, MARK_MS)),
    mark('out', labels.checkOut, shift(stay.end, -MARK_MS), stay.end),
  ]
}
