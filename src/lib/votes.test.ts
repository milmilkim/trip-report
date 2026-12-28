import {describe, expect, it} from 'vitest'
import {castVote, tally} from './votes'

describe('castVote', () => {
  it('처음 누르면 그 표가 들어간다', () => expect(castVote({}, 'a', 'up')).toEqual({a: 'up'}))
  it('같은 것을 다시 누르면 취소된다', () => expect(castVote({a: 'up'}, 'a', 'up')).toEqual({}))
  it('반대쪽을 누르면 바뀐다', () => expect(castVote({a: 'up'}, 'a', 'down')).toEqual({a: 'down'}))
  it('다른 사람의 표는 그대로 둔다', () => expect(castVote({b: 'down'}, 'a', 'up')).toEqual({b: 'down', a: 'up'}))
  it('원래 객체를 바꾸지 않는다', () => {
    const votes = {a: 'up' as const}
    castVote(votes, 'a', 'down')
    expect(votes).toEqual({a: 'up'})
  })
})

describe('tally', () => {
  it('찬성과 반대를 누른 사람으로 나눈다', () =>
    expect(tally({a: 'up', b: 'down', c: 'up'})).toEqual({up: ['a', 'c'], down: ['b']}))
  it('표가 없으면 둘 다 비어 있다', () => expect(tally(undefined)).toEqual({up: [], down: []}))
})
