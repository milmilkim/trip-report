export const BLOCK_COLORS = ['purple', 'blue', 'orange', 'green', 'pink', 'yellow', 'teal', 'gray'] as const
export type BlockColor = (typeof BLOCK_COLORS)[number]
export type Block = {id: string; start: string; end: string; text: string; memo: string; color: BlockColor | ''}

const DAY_MS = 86_400_000
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

function utcDay(date: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN
}

export function dayCount(startDate: string, endDate: string): number {
  const days = (utcDay(endDate) - utcDay(startDate)) / DAY_MS + 1
  return days > 0 ? days : 0
}

function slotMinutes(time: string): number {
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
  return {
    id: block.id,
    title: block.text,
    start: block.start,
    end: block.end,
    color: `var(--color-background-${block.color || 'surface'})`,
    contrastColor: 'var(--color-text-primary)',
    extendedProps: {memo: block.memo, colorKey: block.color},
  }
}

export function formatDay(date: string): string {
  const d = new Date(utcDay(date))
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} (${WEEKDAYS[d.getUTCDay()]})`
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
