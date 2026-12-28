import {describe, expect, it} from 'vitest'
import {coverOf} from './cover'

describe('coverOf', () => {
  it('값이 없으면 커버 없음', () => {
    expect(coverOf(undefined)).toEqual({kind: 'none'})
    expect(coverOf('')).toEqual({kind: 'none'})
  })
  it('색 이름은 Astryx 배경 토큰', () =>
    expect(coverOf('blue')).toEqual({kind: 'color', background: 'var(--color-background-blue)'}))
  it('그 밖의 값은 올린 이미지 주소', () =>
    expect(coverOf('https://res.cloudinary.com/x/image/upload/a.png')).toEqual({
      kind: 'image',
      url: 'https://res.cloudinary.com/x/image/upload/a.png',
    }))
})
