import {describe, expect, it} from 'vitest'
import {newestFirst, postStamp} from './posts'

const at = (ms: number) => ({toMillis: () => ms})

describe('newestFirst', () => {
  it('나중에 올린 글이 위', () =>
    expect(newestFirst([{id: 'a', createdAt: at(1)}, {id: 'c', createdAt: at(3)}, {id: 'b', createdAt: at(2)}]).map(post => post.id)).toEqual(['c', 'b', 'a']))
  it('방금 올려 아직 시각이 없는 글은 맨 위', () =>
    expect(newestFirst([{id: 'a', createdAt: at(1)}, {id: 'new', createdAt: null}, {id: 'b', createdAt: at(2)}]).map(post => post.id)).toEqual(['new', 'b', 'a']))
  it('받은 배열을 바꾸지 않는다', () => {
    const posts = [{id: 'a', createdAt: at(1)}, {id: 'b', createdAt: at(2)}]
    newestFirst(posts)
    expect(posts.map(post => post.id)).toEqual(['a', 'b'])
  })
})

describe('postStamp', () => {
  it('기기 시간대의 월/일 시:분', () => {
    const tz = process.env.TZ
    process.env.TZ = 'Asia/Seoul'
    expect(postStamp(at(Date.parse('2026-12-28T05:05:00.000Z')))).toBe('12/28 14:05')
    process.env.TZ = tz
  })
  it('아직 시각이 없으면 빈 문자열', () => {
    expect(postStamp(null)).toBe('')
    expect(postStamp(undefined)).toBe('')
  })
})
