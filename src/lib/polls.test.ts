import {describe, expect, it} from 'vitest'
import {nextVote, oldestFirst, tally} from './polls'

describe('nextVote', () => {
  it('아직 안 눌렀으면 누른 쪽이 된다', () => {
    expect(nextVote(undefined, 'up')).toBe('up')
    expect(nextVote(undefined, 'down')).toBe('down')
  })
  it('같은 쪽을 다시 누르면 취소', () => {
    expect(nextVote('up', 'up')).toBeNull()
    expect(nextVote('down', 'down')).toBeNull()
  })
  it('반대쪽을 누르면 바뀐다', () => {
    expect(nextVote('up', 'down')).toBe('down')
    expect(nextVote('down', 'up')).toBe('up')
  })
})

describe('tally', () => {
  it('찬성과 반대를 누른 사람으로 나눈다', () =>
    expect(tally({a: 'up', b: 'down', c: 'up'})).toEqual({up: ['a', 'c'], down: ['b']}))
  it('표가 없으면 둘 다 빈 목록', () => {
    expect(tally({})).toEqual({up: [], down: []})
    expect(tally(undefined)).toEqual({up: [], down: []})
  })
  it('알 수 없는 값은 세지 않는다', () =>
    expect(tally({a: 'up', b: 'maybe' as never})).toEqual({up: ['a'], down: []}))
})

describe('oldestFirst', () => {
  const at = (ms: number) => ({toMillis: () => ms})
  it('먼저 만든 것이 앞', () =>
    expect(oldestFirst([{id: 'b', createdAt: at(2)}, {id: 'a', createdAt: at(1)}]).map(item => item.id)).toEqual(['a', 'b']))
  it('아직 서버에 닿지 않아 시각이 없는 것은 맨 뒤', () =>
    expect(oldestFirst([{id: 'new', createdAt: null}, {id: 'a', createdAt: at(1)}]).map(item => item.id)).toEqual(['a', 'new']))
})
