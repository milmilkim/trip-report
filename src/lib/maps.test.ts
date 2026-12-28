import {describe, expect, it} from 'vitest'
import {mapsUrl} from './maps'

describe('mapsUrl', () => {
  it('장소 글을 구글맵 검색 주소로 바꾼다', () =>
    expect(mapsUrl('삿포로 TV 타워')).toBe(
      'https://www.google.com/maps/search/?api=1&query=%EC%82%BF%ED%8F%AC%EB%A1%9C%20TV%20%ED%83%80%EC%9B%8C',
    ))
  it('앞뒤 공백은 뺀다', () => expect(mapsUrl('  오도리 공원 ')).toBe(mapsUrl('오도리 공원')))
  it('비어 있으면 주소가 없다', () => expect(mapsUrl('   ')).toBe(''))
})
