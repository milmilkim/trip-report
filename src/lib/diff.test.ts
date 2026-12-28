import {describe, expect, it} from 'vitest'
import {changedFields} from './diff'

describe('changedFields', () => {
  const before = {title: '삿포로', slotMinTime: '07:00', members: ['a@x.com']}
  it('값이 달라진 필드만 남긴다', () =>
    expect(changedFields(before, {title: '삿포로', slotMinTime: '10:00'})).toEqual({slotMinTime: '10:00'}))
  it('달라진 것이 없으면 빈 객체', () => expect(changedFields(before, {title: '삿포로'})).toEqual({}))
})
