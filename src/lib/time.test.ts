import {describe, expect, it} from 'vitest'
import {blockToEvent, dayCount, flightEnd, flightTitle, formatDay, formatPeriod, formatStamp, formatTime, isValidSlotRange, sameColumn, stayEvents, toLocalString, validRangeEnd} from './time'

describe('dayCount', () => {
  it('양 끝 날짜를 포함해서 센다', () => expect(dayCount('2027-02-03', '2027-02-07')).toBe(5))
  it('하루짜리는 1', () => expect(dayCount('2027-02-03', '2027-02-03')).toBe(1))
  it('종료일이 앞서면 0', () => expect(dayCount('2027-02-07', '2027-02-03')).toBe(0))
  it('월을 넘겨도 센다', () => expect(dayCount('2027-01-30', '2027-02-02')).toBe(4))
  it('형식이 틀리면 0', () => expect(dayCount('', '2027-02-03')).toBe(0))
})
describe('isValidSlotRange', () => {
  it('기본 범위', () => expect(isValidSlotRange('07:00', '24:00')).toBe(true))
  it('자정을 넘는 끝 시각', () => expect(isValidSlotRange('07:00', '26:00')).toBe(true))
  it('시작이 끝과 같거나 늦으면 거부', () => {
    expect(isValidSlotRange('09:00', '09:00')).toBe(false)
    expect(isValidSlotRange('10:00', '09:00')).toBe(false)
  })
  it('30분 단위가 아니면 거부', () => expect(isValidSlotRange('07:15', '24:00')).toBe(false))
  it('시작이 24시 이상이거나 끝이 30시를 넘으면 거부', () => {
    expect(isValidSlotRange('24:00', '26:00')).toBe(false)
    expect(isValidSlotRange('07:00', '30:30')).toBe(false)
  })
})
describe('toLocalString', () => {
  it('UTC 필드를 그대로 현지 시각 문자열로 쓴다', () =>
    expect(toLocalString(new Date('2027-02-03T09:30:00Z'))).toBe('2027-02-03T09:30'))
  it('기기 시간대와 무관하다', () => {
    const tz = process.env.TZ
    process.env.TZ = 'America/Los_Angeles'
    expect(toLocalString(new Date('2027-02-04T01:00:00Z'))).toBe('2027-02-04T01:00')
    process.env.TZ = tz
  })
})
describe('blockToEvent', () => {
  const base = { id: 'b1', start: '2027-02-03T09:00', end: '2027-02-03T10:30', text: '출국', memo: '' }
  it('색 이름을 Astryx 토큰으로 바꾼다', () => {
    const e = blockToEvent({ ...base, color: 'purple' })
    expect(e).toMatchObject({ id: 'b1', title: '출국', start: '2027-02-03T09:00', end: '2027-02-03T10:30',
      color: 'var(--color-background-purple)', contrastColor: 'var(--color-text-primary)' })
    expect(e.extendedProps).toMatchObject({ memo: '', colorKey: 'purple' })
  })
  it('스티커를 그대로 넘긴다', () =>
    expect(blockToEvent({ ...base, color: '', sticker: '🍜' }).extendedProps.sticker).toBe('🍜'))
  it('색 없는 블록은 surface 배경', () =>
    expect(blockToEvent({ ...base, color: '' }).color).toBe('var(--color-background-surface)'))
})
describe('formatDay', () => {
  it('월/일 (요일)', () => expect(formatDay('2027-02-03')).toBe('2/3 (수)'))
})
describe('formatPeriod', () => {
  it('같은 해면 연도를 앞에 한 번만 붙인다', () =>
    expect(formatPeriod('2027-02-13', '2027-02-16')).toBe('2027년 2/13 (토) ~ 2/16 (화)'))
  it('해를 넘기면 끝 날짜에도 연도를 붙인다', () =>
    expect(formatPeriod('2026-12-30', '2027-01-02')).toBe('2026년 12/30 (수) ~ 2027년 1/2 (토)'))
})
describe('formatTime', () => {
  it('시의 앞자리 0을 뗀다', () => expect(formatTime('07:00')).toBe('7:00'))
  it('오후와 자정 넘는 시각은 그대로', () => {
    expect(formatTime('13:30')).toBe('13:30')
    expect(formatTime('26:00')).toBe('26:00')
  })
})
describe('validRangeEnd', () => {
  it('자정 이전에 끝나면 종료일 다음 날 0시', () => {
    expect(validRangeEnd('2027-02-07', '24:00')).toBe('2027-02-08T00:00')
    expect(validRangeEnd('2027-02-07', '22:30')).toBe('2027-02-08T00:00')
  })
  it('자정을 넘기면 마지막 날의 새벽 칸까지 포함한다', () =>
    expect(validRangeEnd('2027-02-07', '26:30')).toBe('2027-02-08T02:30'))
})
describe('sameColumn', () => {
  it('같은 날 안이면 true', () => expect(sameColumn('2027-02-03T09:00', '2027-02-03T10:30', '07:00')).toBe(true))
  it('날짜 열을 넘으면 false', () => expect(sameColumn('2027-02-03T20:00', '2027-02-04T09:00', '07:00')).toBe(false))
  it('자정을 넘는 표시 시간의 새벽 칸은 전날 열이다', () =>
    expect(sameColumn('2027-02-03T23:00', '2027-02-04T01:00', '07:00')).toBe(true))
  it('끝이 다음 날 표시 시작 시각과 같으면 같은 열', () =>
    expect(sameColumn('2027-02-03T22:00', '2027-02-04T07:00', '07:00')).toBe(true))
})
describe('항공편', () => {
  const flight = {
    id: 'f1', kind: 'flight' as const, direction: 'out' as const,
    start: '2027-02-13T10:20', end: '2027-02-13T13:10', text: '', memo: '', color: '' as const,
    from: '인천', to: '신치토세', airline: '제주항공', flightNo: '7C1901',
  }
  it('도착 시각이 출발보다 늦으면 같은 날', () =>
    expect(flightEnd('2027-02-13', '10:20', '13:10')).toBe('2027-02-13T13:10'))
  it('도착 시각이 출발보다 이르면 다음 날', () =>
    expect(flightEnd('2027-02-13', '23:30', '01:10')).toBe('2027-02-14T01:10'))
  it('표에 보일 글은 시각과 공항, 항공사와 편명', () =>
    expect(flightTitle(flight)).toBe('10:20 인천 → 13:10 신치토세\n제주항공 7C1901'))
  it('항공편은 분 단위 시각 그대로, 옮기거나 늘릴 수 없는 이벤트가 된다', () => {
    const e = blockToEvent(flight)
    expect(e).toMatchObject({start: '2027-02-13T10:20', end: '2027-02-13T13:10', editable: false,
      color: 'var(--color-background-cyan)', title: '10:20 인천 → 13:10 신치토세\n제주항공 7C1901'})
    expect(e.extendedProps.kind).toBe('flight')
  })
  it('일반 블록은 옮길 수 있다', () =>
    expect(blockToEvent({...flight, kind: undefined, text: '출국'}).editable).toBe(true))
})
describe('stayEvents', () => {
  const stay = {
    id: 's1', kind: 'stay' as const, text: '호텔 게이한', memo: '', color: '' as const,
    start: '2027-02-13T15:00', end: '2027-02-16T11:00',
  }
  const labels = {checkIn: '체크인', checkOut: '체크아웃'}
  it('체크인과 체크아웃을 30분짜리 표시 두 개로 만든다', () => {
    const [checkIn, checkOut] = stayEvents(stay, labels)
    expect(checkIn).toMatchObject({id: 's1:in', title: '체크인 호텔 게이한', start: '2027-02-13T15:00', end: '2027-02-13T15:30'})
    expect(checkOut).toMatchObject({id: 's1:out', title: '체크아웃 호텔 게이한', start: '2027-02-16T10:30', end: '2027-02-16T11:00'})
  })
  it('타임테이블에서 옮기거나 늘릴 수 없다', () =>
    expect(stayEvents(stay, labels).every(event => event.editable === false)).toBe(true))
  it('자정 직후 체크아웃은 전날로 넘어가서 시작한다', () =>
    expect(stayEvents({...stay, end: '2027-02-16T00:10'}, labels)[1].start).toBe('2027-02-15T23:40'))
})
describe('formatStamp', () => {
  it('기기 시간대의 월/일 시:분으로 적는다', () => {
    const tz = process.env.TZ
    process.env.TZ = 'Asia/Seoul'
    expect(formatStamp('2026-12-28T05:05:00.000Z')).toBe('12/28 14:05')
    process.env.TZ = tz
  })
})
